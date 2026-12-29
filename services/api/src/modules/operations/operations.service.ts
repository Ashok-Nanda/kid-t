import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  GuardianLinkStatus,
  JourneyStatus,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CreateChildDto,
  CreateDriverDto,
  CreateJourneyDto,
  CreateRouteDto,
  CreateScheduleDto,
  CreateVehicleDto,
  LinkGuardianDto,
  ReviewDriverVerificationDto,
  SubmitDriverVerificationDto,
} from './dto/operations.dto';

function assertPrivateObjectKey(key: string): void {
  const trimmed = key.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    throw new BadRequestException(
      'Verification evidence must be a private object-storage key, never a public HTTP/HTTPS URL.',
    );
  }
}

@Injectable()
export class OperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  // --- Children & Guardian-Child Authorization ---

  async createChild(
    principal: AuthenticatedPrincipal,
    dto: CreateChildDto,
    ipAddress?: string,
  ) {
    const child = await this.prisma.child.create({
      data: {
        organizationId: principal.organizationId,
        displayCode: dto.displayCode.trim(),
        fullNameEncrypted: this.crypto.encryptField(dto.fullName.trim()),
        gradeOrGroup: dto.gradeOrGroup?.trim() ?? null,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.CHILD_CREATED,
      resourceType: 'child',
      resourceId: child.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return {
      id: child.id,
      displayCode: child.displayCode,
      fullName: dto.fullName.trim(),
      gradeOrGroup: child.gradeOrGroup,
      isActive: child.isActive,
      createdAt: child.createdAt,
    };
  }

  async listChildren(principal: AuthenticatedPrincipal, ipAddress?: string) {
    const rows = await this.prisma.child.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        guardianLinks: {
          select: {
            id: true,
            guardianUserId: true,
            relationship: true,
            status: true,
            verifiedAt: true,
            revokedAt: true,
          },
        },
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.CHILD_LIST_READ,
      resourceType: 'child',
      outcome: 'SUCCESS',
      metadata: { count: rows.length },
      ipAddress,
    });

    return rows.map((row) => ({
      id: row.id,
      displayCode: row.displayCode,
      fullName: this.crypto.decryptField(row.fullNameEncrypted),
      gradeOrGroup: row.gradeOrGroup,
      isActive: row.isActive,
      guardianLinks: row.guardianLinks,
    }));
  }

  async linkGuardian(
    principal: AuthenticatedPrincipal,
    childId: string,
    dto: LinkGuardianDto,
    ipAddress?: string,
  ) {
    if (dto.proofReference) {
      assertPrivateObjectKey(dto.proofReference);
    }

    const child = await this.prisma.child.findFirst({
      where: { id: childId, organizationId: principal.organizationId },
    });
    if (!child) {
      throw new NotFoundException('Child not found in organization.');
    }

    const guardianMembership = await this.prisma.organizationMembership.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: dto.guardianUserId,
        status: 'ACTIVE',
      },
    });
    if (!guardianMembership) {
      throw new BadRequestException(
        'Guardian user does not have an active membership in this organization.',
      );
    }

    const link = await this.prisma.guardianChild.upsert({
      where: {
        organizationId_guardianUserId_childId: {
          organizationId: principal.organizationId,
          guardianUserId: dto.guardianUserId,
          childId,
        },
      },
      update: {
        relationship: dto.relationship.trim(),
        proofReference: dto.proofReference?.trim() ?? null,
        status: GuardianLinkStatus.VERIFIED,
        verifiedByUserId: principal.userId,
        verifiedAt: new Date(),
        revokedAt: null,
      },
      create: {
        organizationId: principal.organizationId,
        guardianUserId: dto.guardianUserId,
        childId,
        relationship: dto.relationship.trim(),
        proofReference: dto.proofReference?.trim() ?? null,
        status: GuardianLinkStatus.VERIFIED,
        verifiedByUserId: principal.userId,
        verifiedAt: new Date(),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.GUARDIAN_LINK_CREATED,
      resourceType: 'guardian_child',
      resourceId: link.id,
      outcome: 'SUCCESS',
      metadata: { childId, guardianUserId: dto.guardianUserId },
      ipAddress,
    });

    return link;
  }

  async revokeGuardianLink(
    principal: AuthenticatedPrincipal,
    childId: string,
    linkId: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.guardianChild.findFirst({
      where: {
        id: linkId,
        childId,
        organizationId: principal.organizationId,
      },
    });
    if (!existing) {
      throw new NotFoundException('Guardian link not found in organization.');
    }

    const updated = await this.prisma.guardianChild.update({
      where: { id: existing.id },
      data: {
        status: GuardianLinkStatus.REVOKED,
        revokedAt: new Date(),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.GUARDIAN_LINK_REVOKED,
      resourceType: 'guardian_child',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      metadata: { childId, guardianUserId: existing.guardianUserId },
      ipAddress,
    });

    return updated;
  }

  // --- Drivers & Verification Workflow ---

  async createDriver(
    principal: AuthenticatedPrincipal,
    dto: CreateDriverDto,
    ipAddress?: string,
  ) {
    const membership = await this.prisma.organizationMembership.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: dto.userId,
        status: 'ACTIVE',
      },
    });
    if (!membership) {
      throw new BadRequestException(
        'Driver user does not belong to this organization.',
      );
    }

    const driver = await this.prisma.driver.create({
      data: {
        organizationId: principal.organizationId,
        userId: dto.userId,
        licenseNumberEncrypted: this.crypto.encryptField(dto.licenseNumber.trim()),
        verificationStatus: DriverVerificationStatus.PENDING,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.DRIVER_CREATED,
      resourceType: 'driver',
      resourceId: driver.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return {
      id: driver.id,
      userId: driver.userId,
      verificationStatus: driver.verificationStatus,
      isActive: driver.isActive,
      createdAt: driver.createdAt,
    };
  }

  async listDrivers(principal: AuthenticatedPrincipal) {
    return this.prisma.driver.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userId: true,
        verificationStatus: true,
        isActive: true,
        createdAt: true,
        user: { select: { displayName: true } },
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 3,
          select: {
            id: true,
            status: true,
            reviewedAt: true,
            expiresAt: true,
            createdAt: true,
          },
        },
      },
    });
  }

  async submitDriverVerification(
    principal: AuthenticatedPrincipal,
    driverId: string,
    dto: SubmitDriverVerificationDto,
    ipAddress?: string,
  ) {
    assertPrivateObjectKey(dto.evidenceObjectKey);

    const driver = await this.prisma.driver.findFirst({
      where: { id: driverId, organizationId: principal.organizationId },
    });
    if (!driver) {
      throw new NotFoundException('Driver not found in organization.');
    }

    const verification = await this.prisma.driverVerification.create({
      data: {
        organizationId: principal.organizationId,
        driverId,
        evidenceObjectKey: dto.evidenceObjectKey.trim(),
        status: DriverVerificationStatus.PENDING,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.DRIVER_VERIFICATION_SUBMITTED,
      resourceType: 'driver_verification',
      resourceId: verification.id,
      outcome: 'SUCCESS',
      metadata: { driverId },
      ipAddress,
    });

    return verification;
  }

  async reviewDriverVerification(
    principal: AuthenticatedPrincipal,
    driverId: string,
    verificationId: string,
    dto: ReviewDriverVerificationDto,
    ipAddress?: string,
  ) {
    const verification = await this.prisma.driverVerification.findFirst({
      where: {
        id: verificationId,
        driverId,
        organizationId: principal.organizationId,
      },
    });
    if (!verification) {
      throw new NotFoundException(
        'Driver verification record not found in organization.',
      );
    }

    const reviewedAt = new Date();
    const updatedVerification = await this.prisma.driverVerification.update({
      where: { id: verification.id },
      data: {
        status: dto.decision,
        reviewerUserId: principal.userId,
        reviewNotes: dto.reviewNotes?.trim() ?? null,
        reviewedAt,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });

    const updatedDriver = await this.prisma.driver.update({
      where: { id: driverId },
      data: { verificationStatus: dto.decision },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.DRIVER_VERIFICATION_REVIEWED,
      resourceType: 'driver_verification',
      resourceId: verification.id,
      outcome: 'SUCCESS',
      metadata: { driverId, decision: dto.decision },
      ipAddress,
    });

    if (this.notifications && updatedDriver?.userId) {
      const approved = dto.decision === DriverVerificationStatus.APPROVED;
      await this.notifications.notifyUser({
        organizationId: principal.organizationId,
        userId: updatedDriver.userId,
        eventType: 'DRIVER_VERIFICATION_UPDATED',
        title: approved
          ? 'Driver Verification Approved'
          : 'Driver Verification Update',
        body: approved
          ? 'Your KYC & license verification is approved. You can now accept children and start rides.'
          : `Verification status updated to ${dto.decision}.${dto.reviewNotes ? ` Note: ${dto.reviewNotes.trim()}` : ''}`,
        priority: 'HIGH',
        deepLink: 'home',
      });
    }

    return updatedVerification;
  }

  // --- Vehicles, Routes, Stops & Schedules ---

  async createVehicle(
    principal: AuthenticatedPrincipal,
    dto: CreateVehicleDto,
    ipAddress?: string,
  ) {
    const vehicle = await this.prisma.vehicle.create({
      data: {
        organizationId: principal.organizationId,
        registrationNumber: dto.registrationNumber.trim().toUpperCase(),
        capacity: dto.capacity,
        status: VehicleStatus.PENDING,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.VEHICLE_CREATED,
      resourceType: 'vehicle',
      resourceId: vehicle.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return vehicle;
  }

  async listVehicles(principal: AuthenticatedPrincipal) {
    return this.prisma.vehicle.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateVehicleStatus(
    principal: AuthenticatedPrincipal,
    vehicleId: string,
    status: VehicleStatus,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, organizationId: principal.organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Vehicle not found in organization.');
    }

    const updated = await this.prisma.vehicle.update({
      where: { id: existing.id },
      data: { status },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.VEHICLE_STATUS_UPDATED,
      resourceType: 'vehicle',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      metadata: { previousStatus: existing.status, newStatus: status },
      ipAddress,
    });

    return updated;
  }

  async createRoute(
    principal: AuthenticatedPrincipal,
    dto: CreateRouteDto,
    ipAddress?: string,
  ) {
    const route = await this.prisma.route.create({
      data: {
        organizationId: principal.organizationId,
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        stops: {
          create: dto.stops.map((s) => ({
            organizationId: principal.organizationId,
            sequence: s.sequence,
            name: s.name.trim(),
            latitude: s.latitude,
            longitude: s.longitude,
          })),
        },
      },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.ROUTE_CREATED,
      resourceType: 'route',
      resourceId: route.id,
      outcome: 'SUCCESS',
      metadata: { stopCount: route.stops.length },
      ipAddress,
    });

    return route;
  }

  async listRoutes(principal: AuthenticatedPrincipal) {
    return this.prisma.route.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
  }

  async createSchedule(
    principal: AuthenticatedPrincipal,
    dto: CreateScheduleDto,
    ipAddress?: string,
  ) {
    const route = await this.prisma.route.findFirst({
      where: { id: dto.routeId, organizationId: principal.organizationId },
    });
    if (!route) {
      throw new NotFoundException('Route not found in organization.');
    }

    const schedule = await this.prisma.schedule.create({
      data: {
        organizationId: principal.organizationId,
        routeId: route.id,
        name: dto.name.trim(),
        daysOfWeek: dto.daysOfWeek,
        departureTimeUtc: dto.departureTimeUtc.trim(),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.SCHEDULE_CREATED,
      resourceType: 'schedule',
      resourceId: schedule.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return schedule;
  }

  async listSchedules(principal: AuthenticatedPrincipal) {
    return this.prisma.schedule.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
      include: { route: { select: { id: true, code: true, name: true } } },
    });
  }

  // --- Journeys & Assignment Safety Gates ---

  async createJourney(
    principal: AuthenticatedPrincipal,
    dto: CreateJourneyDto,
    ipAddress?: string,
  ) {
    const uniqueChildIds = Array.from(new Set(dto.passengerChildIds));

    const [route, driver, vehicle] = await Promise.all([
      this.prisma.route.findFirst({
        where: {
          id: dto.routeId,
          organizationId: principal.organizationId,
          isActive: true,
        },
      }),
      this.prisma.driver.findFirst({
        where: {
          id: dto.driverId,
          organizationId: principal.organizationId,
        },
      }),
      this.prisma.vehicle.findFirst({
        where: {
          id: dto.vehicleId,
          organizationId: principal.organizationId,
        },
      }),
    ]);

    if (!route) {
      throw new NotFoundException('Active route not found in organization.');
    }
    if (!driver) {
      throw new NotFoundException('Driver not found in organization.');
    }
    if (!driver.isActive || driver.verificationStatus !== DriverVerificationStatus.APPROVED) {
      throw new BadRequestException(
        'Cannot assign journey: driver must be active and verification-approved.',
      );
    }
    if (!vehicle) {
      throw new NotFoundException('Vehicle not found in organization.');
    }
    if (vehicle.status !== VehicleStatus.APPROVED) {
      throw new BadRequestException(
        'Cannot assign journey: vehicle must be approved.',
      );
    }
    if (uniqueChildIds.length > vehicle.capacity) {
      throw new BadRequestException(
        `Passenger count (${uniqueChildIds.length}) exceeds vehicle capacity (${vehicle.capacity}).`,
      );
    }

    const children = await this.prisma.child.findMany({
      where: {
        id: { in: uniqueChildIds },
        organizationId: principal.organizationId,
        isActive: true,
      },
      include: {
        guardianLinks: {
          where: {
            organizationId: principal.organizationId,
            status: GuardianLinkStatus.VERIFIED,
            revokedAt: null,
          },
        },
      },
    });

    if (children.length !== uniqueChildIds.length) {
      throw new BadRequestException(
        'One or more children are not active in this organization.',
      );
    }

    const unlinkedChild = children.find((c) => c.guardianLinks.length === 0);
    if (unlinkedChild) {
      throw new BadRequestException(
        `Child ${unlinkedChild.displayCode} does not have an active verified guardian link.`,
      );
    }

    const journey = await this.prisma.journey.create({
      data: {
        organizationId: principal.organizationId,
        routeId: route.id,
        scheduleId: dto.scheduleId ?? null,
        driverId: driver.id,
        vehicleId: vehicle.id,
        serviceDate: new Date(dto.serviceDate),
        status: JourneyStatus.PLANNED,
        passengers: {
          create: uniqueChildIds.map((childId) => ({
            organizationId: principal.organizationId,
            childId,
          })),
        },
      },
      include: {
        route: { select: { id: true, code: true, name: true } },
        vehicle: { select: { id: true, registrationNumber: true, capacity: true } },
        passengers: { select: { childId: true } },
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.JOURNEY_CREATED,
      resourceType: 'journey',
      resourceId: journey.id,
      outcome: 'SUCCESS',
      metadata: {
        routeId: route.id,
        driverId: driver.id,
        vehicleId: vehicle.id,
        passengerCount: uniqueChildIds.length,
      },
      ipAddress,
    });

    return journey;
  }

  async listJourneys(principal: AuthenticatedPrincipal) {
    return this.prisma.journey.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { serviceDate: 'desc' },
      include: {
        route: {
          select: {
            id: true,
            code: true,
            name: true,
            stops: {
              orderBy: { sequence: 'asc' },
              select: {
                id: true,
                sequence: true,
                name: true,
                latitude: true,
                longitude: true,
              },
            },
          },
        },
        driver: {
          select: {
            id: true,
            verificationStatus: true,
            user: { select: { displayName: true } },
          },
        },
        vehicle: { select: { id: true, registrationNumber: true, status: true } },
        passengers: { select: { childId: true } },
        locationSamples: {
          orderBy: { recordedAt: 'desc' },
          take: 1,
          select: {
            latitude: true,
            longitude: true,
            speedKmh: true,
            recordedAt: true,
          },
        },
      },
    });
  }

  async listReferrals(principal: AuthenticatedPrincipal) {
    return this.prisma.referral.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        referrer: {
          select: { id: true, displayName: true },
        },
      },
    });
  }

  async listLiveRides(principal: AuthenticatedPrincipal) {
    const [journeys, recurringRides, directRides] = await Promise.all([
      this.prisma.journey.findMany({
        where: {
          organizationId: principal.organizationId,
          status: { in: [JourneyStatus.PLANNED, JourneyStatus.PUBLISHED, JourneyStatus.ACTIVE] },
        },
        orderBy: { serviceDate: 'desc' },
        include: {
          route: {
            select: {
              id: true,
              code: true,
              name: true,
              stops: {
                orderBy: { sequence: 'asc' },
                select: {
                  id: true,
                  sequence: true,
                  name: true,
                  latitude: true,
                  longitude: true,
                },
              },
            },
          },
          driver: {
            select: {
              id: true,
              user: { select: { displayName: true } },
            },
          },
          vehicle: { select: { id: true, registrationNumber: true } },
          passengers: { select: { childId: true } },
          locationSamples: {
            orderBy: { recordedAt: 'desc' },
            take: 1,
            select: {
              latitude: true,
              longitude: true,
              speedKmh: true,
              recordedAt: true,
            },
          },
        },
      }),
      this.prisma.recurringRide.findMany({
        where: {
          organizationId: principal.organizationId,
          status: 'ACTIVE',
        },
        orderBy: { startedAt: 'desc' },
        include: {
          route: {
            select: {
              id: true,
              code: true,
              name: true,
              stops: {
                orderBy: { sequence: 'asc' },
                select: {
                  id: true,
                  sequence: true,
                  name: true,
                  latitude: true,
                  longitude: true,
                },
              },
            },
          },
          driver: {
            select: {
              id: true,
              displayName: true,
              user: { select: { displayName: true } },
            },
          },
        },
      }),
      this.prisma.directRide.findMany({
        where: {
          organizationId: principal.organizationId,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          childDisplayCode: true,
          pickupAddress: true,
          dropoffAddress: true,
          status: true,
          driverName: true,
          autoRegistration: true,
          latestLatitude: true,
          latestLongitude: true,
          latestLocationAt: true,
          createdAt: true,
        },
      }),
    ]);

    return { journeys, recurringRides, directRides };
  }

  async publishJourney(
    principal: AuthenticatedPrincipal,
    journeyId: string,
    ipAddress?: string,
  ) {
    const journey = await this.prisma.journey.findFirst({
      where: { id: journeyId, organizationId: principal.organizationId },
    });
    if (!journey) {
      throw new NotFoundException('Journey not found in organization.');
    }
    if (journey.status !== JourneyStatus.PLANNED) {
      throw new BadRequestException(
        `Only PLANNED journeys can be published (current status: ${journey.status}).`,
      );
    }

    const updated = await this.prisma.journey.update({
      where: { id: journey.id },
      data: { status: JourneyStatus.PUBLISHED },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.JOURNEY_PUBLISHED,
      resourceType: 'journey',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    if (this.notifications) {
      const driver = await this.prisma.driver.findFirst({
        where: { id: journey.driverId, organizationId: principal.organizationId },
      });
      if (driver?.userId) {
        await this.notifications.notifyUser({
          organizationId: principal.organizationId,
          userId: driver.userId,
          journeyId: updated.id,
          eventType: 'JOURNEY_ASSIGNED',
          title: 'New Auto Ride Assigned',
          body: 'Operations published a scheduled child transport journey to your schedule. Open Kid T Driver to review.',
          priority: 'HIGH',
          deepLink: 'home',
        });
      }
    }

    return updated;
  }
}
