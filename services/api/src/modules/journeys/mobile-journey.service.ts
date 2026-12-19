import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  GuardianLinkStatus,
  JourneyStatus,
  LocationFreshness,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  RecordPickupDropDto,
  SubmitLocationDto,
} from './dto/mobile-journey.dto';
import { LocationCacheService } from './location-cache.service';

export const LOCATION_STALE_THRESHOLD_MS = 60_000;

export function classifyLocationFreshness(
  recordedAt: Date | null | undefined,
  nowMs = Date.now(),
  staleThresholdMs = LOCATION_STALE_THRESHOLD_MS,
): LocationFreshness {
  if (!recordedAt) return LocationFreshness.UNAVAILABLE;
  const ageMs = nowMs - recordedAt.getTime();
  return ageMs > staleThresholdMs
    ? LocationFreshness.STALE
    : LocationFreshness.LIVE;
}

@Injectable()
export class MobileJourneyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly locationCache: LocationCacheService = new LocationCacheService(),
    private readonly notifications?: NotificationsService,
  ) {}

  private async notifyVerifiedGuardians(
    organizationId: string,
    journeyId: string,
    childIds: string[],
    eventType: 'JOURNEY_STARTED' | 'PICKUP' | 'DROP' | 'JOURNEY_COMPLETED',
  ): Promise<void> {
    if (!this.notifications || childIds.length === 0) return;
    const links = await this.prisma.guardianChild.findMany({
      where: {
        organizationId,
        childId: { in: childIds },
        status: GuardianLinkStatus.VERIFIED,
        revokedAt: null,
      },
      select: { guardianUserId: true },
    });
    const guardianIds = Array.from(new Set(links.map((l) => l.guardianUserId)));
    await Promise.all(
      guardianIds.map((userId) =>
        this.notifications!.createSafeMilestoneNotification({
          organizationId,
          userId,
          journeyId,
          eventType,
        }),
      ),
    );
  }

  // --- Driver Surface ---

  private async resolveAssignedJourney(
    principal: AuthenticatedPrincipal,
    journeyId: string,
  ) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        isActive: true,
      },
    });
    if (!driver) {
      throw new ForbiddenException('Caller does not have an active driver profile.');
    }

    const journey = await this.prisma.journey.findFirst({
      where: {
        id: journeyId,
        organizationId: principal.organizationId,
      },
      include: {
        vehicle: true,
        passengers: { select: { childId: true } },
      },
    });

    if (!journey) {
      throw new NotFoundException('Journey not found in organization.');
    }
    if (journey.driverId !== driver.id) {
      throw new ForbiddenException('Driver is not assigned to this journey.');
    }

    return { driver, journey };
  }

  async listDriverAssignedJourneys(principal: AuthenticatedPrincipal) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        isActive: true,
      },
    });
    if (!driver) {
      return [];
    }

    return this.prisma.journey.findMany({
      where: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        status: { in: [JourneyStatus.PUBLISHED, JourneyStatus.ACTIVE] },
      },
      orderBy: { serviceDate: 'asc' },
      select: {
        id: true,
        serviceDate: true,
        status: true,
        startedAt: true,
        route: {
          select: {
            id: true,
            code: true,
            name: true,
            stops: {
              orderBy: { sequence: 'asc' },
              select: { id: true, sequence: true, name: true },
            },
          },
        },
        vehicle: { select: { id: true, registrationNumber: true } },
        passengers: {
          select: {
            childId: true,
            child: { select: { displayCode: true, gradeOrGroup: true } },
          },
        },
      },
    });
  }

  async startJourney(
    principal: AuthenticatedPrincipal,
    journeyId: string,
    ipAddress?: string,
  ) {
    const { driver, journey } = await this.resolveAssignedJourney(
      principal,
      journeyId,
    );

    if (journey.status !== JourneyStatus.PUBLISHED) {
      throw new BadRequestException(
        `Only PUBLISHED journeys can be started (current status: ${journey.status}).`,
      );
    }
    if (driver.verificationStatus !== DriverVerificationStatus.APPROVED) {
      throw new ForbiddenException('Driver verification is not approved.');
    }
    if (journey.vehicle.status !== VehicleStatus.APPROVED) {
      throw new BadRequestException('Assigned vehicle is not approved.');
    }

    const updated = await this.prisma.journey.update({
      where: { id: journey.id },
      data: {
        status: JourneyStatus.ACTIVE,
        startedAt: new Date(),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.JOURNEY_STARTED,
      resourceType: 'journey',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    await this.notifyVerifiedGuardians(
      principal.organizationId,
      updated.id,
      journey.passengers.map((p) => p.childId),
      'JOURNEY_STARTED',
    );

    return updated;
  }

  async submitLocation(
    principal: AuthenticatedPrincipal,
    journeyId: string,
    dto: SubmitLocationDto,
  ) {
    const { driver, journey } = await this.resolveAssignedJourney(
      principal,
      journeyId,
    );

    if (journey.status !== JourneyStatus.ACTIVE) {
      throw new BadRequestException(
        `Location updates are only permitted for ACTIVE journeys (current status: ${journey.status}).`,
      );
    }

    const recordedAt = new Date(dto.recordedAt);
    const sample = await this.prisma.locationSample.create({
      data: {
        organizationId: principal.organizationId,
        journeyId: journey.id,
        driverId: driver.id,
        latitude: dto.latitude,
        longitude: dto.longitude,
        accuracyMeters: dto.accuracyMeters ?? null,
        recordedAt,
      },
    });

    this.locationCache.set(journey.id, {
      latitude: sample.latitude,
      longitude: sample.longitude,
      accuracyMeters: sample.accuracyMeters,
      recordedAt: sample.recordedAt,
    });

    return {
      id: sample.id,
      journeyId: sample.journeyId,
      recordedAt: sample.recordedAt,
      freshness: classifyLocationFreshness(sample.recordedAt),
    };
  }

  async recordPickupDrop(
    principal: AuthenticatedPrincipal,
    journeyId: string,
    dto: RecordPickupDropDto,
    ipAddress?: string,
  ) {
    const { journey } = await this.resolveAssignedJourney(principal, journeyId);

    if (journey.status !== JourneyStatus.ACTIVE) {
      throw new BadRequestException(
        `Pickup/drop events require an ACTIVE journey (current status: ${journey.status}).`,
      );
    }

    const isPassenger = journey.passengers.some((p) => p.childId === dto.childId);
    if (!isPassenger) {
      throw new ForbiddenException('Child is not assigned to this journey.');
    }

    // Idempotent check for safe offline retry
    const existing = await this.prisma.pickupDropEvent.findUnique({
      where: {
        journeyId_idempotencyKey: {
          journeyId: journey.id,
          idempotencyKey: dto.idempotencyKey,
        },
      },
    });
    if (existing) {
      return { event: existing, deduplicated: true };
    }

    const event = await this.prisma.pickupDropEvent.create({
      data: {
        organizationId: principal.organizationId,
        journeyId: journey.id,
        childId: dto.childId,
        stopId: dto.stopId ?? null,
        actorUserId: principal.userId,
        eventType: dto.eventType,
        idempotencyKey: dto.idempotencyKey,
        notes: dto.notes?.trim() ?? null,
        recordedAt: new Date(dto.recordedAt),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.JOURNEY_PICKUP_DROP_RECORDED,
      resourceType: 'pickup_drop_event',
      resourceId: event.id,
      outcome: 'SUCCESS',
      metadata: {
        journeyId: journey.id,
        childId: dto.childId,
        eventType: dto.eventType,
      },
      ipAddress,
    });

    await this.notifyVerifiedGuardians(
      principal.organizationId,
      journey.id,
      [dto.childId],
      dto.eventType,
    );

    return { event, deduplicated: false };
  }

  async completeJourney(
    principal: AuthenticatedPrincipal,
    journeyId: string,
    ipAddress?: string,
  ) {
    const { journey } = await this.resolveAssignedJourney(principal, journeyId);

    if (journey.status !== JourneyStatus.ACTIVE) {
      throw new BadRequestException(
        `Only ACTIVE journeys can be completed (current status: ${journey.status}).`,
      );
    }

    const updated = await this.prisma.journey.update({
      where: { id: journey.id },
      data: {
        status: JourneyStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    // Immediately purge ephemeral cached coordinates when journey ends.
    this.locationCache.clear(journey.id);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.JOURNEY_COMPLETED,
      resourceType: 'journey',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    await this.notifyVerifiedGuardians(
      principal.organizationId,
      updated.id,
      journey.passengers.map((p) => p.childId),
      'JOURNEY_COMPLETED',
    );

    return updated;
  }

  // --- Parent / Guardian Surface ---

  async listParentChildren(principal: AuthenticatedPrincipal) {
    const links = await this.prisma.guardianChild.findMany({
      where: {
        organizationId: principal.organizationId,
        guardianUserId: principal.userId,
        status: GuardianLinkStatus.VERIFIED,
        revokedAt: null,
        child: { isActive: true },
      },
      include: {
        child: true,
      },
    });

    return links.map((link) => ({
      id: link.child.id,
      displayCode: link.child.displayCode,
      fullName: this.crypto.decryptField(link.child.fullNameEncrypted),
      gradeOrGroup: link.child.gradeOrGroup,
      relationship: link.relationship,
    }));
  }

  async getParentChildActiveJourney(
    principal: AuthenticatedPrincipal,
    childId: string,
    ipAddress?: string,
  ) {
    const link = await this.prisma.guardianChild.findFirst({
      where: {
        organizationId: principal.organizationId,
        guardianUserId: principal.userId,
        childId,
        status: GuardianLinkStatus.VERIFIED,
        revokedAt: null,
      },
    });

    if (!link) {
      throw new ForbiddenException(
        'Guardian does not have an active verified relationship with this child.',
      );
    }

    const passengerRecord = await this.prisma.journeyPassenger.findFirst({
      where: {
        organizationId: principal.organizationId,
        childId,
        journey: {
          status: {
            in: [
              JourneyStatus.ACTIVE,
              JourneyStatus.PUBLISHED,
              JourneyStatus.COMPLETED,
            ],
          },
        },
      },
      orderBy: { journey: { serviceDate: 'desc' } },
      include: {
        journey: {
          include: {
            route: { select: { id: true, code: true, name: true } },
            vehicle: { select: { registrationNumber: true } },
            locationSamples: {
              orderBy: { recordedAt: 'desc' },
              take: 1,
            },
            pickupDropEvents: {
              where: { childId },
              orderBy: { recordedAt: 'asc' },
              select: {
                id: true,
                eventType: true,
                recordedAt: true,
                stopId: true,
              },
            },
          },
        },
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.PARENT_JOURNEY_VIEWED,
      resourceType: 'child_journey',
      resourceId: passengerRecord?.journeyId ?? childId,
      outcome: 'SUCCESS',
      ipAddress,
    });

    if (!passengerRecord) {
      return {
        journey: null,
        location: null,
        freshness: LocationFreshness.UNAVAILABLE,
        milestones: [],
      };
    }

    const journey = passengerRecord.journey;
    // Safety invariant: precise location is ONLY exposed while journey is ACTIVE.
    const latestSample =
      journey.status === JourneyStatus.ACTIVE
        ? journey.locationSamples[0] ?? null
        : null;
    const freshness = classifyLocationFreshness(latestSample?.recordedAt ?? null);

    return {
      journey: {
        id: journey.id,
        status: journey.status,
        serviceDate: journey.serviceDate,
        startedAt: journey.startedAt,
        completedAt: journey.completedAt,
        route: journey.route,
        vehicleRegistration: journey.vehicle.registrationNumber,
      },
      location: latestSample
        ? {
            latitude: latestSample.latitude,
            longitude: latestSample.longitude,
            accuracyMeters: latestSample.accuracyMeters,
            recordedAt: latestSample.recordedAt,
          }
        : null,
      freshness,
      milestones: journey.pickupDropEvents,
    };
  }
}
