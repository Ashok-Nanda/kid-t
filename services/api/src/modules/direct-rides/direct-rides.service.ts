import { randomInt, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  GuardianLinkStatus,
  LocationFreshness,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { classifyLocationFreshness } from '../mobile-journeys';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestAutoRideDto, RideLocationDto } from './dto/direct-ride.dto';

export type DirectRideStatus =
  | 'REQUESTED'
  | 'DRIVER_ASSIGNED'
  | 'EN_ROUTE_TO_PICKUP'
  | 'ARRIVED_AT_PICKUP'
  | 'IN_TRANSIT'
  | 'ARRIVED_AT_DROPOFF'
  | 'COMPLETED'
  | 'CANCELLED';

export interface DirectRideRecord {
  id: string;
  organizationId: string;
  parentUserId: string;
  childId: string;
  childDisplayCode: string;
  pickupAddress: string;
  dropoffAddress: string;
  instructions: string | null;
  status: DirectRideStatus;
  driverId: string | null;
  driverUserId: string | null;
  driverName: string | null;
  autoRegistration: string | null;
  pickupVerificationCode: string;
  handoverVerificationCode: string;
  failedPickupAttempts: number;
  failedHandoverAttempts: number;
  pickupConfirmedAt: string | null;
  handoverConfirmedAt: string | null;
  completedAt: string | null;
  declinedByDriverIds: string[];
  latestLocation: {
    latitude: number;
    longitude: number;
    accuracyMeters: number | null;
    recordedAt: Date;
  } | null;
  createdAt: string;
}

const LIVE_TRACKING_STATUSES: ReadonlySet<DirectRideStatus> = new Set([
  'EN_ROUTE_TO_PICKUP',
  'ARRIVED_AT_PICKUP',
  'IN_TRANSIT',
  'ARRIVED_AT_DROPOFF',
]);

