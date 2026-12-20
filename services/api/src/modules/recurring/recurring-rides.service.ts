import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  LocationFreshness,
} from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { classifyLocationFreshness } from '../journeys/mobile-journey.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  AssignChildStopDto,
  CreateDriverRouteDto,
  LinkChildToDriverByMobileDto,
  RecurringLocationPingDto,
  ScanStudentIdCardDto,
  StartRecurringRideDto,
} from './dto/recurring.dto';

export interface DriverRosterLink {
  id: string;
  organizationId: string;
  parentUserId: string;
  childId: string;
  studentIdCardCode: string;
  driverId: string;
  driverUserId: string;
  driverMobileNormalized: string;
  status: 'PENDING_DRIVER_ACCEPT' | 'ACCEPTED';
  routeId: string | null;
  pickupStopId: string | null;
  dropStopId: string | null;
  createdAt: string;
}

export interface DriverCustomRoute {
  id: string;
  organizationId: string;
  driverId: string;
  name: string;
  stops: Array<{ id: string; sequence: number; name: string; latitude: number; longitude: number }>;
  createdAt: string;
}

export interface RecurringRideSession {
  id: string;
  organizationId: string;
  driverId: string;
  routeId: string;
  direction: 'TO_DESTINATION' | 'TO_HOME';
  status: 'ACTIVE' | 'COMPLETED';
  startedAt: string;
  completedAt: string | null;
  latestLocation: {
    latitude: number;
    longitude: number;
    speedKmh: number;
    etaSecondsToNextStop: number | null;
    countdownActive: boolean;
    recordedAt: Date;
  } | null;
  events: Array<{
    id: string;
    childId: string;
    studentIdCardCode: string;
    eventType: 'PICKUP' | 'DROP';
    locationLabel: string;
    recordedAt: string;
  }>;
}

@Injectable()
export class RecurringRidesService {
  // Synthetic driver mobile registry for local/demo lookup by driver mobile number
  private readonly driverMobileDirectory = new Map<string, { driverId: string; userId: string }>([
    ['+919876543210', { driverId: '00000000-0000-4000-8000-000000000030', userId: '00000000-0000-4000-8000-000000000011' }],
    ['9876543210', { driverId: '00000000-0000-4000-8000-000000000030', userId: '00000000-0000-4000-8000-000000000011' }],
  ]);

  private readonly rosterLinks = new Map<string, DriverRosterLink>();
  private readonly driverRoutes = new Map<string, DriverCustomRoute>();
  private readonly activeRides = new Map<string, RecurringRideSession>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private normalizeMobile(raw: string): string {
    return raw.replace(/[\s-]/g, '').trim();
  }

  // --- ONE-TIME SETUP ---

  /**
   * 1. Parent attaches child to a registered Auto Driver using Driver's Mobile Number.
   */
  async linkChildToDriverByMobile(
    principal: AuthenticatedPrincipal,
    dto: LinkChildToDriverByMobileDto,
    ipAddress?: string,
  ) {
    const mobile = this.normalizeMobile(dto.driverMobileNumber);
    const entry = this.driverMobileDirectory.get(mobile);
    if (!entry) {
      throw new NotFoundException(
        'No registered Auto Driver found on Kid T with that mobile number.',
      );
    }

    const driver = await this.prisma.driver.findFirst({
      where: {
        id: entry.driverId,
        organizationId: principal.organizationId,
        isActive: true,
      },
    });
    if (!driver || driver.verificationStatus !== DriverVerificationStatus.APPROVED) {
      throw new ForbiddenException(
        'Auto Driver is not yet verified on Kid T.',
      );
    }

    const link: DriverRosterLink = {
      id: randomUUID(),
      organizationId: principal.organizationId,
      parentUserId: principal.userId,
      childId: dto.childId,
      studentIdCardCode: dto.studentIdCardCode.trim().toUpperCase(),
      driverId: driver.id,
      driverUserId: driver.userId,
      driverMobileNormalized: mobile,
      status: 'PENDING_DRIVER_ACCEPT',
      routeId: null,
      pickupStopId: null,
      dropStopId: null,
      createdAt: new Date().toISOString(),
    };
    this.rosterLinks.set(link.id, link);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'roster.parent_linked_driver_by_mobile',
      resourceType: 'driver_roster_link',
      resourceId: link.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return link;
  }

