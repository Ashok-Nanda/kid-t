import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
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
import {
  classifyLocationFreshness,
} from '../journeys/mobile-journey.service';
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
  private readonly rides = new Map<string, DirectRideRecord>();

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

    const ride: DirectRideRecord = {
      id: randomUUID(),
      organizationId: principal.organizationId,
      parentUserId: principal.userId,
      childId: child.id,
      childDisplayCode: child.displayCode,
      pickupAddress: dto.pickupAddress.trim(),
      dropoffAddress: dto.dropoffAddress.trim(),
      instructions: dto.instructions?.trim() ?? null,
      status: 'REQUESTED',
      driverId: null,
      driverUserId: null,
      driverName: null,
      autoRegistration: null,
      pickupVerificationCode: this.generateCode(),
      handoverVerificationCode: this.generateCode(),
      failedPickupAttempts: 0,
      failedHandoverAttempts: 0,
      pickupConfirmedAt: null,
      handoverConfirmedAt: null,
      completedAt: null,
      declinedByDriverIds: [],
      latestLocation: null,
      createdAt: new Date().toISOString(),
    };

    this.rides.set(ride.id, ride);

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

    return this.toParentView(ride);
  }

  async listParentRides(principal: AuthenticatedPrincipal) {
    return Array.from(this.rides.values())
      .filter(
        (r) =>
          r.organizationId === principal.organizationId &&
          r.parentUserId === principal.userId,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => this.toParentView(r));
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
    return Array.from(this.rides.values())
      .filter(
        (r) =>
          r.organizationId === principal.organizationId &&
          ((r.status === 'REQUESTED' &&
            !r.declinedByDriverIds.includes(driver.id)) ||
            (r.driverId === driver.id &&
              r.status !== 'COMPLETED' &&
              r.status !== 'CANCELLED')),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => this.toDriverView(r));
  }

  async acceptRide(
    principal: AuthenticatedPrincipal,
    rideId: string,
    ipAddress?: string,
  ) {
    const driver = await this.requireVerifiedDriver(principal);
    const ride = this.rides.get(rideId);
    if (!ride || ride.organizationId !== principal.organizationId) {
      throw new NotFoundException('Ride request not found.');
    }
    if (ride.status !== 'REQUESTED') {
      throw new BadRequestException(
        `Ride request is no longer available (status: ${ride.status}).`,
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

    ride.status = 'DRIVER_ASSIGNED';
    ride.driverId = driver.id;
    ride.driverUserId = principal.userId;
    ride.driverName = user?.displayName ?? 'Verified Auto Driver';
    ride.autoRegistration = approvedAuto.registrationNumber;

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
    const ride = this.rides.get(rideId);
    if (!ride || ride.organizationId !== principal.organizationId) {
      throw new NotFoundException('Ride request not found.');
    }
    if (!ride.declinedByDriverIds.includes(driver.id)) {
      ride.declinedByDriverIds.push(driver.id);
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
    const ride = this.rides.get(rideId);
    if (
      !ride ||
      ride.organizationId !== principal.organizationId ||
      ride.driverId !== driver.id
    ) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }

    const allowed: Record<string, DirectRideStatus> = {
      EN_ROUTE_TO_PICKUP: 'DRIVER_ASSIGNED',
      ARRIVED_AT_PICKUP: 'EN_ROUTE_TO_PICKUP',
      ARRIVED_AT_DROPOFF: 'IN_TRANSIT',
    };
    if (ride.status !== allowed[nextStatus]) {
      throw new BadRequestException(
        `Cannot transition ride from ${ride.status} to ${nextStatus}.`,
      );
    }

    ride.status = nextStatus;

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
    const ride = this.rides.get(rideId);
    if (
      !ride ||
      ride.organizationId !== principal.organizationId ||
      ride.driverId !== driver.id
    ) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }
    if (ride.status !== 'ARRIVED_AT_PICKUP') {
      throw new BadRequestException(
        `Ride must be ARRIVED_AT_PICKUP to verify pickup (current: ${ride.status}).`,
      );
    }
    if (ride.failedPickupAttempts >= 5) {
      throw new ForbiddenException(
        'Pickup verification locked after too many failed attempts. Contact operations.',
      );
    }
    if (!this.codesMatch(ride.pickupVerificationCode, code)) {
      ride.failedPickupAttempts += 1;
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action: 'ride.pickup_verification.failed',
        resourceType: 'direct_ride',
        resourceId: ride.id,
        outcome: 'DENIED',
        metadata: { attempts: ride.failedPickupAttempts },
        ipAddress,
      });
      throw new ForbiddenException('Invalid child pickup verification code.');
    }

    ride.status = 'IN_TRANSIT';
    ride.pickupConfirmedAt = new Date().toISOString();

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
    const ride = this.rides.get(rideId);
    if (
      !ride ||
      ride.organizationId !== principal.organizationId ||
      ride.driverId !== driver.id
    ) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }
    if (ride.status !== 'ARRIVED_AT_DROPOFF') {
      throw new BadRequestException(
        `Ride must be ARRIVED_AT_DROPOFF to verify handover (current: ${ride.status}).`,
      );
    }
    if (ride.failedHandoverAttempts >= 5) {
      throw new ForbiddenException(
        'Handover verification locked after too many failed attempts. Contact operations.',
      );
    }
    if (!this.codesMatch(ride.handoverVerificationCode, code)) {
      ride.failedHandoverAttempts += 1;
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action: 'ride.handover_verification.failed',
        resourceType: 'direct_ride',
        resourceId: ride.id,
        outcome: 'DENIED',
        metadata: { attempts: ride.failedHandoverAttempts },
        ipAddress,
      });
      throw new ForbiddenException('Invalid authorized handover verification code.');
    }

    const now = new Date().toISOString();
    ride.status = 'COMPLETED';
    ride.handoverConfirmedAt = now;
    ride.completedAt = now;
    ride.latestLocation = null; // Immediately purge live GPS on completion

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
    const ride = this.rides.get(rideId);
    if (
      !ride ||
      ride.organizationId !== principal.organizationId ||
      ride.driverId !== driver.id
    ) {
      throw new ForbiddenException('Driver is not assigned to this ride.');
    }
    if (!LIVE_TRACKING_STATUSES.has(ride.status)) {
      throw new BadRequestException(
        `Location updates are only allowed during active approach/transit (current: ${ride.status}).`,
      );
    }

    ride.latestLocation = {
      latitude: dto.latitude,
      longitude: dto.longitude,
      accuracyMeters: dto.accuracyMeters ?? null,
      recordedAt: new Date(),
    };

    return {
      rideId: ride.id,
      freshness: classifyLocationFreshness(ride.latestLocation.recordedAt),
      recordedAt: ride.latestLocation.recordedAt.toISOString(),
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