@Injectable()
export class DirectRidesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private generateCode(): string {
    return String(randomInt(1000, 9999));
  }

  private codesMatch(expected: string, provided: string): boolean {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  private toRecord(row: any): DirectRideRecord {
    const hasLoc =
      row.latestLatitude !== null &&
      row.latestLatitude !== undefined &&
      row.latestLongitude !== null &&
      row.latestLongitude !== undefined &&
      row.latestLocationAt;
    return {
      id: row.id,
      organizationId: row.organizationId,
      parentUserId: row.parentUserId,
      childId: row.childId,
      childDisplayCode: row.childDisplayCode,
      pickupAddress: row.pickupAddress,
      dropoffAddress: row.dropoffAddress,
      instructions: row.instructions ?? null,
      status: row.status as DirectRideStatus,
      driverId: row.driverId ?? null,
      driverUserId: row.driverUserId ?? null,
      driverName: row.driverName ?? null,
      autoRegistration: row.autoRegistration ?? null,
      pickupVerificationCode: row.pickupVerificationCode,
      handoverVerificationCode: row.handoverVerificationCode,
      failedPickupAttempts: row.failedPickupAttempts ?? 0,
      failedHandoverAttempts: row.failedHandoverAttempts ?? 0,
      pickupConfirmedAt:
        row.pickupConfirmedAt instanceof Date
          ? row.pickupConfirmedAt.toISOString()
          : row.pickupConfirmedAt
            ? String(row.pickupConfirmedAt)
            : null,
      handoverConfirmedAt:
        row.handoverConfirmedAt instanceof Date
          ? row.handoverConfirmedAt.toISOString()
          : row.handoverConfirmedAt
            ? String(row.handoverConfirmedAt)
            : null,
      completedAt:
        row.completedAt instanceof Date
          ? row.completedAt.toISOString()
          : row.completedAt
            ? String(row.completedAt)
            : null,
      declinedByDriverIds: Array.isArray(row.declinedByDriverIds)
        ? row.declinedByDriverIds
        : [],
      latestLocation: hasLoc
        ? {
            latitude: row.latestLatitude,
            longitude: row.latestLongitude,
            accuracyMeters: row.latestAccuracyMeters ?? null,
            recordedAt:
              row.latestLocationAt instanceof Date
                ? row.latestLocationAt
                : new Date(row.latestLocationAt),
          }
        : null,
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
    };
  }

  // --- Parent Actions (P10–P26) ---

  async requestRide(
    principal: AuthenticatedPrincipal,
    dto: RequestAutoRideDto,
    ipAddress?: string,
  ) {
    const link = await this.prisma.guardianChild.findFirst({
      where: {
        organizationId: principal.organizationId,
        guardianUserId: principal.userId,
        childId: dto.childId,
        status: GuardianLinkStatus.VERIFIED,
        revokedAt: null,
      },
    });
    if (!link) {
      throw new ForbiddenException(
        'Parent does not have a verified relationship with this child.',
      );
    }

    const child = await this.prisma.child.findFirst({
      where: { id: dto.childId, organizationId: principal.organizationId },
    });
    if (!child || !child.isActive) {
      throw new NotFoundException('Active child profile not found.');
    }

    const row = await this.prisma.directRide.create({
      data: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId: child.id,
        childDisplayCode: child.displayCode,
        pickupAddress: dto.pickupAddress.trim(),
        dropoffAddress: dto.dropoffAddress.trim(),
        instructions: dto.instructions?.trim() ?? null,
        status: 'REQUESTED',
        pickupVerificationCode: this.generateCode(),
        handoverVerificationCode: this.generateCode(),
      },
    });
    const ride = this.toRecord(row);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'ride.requested',
      resourceType: 'direct_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    const verifiedDrivers = await this.prisma.driver.findMany({
      where: {
        organizationId: principal.organizationId,
        isActive: true,
        verificationStatus: DriverVerificationStatus.APPROVED,
      },
    });
    const driverUserIds = verifiedDrivers
      .map((d: any) => d.userId)
      .filter(Boolean);
    if (driverUserIds.length > 0) {
      await this.notifications.notifyUsers({
        organizationId: principal.organizationId,
        userIds: driverUserIds,
        journeyId: ride.id,
        eventType: 'DIRECT_RIDE_REQUEST',
        title: 'New Auto Ride Request',
        body: `A parent requested a ride for ${child.displayCode}. Open Kid T Driver to accept or decline.`,
        priority: 'HIGH',
        deepLink: 'home',
      });
    }

    return this.toParentView(ride);
  }

  async listParentRides(principal: AuthenticatedPrincipal) {
    const rows = await this.prisma.directRide.findMany({
      where: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r: any) => this.toParentView(this.toRecord(r)));
  }

  // --- Driver Actions (D11–D23) ---

  private async requireVerifiedDriver(principal: AuthenticatedPrincipal) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        isActive: true,
      },
    });
    if (!driver) {
      throw new ForbiddenException('Active auto driver profile not found.');
    }
    if (driver.verificationStatus !== DriverVerificationStatus.APPROVED) {
      throw new ForbiddenException(
        'Only approved auto drivers may accept or operate child rides.',
      );
    }
    return driver;
  }

  async listDriverRideRequests(principal: AuthenticatedPrincipal) {
    const driver = await this.requireVerifiedDriver(principal);
    const rows = await this.prisma.directRide.findMany({
      where: {
        organizationId: principal.organizationId,
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows
      .map((r: any) => this.toRecord(r))
      .filter(
        (r) =>
          (r.status === 'REQUESTED' &&
            !r.declinedByDriverIds.includes(driver.id)) ||
          (r.driverId === driver.id &&
            r.status !== 'COMPLETED' &&
            r.status !== 'CANCELLED'),
      )
      .map((r) => this.toDriverView(r));
  }

  async acceptRide(
    principal: AuthenticatedPrincipal,
    rideId: string,
    ipAddress?: string,
  ) {
    const driver = await this.requireVerifiedDriver(principal);
    const existing = await this.prisma.directRide.findFirst({
      where: { id: rideId, organizationId: principal.organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Ride request not found.');
    }
    if (existing.status !== 'REQUESTED') {
      throw new BadRequestException(
        `Ride request is no longer available (status: ${existing.status}).`,
      );
    }

    const autos = await this.prisma.vehicle.findMany({
      where: { organizationId: principal.organizationId },
    });
    const approvedAuto = autos.find((v: any) => v.status === 'APPROVED');
    if (!approvedAuto) {
      throw new ForbiddenException(
        'Cannot accept ride: no approved auto-rickshaw is registered for this network.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: principal.userId },
    });

    const updated = await this.prisma.directRide.update({
      where: { id: existing.id },
      data: {
        status: 'DRIVER_ASSIGNED',
        driverId: driver.id,
        driverUserId: principal.userId,
        driverName: user?.displayName ?? 'Verified Auto Driver',
        autoRegistration: approvedAuto.registrationNumber,
      },
    });
    const ride = this.toRecord(updated);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'ride.accepted',
      resourceType: 'direct_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    await this.notifications.createSafeMilestoneNotification({
      organizationId: ride.organizationId,
      userId: ride.parentUserId,
      journeyId: ride.id,
      eventType: 'JOURNEY_STARTED',
    });

    return this.toDriverView(ride);
  }

  async declineRide(principal: AuthenticatedPrincipal, rideId: string) {
    const driver = await this.requireVerifiedDriver(principal);
    const existing = await this.prisma.directRide.findFirst({
      where: { id: rideId, organizationId: principal.organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Ride request not found.');
    }
    const declined = Array.isArray(existing.declinedByDriverIds)
      ? existing.declinedByDriverIds
      : [];
    if (!declined.includes(driver.id)) {
      await this.prisma.directRide.update({
        where: { id: existing.id },
        data: {
          declinedByDriverIds: [...declined, driver.id],
        },
      });
    }
    return { declined: true };
  }

  async advanceStatus(
    principal: AuthenticatedPrincipal,
    rideId: string,
    nextStatus: 'EN_ROUTE_TO_PICKUP' | 'ARRIVED_AT_PICKUP' | 'ARRIVED_AT_DROPOFF',
    ipAddress?: string,
  ) {
    const driver = await this.requireVerifiedDriver(principal);
    const existing = await this.prisma.directRide.findFirst({
      where: { id: rideId, organizationId: principal.organizationId },
    });
    if (!existing || existing.driverId !== driver.id) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }

    const allowed: Record<string, DirectRideStatus> = {
      EN_ROUTE_TO_PICKUP: 'DRIVER_ASSIGNED',
      ARRIVED_AT_PICKUP: 'EN_ROUTE_TO_PICKUP',
      ARRIVED_AT_DROPOFF: 'IN_TRANSIT',
    };
    if (existing.status !== allowed[nextStatus]) {
      throw new BadRequestException(
        `Cannot transition ride from ${existing.status} to ${nextStatus}.`,
      );
    }

    const updated = await this.prisma.directRide.update({
      where: { id: existing.id },
      data: { status: nextStatus },
    });
    const ride = this.toRecord(updated);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: `ride.status.${nextStatus.toLowerCase()}`,
      resourceType: 'direct_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    const statusCopy: Record<
      'EN_ROUTE_TO_PICKUP' | 'ARRIVED_AT_PICKUP' | 'ARRIVED_AT_DROPOFF',
      { title: string; body: string; priority: 'NORMAL' | 'HIGH' }
    > = {
      EN_ROUTE_TO_PICKUP: {
        title: 'Auto Driver On the Way',
        body: 'Your verified Auto Driver is heading to the pickup stop. Track live in Kid T.',
        priority: 'NORMAL',
      },
      ARRIVED_AT_PICKUP: {
        title: 'Auto Driver Arrived at Pickup',
        body: 'Your Auto Driver is waiting at pickup. Share your 4-digit pickup code in Kid T.',
        priority: 'HIGH',
      },
      ARRIVED_AT_DROPOFF: {
        title: 'Auto Driver Arrived at Drop-off',
        body: 'Your Auto Driver reached drop-off. Share the 4-digit handover code to complete.',
        priority: 'HIGH',
      },
    };
    const msg = statusCopy[nextStatus];
    await this.notifications.notifyUser({
      organizationId: ride.organizationId,
      userId: ride.parentUserId,
      journeyId: ride.id,
      eventType: nextStatus,
      title: msg.title,
      body: msg.body,
      priority: msg.priority,
      deepLink: 'track',
    });

    return this.toDriverView(ride);
  }

  /**
   * Non-negotiable safety gate (Section 6 & 9.1):
   * Driver MUST provide the parent's 4-digit Pickup Verification Code.
   */
  async verifyPickup(
    principal: AuthenticatedPrincipal,
    rideId: string,
    code: string,
    ipAddress?: string,
  ) {
    const driver = await this.requireVerifiedDriver(principal);
    const existing = await this.prisma.directRide.findFirst({
      where: { id: rideId, organizationId: principal.organizationId },
    });
    if (!existing || existing.driverId !== driver.id) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }
    if (existing.status !== 'ARRIVED_AT_PICKUP') {
      throw new BadRequestException(
        `Ride must be ARRIVED_AT_PICKUP to verify pickup (current: ${existing.status}).`,
      );
    }
    if ((existing.failedPickupAttempts ?? 0) >= 5) {
      throw new ForbiddenException(
        'Pickup verification locked after too many failed attempts. Contact operations.',
      );
    }
    if (!this.codesMatch(existing.pickupVerificationCode, code)) {
      const nextAttempts = (existing.failedPickupAttempts ?? 0) + 1;
      await this.prisma.directRide.update({
        where: { id: existing.id },
        data: { failedPickupAttempts: nextAttempts },
      });
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action: 'ride.pickup_verification.failed',
        resourceType: 'direct_ride',
        resourceId: existing.id,
        outcome: 'DENIED',
        metadata: { attempts: nextAttempts },
        ipAddress,
      });
      throw new ForbiddenException('Invalid child pickup verification code.');
    }

    const updated = await this.prisma.directRide.update({
      where: { id: existing.id },
      data: {
        status: 'IN_TRANSIT',
        pickupConfirmedAt: new Date(),
      },
    });
    const ride = this.toRecord(updated);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'ride.pickup_confirmed',
      resourceType: 'direct_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    await this.notifications.createSafeMilestoneNotification({
      organizationId: ride.organizationId,
      userId: ride.parentUserId,
      journeyId: ride.id,
      eventType: 'PICKUP',
    });

    return this.toDriverView(ride);
  }

  /**
   * Non-negotiable safety gate (Section 6 & 9.1):
   * Driver MUST provide the authorized recipient's 4-digit Handover Code.
   * Immediately stops and purges live GPS upon completion.
   */
  async verifyHandoverAndComplete(
    principal: AuthenticatedPrincipal,
    rideId: string,
    code: string,
    ipAddress?: string,
  ) {
    const driver = await this.requireVerifiedDriver(principal);
    const existing = await this.prisma.directRide.findFirst({
      where: { id: rideId, organizationId: principal.organizationId },
    });
    if (!existing || existing.driverId !== driver.id) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }
    if (existing.status !== 'ARRIVED_AT_DROPOFF') {
      throw new BadRequestException(
        `Ride must be ARRIVED_AT_DROPOFF to verify handover (current: ${existing.status}).`,
      );
    }
    if ((existing.failedHandoverAttempts ?? 0) >= 5) {
      throw new ForbiddenException(
        'Handover verification locked after too many failed attempts. Contact operations.',
      );
    }
    if (!this.codesMatch(existing.handoverVerificationCode, code)) {
      const nextAttempts = (existing.failedHandoverAttempts ?? 0) + 1;
      await this.prisma.directRide.update({
        where: { id: existing.id },
        data: { failedHandoverAttempts: nextAttempts },
      });
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action: 'ride.handover_verification.failed',
        resourceType: 'direct_ride',
        resourceId: existing.id,
        outcome: 'DENIED',
        metadata: { attempts: nextAttempts },
        ipAddress,
      });
      throw new ForbiddenException(
        'Invalid authorized handover verification code.',
      );
    }

    const now = new Date();
    const updated = await this.prisma.directRide.update({
      where: { id: existing.id },
      data: {
        status: 'COMPLETED',
        handoverConfirmedAt: now,
        completedAt: now,
        latestLatitude: null,
        latestLongitude: null,
        latestAccuracyMeters: null,
        latestLocationAt: null,
      },
    });
    const ride = this.toRecord(updated);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'ride.handover_completed',
      resourceType: 'direct_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    await this.notifications.createSafeMilestoneNotification({
      organizationId: ride.organizationId,
      userId: ride.parentUserId,
      journeyId: ride.id,
      eventType: 'JOURNEY_COMPLETED',
    });

    return this.toDriverView(ride);
  }

  async submitRideLocation(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto: RideLocationDto,
  ) {
    const driver = await this.requireVerifiedDriver(principal);
    const existing = await this.prisma.directRide.findFirst({
      where: { id: rideId, organizationId: principal.organizationId },
    });
    if (!existing || existing.driverId !== driver.id) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }
    if (!LIVE_TRACKING_STATUSES.has(existing.status as DirectRideStatus)) {
      throw new BadRequestException(
        `Location updates are only allowed during active approach/transit (current: ${existing.status}).`,
      );
    }

    const recordedAt = new Date();
    await this.prisma.directRide.update({
      where: { id: existing.id },
      data: {
        latestLatitude: dto.latitude,
        latestLongitude: dto.longitude,
        latestAccuracyMeters: dto.accuracyMeters ?? null,
        latestLocationAt: recordedAt,
      },
    });

    return {
      rideId: existing.id,
      freshness: classifyLocationFreshness(recordedAt),
      recordedAt: recordedAt.toISOString(),
    };
  }

  private toParentView(ride: DirectRideRecord) {
    const liveAllowed = LIVE_TRACKING_STATUSES.has(ride.status);
    const loc = liveAllowed ? ride.latestLocation : null;
    return {
      id: ride.id,
      childId: ride.childId,
      childDisplayCode: ride.childDisplayCode,
      pickupAddress: ride.pickupAddress,
      dropoffAddress: ride.dropoffAddress,
      instructions: ride.instructions,
      status: ride.status,
      driverName: ride.driverName,
      autoRegistration: ride.autoRegistration,
      pickupVerificationCode: ride.pickupVerificationCode,
      handoverVerificationCode: ride.handoverVerificationCode,
      pickupConfirmedAt: ride.pickupConfirmedAt,
      handoverConfirmedAt: ride.handoverConfirmedAt,
      completedAt: ride.completedAt,
      location: loc
        ? {
            latitude: loc.latitude,
            longitude: loc.longitude,
            accuracyMeters: loc.accuracyMeters,
            recordedAt: loc.recordedAt.toISOString(),
          }
        : null,
      freshness: loc
        ? classifyLocationFreshness(loc.recordedAt)
        : LocationFreshness.UNAVAILABLE,
      createdAt: ride.createdAt,
    };
  }

  /**
   * Driver view NEVER receives the parent's secret pickup/handover OTP codes.
   */
  private toDriverView(ride: DirectRideRecord) {
    return {
      id: ride.id,
      childDisplayCode: ride.childDisplayCode,
      pickupAddress: ride.pickupAddress,
      dropoffAddress: ride.dropoffAddress,
      instructions: ride.instructions,
      status: ride.status,
      autoRegistration: ride.autoRegistration,
      pickupConfirmedAt: ride.pickupConfirmedAt,
      handoverConfirmedAt: ride.handoverConfirmedAt,
      createdAt: ride.createdAt,
    };
  }
}