  /**
   * 2. Registered Auto Driver accepts the child onto their roster (one-time).
   */
  async driverAcceptChild(
    principal: AuthenticatedPrincipal,
    linkId: string,
    ipAddress?: string,
  ) {
    const link = this.rosterLinks.get(linkId);
    if (
      !link ||
      link.organizationId !== principal.organizationId ||
      link.driverUserId !== principal.userId
    ) {
      throw new ForbiddenException('Roster request not found for this driver.');
    }
    link.status = 'ACCEPTED';

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'roster.driver_accepted_child',
      resourceType: 'driver_roster_link',
      resourceId: link.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return link;
  }

  /**
   * 3. Auto Driver creates their daily route & stops.
   */
  async createDriverRoute(
    principal: AuthenticatedPrincipal,
    dto: CreateDriverRouteDto,
  ) {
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

    const route: DriverCustomRoute = {
      id: randomUUID(),
      organizationId: principal.organizationId,
      driverId: driver.id,
      name: dto.name.trim(),
      stops: dto.stops.map((s, idx) => ({
        id: randomUUID(),
        sequence: idx + 1,
        name: s.name.trim(),
        latitude: s.latitude,
        longitude: s.longitude,
      })),
      createdAt: new Date().toISOString(),
    };
    this.driverRoutes.set(route.id, route);
    return route;
  }

  /**
   * 4. Parent assigns their child's Pickup & Drop stop from the Driver's route.
   */
  async assignChildStops(
    principal: AuthenticatedPrincipal,
    childId: string,
    dto: AssignChildStopDto,
  ) {
    const link = Array.from(this.rosterLinks.values()).find(
      (l) =>
        l.organizationId === principal.organizationId &&
        l.parentUserId === principal.userId &&
        l.childId === childId &&
        l.status === 'ACCEPTED',
    );
    if (!link) {
      throw new ForbiddenException(
        'Child must first be accepted by the linked Auto Driver.',
      );
    }

    const route = this.driverRoutes.get(dto.routeId);
    if (!route || route.driverId !== link.driverId) {
      throw new NotFoundException('Route not found for the linked Auto Driver.');
    }

    const hasPickup = route.stops.some((s) => s.id === dto.pickupStopId);
    const hasDrop = route.stops.some((s) => s.id === dto.dropStopId);
    if (!hasPickup || !hasDrop) {
      throw new BadRequestException('Selected stops do not belong to this route.');
    }

    link.routeId = route.id;
    link.pickupStopId = dto.pickupStopId;
    link.dropStopId = dto.dropStopId;
    return link;
  }

  // --- DAILY RECURRING RIDE (ZERO BOOKING / ZERO RE-ACCEPT) ---

  /**
   * 5. Driver simply starts the ride -> all assigned parents are notified immediately.
   */
  async startRecurringRide(
    principal: AuthenticatedPrincipal,
    dto: StartRecurringRideDto,
    ipAddress?: string,
  ) {
    const route = this.driverRoutes.get(dto.routeId);
    if (!route || route.organizationId !== principal.organizationId) {
      throw new NotFoundException('Driver route not found.');
    }
    const driver = await this.prisma.driver.findFirst({
      where: {
        id: route.driverId,
        userId: principal.userId,
        isActive: true,
      },
    });
    if (!driver) {
      throw new ForbiddenException('Driver does not own this route.');
    }

    const ride: RecurringRideSession = {
      id: randomUUID(),
      organizationId: principal.organizationId,
      driverId: driver.id,
      routeId: route.id,
      direction: dto.direction,
      status: 'ACTIVE',
      startedAt: new Date().toISOString(),
      completedAt: null,
      latestLocation: null,
      events: [],
    };
    this.activeRides.set(ride.id, ride);

    // Notify all parents assigned to this route
    const assignedParents = Array.from(
      new Set(
        Array.from(this.rosterLinks.values())
          .filter((l) => l.routeId === route.id && l.status === 'ACCEPTED')
          .map((l) => l.parentUserId),
      ),
    );
    await Promise.all(
      assignedParents.map((userId) =>
        this.notifications.createSafeMilestoneNotification({
          organizationId: principal.organizationId,
          userId,
          journeyId: ride.id,
          eventType: 'JOURNEY_STARTED',
        }),
      ),
    );

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'recurring_ride.started',
      resourceType: 'recurring_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      metadata: { direction: dto.direction, notifiedParents: assignedParents.length },
      ipAddress,
    });

    return ride;
  }

  /**
   * 6. Driver shares live location + driving speed (km/h); triggers 2-min countdown when <= 120s.
   */
  async updateLocationAndSpeed(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto: RecurringLocationPingDto,
  ) {
    const ride = this.activeRides.get(rideId);
    if (!ride || ride.organizationId !== principal.organizationId) {
      throw new NotFoundException('Ride not found.');
    }
    if (ride.status !== 'ACTIVE') {
      throw new BadRequestException('Cannot submit location on a completed ride.');
    }

    const eta = dto.etaSecondsToNextStop ?? null;
    const countdownActive = eta !== null && eta <= 120;

    ride.latestLocation = {
      latitude: dto.latitude,
      longitude: dto.longitude,
      speedKmh: dto.speedKmh,
      etaSecondsToNextStop: eta,
      countdownActive,
      recordedAt: new Date(),
    };

    return {
      rideId: ride.id,
      speedKmh: dto.speedKmh,
      etaSecondsToNextStop: eta,
      countdownActive,
      freshness: classifyLocationFreshness(ride.latestLocation.recordedAt),
    };
  }

  /**
   * 7. Driver scans Child's Student ID Card for PICKUP or DROP -> sends instant parent notification.
   */
  async scanStudentIdCard(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto: ScanStudentIdCardDto,
    ipAddress?: string,
  ) {
    const ride = this.activeRides.get(rideId);
    if (!ride || ride.organizationId !== principal.organizationId) {
      throw new NotFoundException('Ride not found.');
    }
    if (ride.status !== 'ACTIVE') {
      throw new BadRequestException('Ride is not active.');
    }

    const code = dto.studentIdCardCode.trim().toUpperCase();
    const link = Array.from(this.rosterLinks.values()).find(
      (l) =>
        l.routeId === ride.routeId &&
        l.status === 'ACCEPTED' &&
        l.studentIdCardCode === code,
    );
    if (!link) {
      throw new ForbiddenException(
        'Scanned Student ID Card does not belong to any child on this route.',
      );
    }

    const evt = {
      id: randomUUID(),
      childId: link.childId,
      studentIdCardCode: code,
      eventType: dto.eventType,
      locationLabel: dto.locationLabel.trim(),
      recordedAt: new Date().toISOString(),
    };
    ride.events.push(evt);

    await this.notifications.createSafeMilestoneNotification({
      organizationId: ride.organizationId,
      userId: link.parentUserId,
      journeyId: ride.id,
      eventType: dto.eventType,
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: `recurring_ride.id_card_${dto.eventType.toLowerCase()}`,
      resourceType: 'recurring_ride',
      resourceId: ride.id,
      outcome: 'SUCCESS',
      metadata: { childId: link.childId, locationLabel: evt.locationLabel },
      ipAddress,
    });

    return evt;
  }

  async completeRecurringRide(
    principal: AuthenticatedPrincipal,
    rideId: string,
  ) {
    const ride = this.activeRides.get(rideId);
    if (!ride || ride.organizationId !== principal.organizationId) {
      throw new NotFoundException('Ride not found.');
    }
    ride.status = 'COMPLETED';
    ride.completedAt = new Date().toISOString();
    ride.latestLocation = null; // Purge live GPS immediately
    return ride;
  }

  async getParentLiveTrack(principal: AuthenticatedPrincipal, childId: string) {
    const link = Array.from(this.rosterLinks.values()).find(
      (l) =>
        l.organizationId === principal.organizationId &&
        l.parentUserId === principal.userId &&
        l.childId === childId &&
        l.status === 'ACCEPTED',
    );
    if (!link || !link.routeId) {
      throw new ForbiddenException('Child is not assigned to an active driver route.');
    }

    const ride = Array.from(this.activeRides.values()).find(
      (r) => r.routeId === link.routeId && r.status === 'ACTIVE',
    );
    if (!ride) {
      return {
        status: 'IDLE',
        location: null,
        speedKmh: null,
        countdownActive: false,
        freshness: LocationFreshness.UNAVAILABLE,
        events: [],
      };
    }

    return {
      rideId: ride.id,
      direction: ride.direction,
      status: ride.status,
      location: ride.latestLocation
        ? {
            latitude: ride.latestLocation.latitude,
            longitude: ride.latestLocation.longitude,
            recordedAt: ride.latestLocation.recordedAt.toISOString(),
          }
        : null,
      speedKmh: ride.latestLocation?.speedKmh ?? null,
      etaSecondsToNextStop: ride.latestLocation?.etaSecondsToNextStop ?? null,
      countdownActive: ride.latestLocation?.countdownActive ?? false,
      freshness: classifyLocationFreshness(ride.latestLocation?.recordedAt),
      events: ride.events.filter((e) => e.childId === childId),
    };
  }
}
