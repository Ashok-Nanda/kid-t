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
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { classifyLocationFreshness } from '../mobile-journeys';
import { NotificationsService } from '../notifications/notifications.service';
import {
  AssignChildStopDto,
  CompleteRecurringRideDto,
  CreateDriverRouteDto,
  CreateParentChildDto,
  InsertRouteStopDto,
  LinkChildToDriverByMobileDto,
  RecurringLocationPingDto,
  RequestManualConfirmationDto,
  RespondManualConfirmationDto,
  ScanStudentIdCardDto,
  StartRecurringRideDto,
  SubmitDriverKycDto,
  UpdateDriverProfileDto,
  UpdateDriverRouteDto,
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
  status: 'PENDING_DRIVER_ACCEPT' | 'ACCEPTED' | 'REVOKED';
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
  stops: Array<{
    id: string;
    sequence: number;
    name: string;
    latitude: number;
    longitude: number;
    stopType?: string;
    geofenceRadiusMeters?: number;
    scheduledTime?: string | null;
    estimatedArrivalOffsetMinutes?: number | null;
  }>;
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) { }

  private async getCoinEarningAssignmentSnapshot(organizationId: string) {
    const settings = await this.prisma.driverCoinSettings.findUnique({
      where: { organizationId },
    });
    return {
      coinEarningEligible: settings?.isEnabled ?? false,
      coinEarningSettingsVersion: settings?.version ?? 0,
      coinEarningEnabledAt: settings?.isEnabled ? new Date() : null,
    };
  }

  private normalizeMobile(raw: string): string {
    return raw.replace(/[\s-]/g, '').trim();
  }

  private mapRoute(r: any, fallbackDriverId: string): DriverCustomRoute {
    return {
      id: r.id,
      organizationId: r.organizationId,
      driverId: r.driverId ?? fallbackDriverId,
      name: r.name,
      stops: (r.stops ?? [])
        .slice()
        .sort((a: any, b: any) => a.sequence - b.sequence)
        .map((s: any) => ({
          id: s.id,
          sequence: s.sequence,
          name: s.name,
          latitude: s.latitude,
          longitude: s.longitude,
          stopType: s.stopType ?? 'PICKUP_DROP',
          geofenceRadiusMeters: s.geofenceRadiusMeters ?? 50,
          scheduledTime: s.scheduledTime ?? null,
          estimatedArrivalOffsetMinutes:
            s.estimatedArrivalOffsetMinutes ?? null,
        })),
      createdAt:
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : String(r.createdAt),
    };
  }

  private mapRosterLink(l: any): DriverRosterLink {
    return {
      id: l.id,
      organizationId: l.organizationId,
      parentUserId: l.parentUserId,
      childId: l.childId,
      studentIdCardCode: l.studentIdCardCode,
      driverId: l.driverId,
      driverUserId: l.driver?.userId ?? '',
      driverMobileNormalized: l.driverMobileNormalized,
      status: l.status,
      routeId: l.routeId ?? null,
      pickupStopId: l.pickupStopId ?? null,
      dropStopId: l.dropStopId ?? null,
      createdAt:
        l.createdAt instanceof Date
          ? l.createdAt.toISOString()
          : String(l.createdAt),
    };
  }

  private mapRide(r: any): RecurringRideSession {
    return {
      id: r.id,
      organizationId: r.organizationId,
      driverId: r.driverId,
      routeId: r.routeId,
      direction: r.direction,
      status: r.status,
      startedAt:
        r.startedAt instanceof Date
          ? r.startedAt.toISOString()
          : String(r.startedAt),
      completedAt:
        r.completedAt instanceof Date
          ? r.completedAt.toISOString()
          : r.completedAt
            ? String(r.completedAt)
            : null,
      latestLocation:
        r.latestLatitude !== null &&
          r.latestLatitude !== undefined &&
          r.latestLongitude !== null &&
          r.latestLongitude !== undefined &&
          r.latestLocationAt
          ? {
            latitude: r.latestLatitude,
            longitude: r.latestLongitude,
            speedKmh: r.latestSpeedKmh ?? 0,
            etaSecondsToNextStop: r.etaSecondsToNextStop ?? null,
            countdownActive: Boolean(r.countdownActive),
            recordedAt:
              r.latestLocationAt instanceof Date
                ? r.latestLocationAt
                : new Date(r.latestLocationAt),
          }
          : null,
      events: (r.events ?? []).map((e: any) => ({
        id: e.id,
        childId: e.childId,
        studentIdCardCode: e.studentIdCardCode,
        eventType: e.eventType,
        locationLabel: e.locationLabel,
        recordedAt:
          e.recordedAt instanceof Date
            ? e.recordedAt.toISOString()
            : String(e.recordedAt),
      })),
    };
  }

  private async findApprovedDriverByMobile(
    organizationId: string,
    rawMobile: string,
  ) {
    const mobile = this.normalizeMobile(rawMobile);
    const digitsOnly = mobile.replace(/\D/g, '');
    const last10 = digitsOnly.slice(-10);

    // Fast indexed catalogue lookup via drivers.phoneBlindIndex
    const blindCandidates = new Set<string>([
      this.crypto.computeBlindIndex(mobile),
      ...(last10.length === 10
        ? [
          this.crypto.computeBlindIndex(`+91${last10}`),
          this.crypto.computeBlindIndex(last10),
        ]
        : []),
    ]);

    const drivers = await this.prisma.driver.findMany({
      where: {
        organizationId,
        isActive: true,
      },
      include: { user: true },
    });

    for (const d of drivers) {
      if (d.phoneBlindIndex && blindCandidates.has(d.phoneBlindIndex)) {
        return { driver: d, normalized: mobile };
      }
      const enc = d.phoneEncrypted ?? d.user?.phoneEncrypted;
      if (!enc) continue;
      const decrypted = this.decryptFieldSafe(enc);
      if (!decrypted) continue;
      const stored = this.normalizeMobile(decrypted);
      const storedDigits = stored.replace(/\D/g, '');
      if (
        stored === mobile ||
        (last10.length === 10 && storedDigits.endsWith(last10))
      ) {
        return { driver: d, normalized: mobile };
      }
    }
    return null;
  }

  // --- ONE-TIME SETUP (100% PostgreSQL via Prisma) ---

  /**
   * 0. Parent creates a new child profile + Student ID card in PostgreSQL.
   */
  async createParentChild(
    principal: AuthenticatedPrincipal,
    dto: CreateParentChildDto,
  ) {
    const cleanCode = dto.studentIdCardCode?.trim().toUpperCase();
    const displayCode =
      cleanCode && cleanCode.length >= 3
        ? cleanCode
        : `KID-${Date.now().toString().slice(-4)}`;

    const child = await this.prisma.child.create({
      data: {
        organizationId: principal.organizationId,
        displayCode,
        fullNameEncrypted: this.crypto.encryptField(dto.fullName.trim()),
        gradeOrGroup: dto.careNotes?.trim() || null,
        studentCardStatus: 'ISSUED',
        guardianLinks: {
          create: {
            organizationId: principal.organizationId,
            guardianUserId: principal.userId,
            relationship: dto.relationship?.trim() || 'Parent',
            status: 'VERIFIED',
            verifiedAt: new Date(),
          },
        },
        studentIdCards: {
          create: {
            organizationId: principal.organizationId,
            tokenHash: this.crypto.computeBlindIndex(displayCode),
            status: 'ACTIVE',
          },
        },
      },
    });

    return {
      id: child.id,
      displayCode: child.displayCode,
      fullName: dto.fullName.trim(),
      gradeOrGroup: child.gradeOrGroup,
      relationship: dto.relationship?.trim() || 'Parent',
    };
  }

  async updateParentChild(
    principal: AuthenticatedPrincipal,
    childId: string,
    dto: CreateParentChildDto,
  ) {
    const link = await this.prisma.guardianChild.findFirst({
      where: {
        organizationId: principal.organizationId,
        guardianUserId: principal.userId,
        childId,
        revokedAt: null,
      },
      include: { child: true },
    });
    if (!link?.child) {
      throw new NotFoundException('Child profile not found for this parent.');
    }

    const cleanCode = dto.studentIdCardCode?.trim().toUpperCase();
    const nextDisplayCode =
      cleanCode && cleanCode.length >= 3 ? cleanCode : link.child.displayCode;
    const nextFullName = dto.fullName.trim();
    const nextCareNotes =
      dto.careNotes !== undefined
        ? dto.careNotes.trim() || null
        : link.child.gradeOrGroup;
    const nextRelationship = dto.relationship?.trim() || link.relationship;

    const updated = await this.prisma.child.update({
      where: { id: childId },
      data: {
        displayCode: nextDisplayCode,
        fullNameEncrypted: this.crypto.encryptField(nextFullName),
        gradeOrGroup: nextCareNotes,
      },
    });

    if (nextRelationship !== link.relationship) {
      await this.prisma.guardianChild.update({
        where: { id: link.id },
        data: { relationship: nextRelationship },
      });
    }

    return {
      id: updated.id,
      displayCode: updated.displayCode,
      fullName: nextFullName,
      gradeOrGroup: updated.gradeOrGroup,
      relationship: nextRelationship,
    };
  }

  /**
   * Parent views all linked drivers, acceptance statuses, and driver's routes/stops.
   */
  async listParentRoster(principal: AuthenticatedPrincipal) {
    const links = await this.prisma.driverRosterLink.findMany({
      where: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        revokedAt: null,
      },
      include: {
        child: true,
        driver: {
          include: {
            routes: {
              where: { isActive: true },
              include: { stops: { orderBy: { sequence: 'asc' } } },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return links.map((l: any) => {
      const childName = this.decryptChildDisplayName(l.child);
      const driverMobile =
        this.decryptFieldSafe(l.driver?.phoneEncrypted) ||
        this.decryptFieldSafe(l.driver?.user?.phoneEncrypted) ||
        l.driverMobileNormalized;
      return {
        ...this.mapRosterLink(l),
        childName,
        childCode: l.child?.displayCode ?? l.studentIdCardCode,
        driverName: l.driver?.displayName ?? 'Auto Driver',
        driverMobile,
        driverRoutes:
          l.status === 'ACCEPTED' || l.status === 'PENDING_DRIVER_ACCEPT'
            ? (l.driver?.routes ?? []).map((r: any) =>
              this.mapRoute(r, l.driverId),
            )
            : [],
      };
    });
  }

  async lookupDriverByMobile(
    principal: AuthenticatedPrincipal,
    rawMobile: string,
  ) {
    const cleaned = (rawMobile ?? '').replace(/\D/g, '');
    if (cleaned.length < 10) {
      return {
        found: false,
        message: 'Enter a valid 10-digit Indian mobile number.',
      };
    }
    const match = await this.findApprovedDriverByMobile(
      principal.organizationId,
      `+91${cleaned.slice(-10)}`,
    );
    if (!match) {
      return {
        found: false,
        message: 'Driver not registered. Please check the mobile number.',
      };
    }

    const routes = await this.prisma.route.findMany({
      where: {
        organizationId: principal.organizationId,
        driverId: match.driver.id,
        isActive: true,
      },
      include: { stops: { orderBy: { sequence: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    const driverMobile =
      this.decryptFieldSafe(match.driver.phoneEncrypted) ||
      this.decryptFieldSafe(match.driver.user?.phoneEncrypted) ||
      match.normalized;

    return {
      found: true,
      driver: {
        id: match.driver.id,
        displayName:
          match.driver.displayName ??
          match.driver.user?.displayName ??
          'Auto Driver',
        mobile: driverMobile,
        verificationStatus: match.driver.verificationStatus,
        routes: routes.map((r: any) => this.mapRoute(r, match.driver.id)),
      },
    };
  }

  async updateParentProfile(
    principal: AuthenticatedPrincipal,
    dto: { displayName?: string; phone?: string; email?: string },
  ) {
    const cleanName = dto.displayName?.trim();
    const cleanEmail = dto.email?.trim().toLowerCase() ?? '';
    const rawDigits = dto.phone?.replace(/\D/g, '') ?? '';
    const updateUserData: Record<string, any> = {};
    if (cleanName && cleanName.length > 0) {
      updateUserData.displayName = cleanName;
    }
    if (cleanEmail.length > 0 && cleanEmail.includes('@')) {
      const emailBlind = this.crypto.computeBlindIndex(cleanEmail);
      const emailConflict = await this.prisma.user.findUnique({
        where: { emailBlindIndex: emailBlind },
      });
      if (!emailConflict || emailConflict.id === principal.userId) {
        updateUserData.emailEncrypted = this.crypto.encryptField(cleanEmail);
        updateUserData.emailBlindIndex = emailBlind;
      }
    }
    if (rawDigits.length >= 10) {
      const normalized = `+91${rawDigits.slice(-10)}`;
      const blind = this.crypto.computeBlindIndex(normalized);
      const conflict = await this.prisma.user.findUnique({
        where: { phoneBlindIndex: blind },
      });
      if (!conflict || conflict.id === principal.userId) {
        updateUserData.phoneEncrypted = this.crypto.encryptField(normalized);
        updateUserData.phoneBlindIndex = blind;
      }
    }
    if (Object.keys(updateUserData).length > 0) {
      await this.prisma.user.update({
        where: { id: principal.userId },
        data: updateUserData,
      });
    }
    if (cleanName && cleanName.length > 0) {
      await this.prisma.parentProfile.upsert({
        where: { userId: principal.userId },
        update: { fullNameEncrypted: this.crypto.encryptField(cleanName) },
        create: {
          organizationId: principal.organizationId,
          userId: principal.userId,
          fullNameEncrypted: this.crypto.encryptField(cleanName),
          preferredLanguage: 'en',
        },
      });
    }
    return this.getParentProfile(principal);
  }

  /**
   * Driver views all pending & accepted child requests from parents.
   */
  async listDriverRosterRequests(principal: AuthenticatedPrincipal) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        isActive: true,
      },
    });
    if (!driver) return [];

    const links = await this.prisma.driverRosterLink.findMany({
      where: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        revokedAt: null,
      },
      include: {
        child: true,
        parent: true,
        pickupStop: true,
        dropStop: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return links.map((l: any) => {
      const childName = this.decryptChildDisplayName(l.child);
      const parentPhone = this.decryptFieldSafe(l.parent?.phoneEncrypted);
      return {
        ...this.mapRosterLink(l),
        childName,
        childCode: l.child?.displayCode ?? l.studentIdCardCode,
        parentName: l.parent?.displayName ?? 'Parent',
        parentPhone,
        pickupStopName: l.pickupStop?.name ?? null,
        dropStopName: l.dropStop?.name ?? null,
      };
    });
  }

  /**
   * 1. Parent attaches child to a registered Auto Driver using Driver's Mobile Number.
   */
  async linkChildToDriverByMobile(
    principal: AuthenticatedPrincipal,
    dto: LinkChildToDriverByMobileDto,
    ipAddress?: string,
  ): Promise<DriverRosterLink> {
    const match = await this.findApprovedDriverByMobile(
      principal.organizationId,
      dto.driverMobileNumber,
    );
    if (!match) {
      throw new NotFoundException(
        'No registered Auto Driver found on Kid T with that mobile number.',
      );
    }

    if (match.driver.verificationStatus !== DriverVerificationStatus.APPROVED) {
      throw new ForbiddenException(
        'Auto Driver is not yet verified on Kid T.',
      );
    }

    const row = await this.prisma.driverRosterLink.upsert({
      where: {
        organizationId_childId_driverId: {
          organizationId: principal.organizationId,
          childId: dto.childId,
          driverId: match.driver.id,
        },
      },
      update: {
        studentIdCardCode: dto.studentIdCardCode.trim().toUpperCase(),
        driverMobileNormalized: match.normalized,
        status: 'PENDING_DRIVER_ACCEPT',
        revokedAt: null,
      },
      create: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId: dto.childId,
        studentIdCardCode: dto.studentIdCardCode.trim().toUpperCase(),
        driverId: match.driver.id,
        driverMobileNormalized: match.normalized,
        status: 'PENDING_DRIVER_ACCEPT',
      },
      include: { driver: true },
    });

    // Keep catalogue tables parent_driver_links & driver_child_assignments in sync
    const parentDriverLink = await this.prisma.parentDriverLink.upsert({
      where: {
        parentUserId_driverId: {
          parentUserId: principal.userId,
          driverId: match.driver.id,
        },
      },
      update: { status: 'PENDING', revokedAt: null },
      create: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        driverId: match.driver.id,
        status: 'PENDING',
      },
    });
    await this.prisma.driverChildAssignment.upsert({
      where: {
        driverId_childId: {
          driverId: match.driver.id,
          childId: dto.childId,
        },
      },
      update: {
        parentDriverLinkId: parentDriverLink.id,
        status: 'PENDING',
        endedAt: null,
      },
      create: {
        organizationId: principal.organizationId,
        driverId: match.driver.id,
        childId: dto.childId,
        parentUserId: principal.userId,
        parentDriverLinkId: parentDriverLink.id,
        status: 'PENDING',
      },
    });

    const link = this.mapRosterLink(row);

    // Notify Auto Driver of new parent link request (DB + FCM HIGH push)
    if (match.driver.userId) {
      await this.notifications.notifyUser({
        organizationId: principal.organizationId,
        userId: match.driver.userId,
        eventType: 'ROSTER_REQUEST',
        title: 'New child request',
        body: 'A parent requested to attach their child to your auto. Open Home → New Child Requests to accept.',
        priority: 'HIGH',
        deepLink: 'roster',
      });
    }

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
  ): Promise<DriverRosterLink> {
    const existing = await this.prisma.driverRosterLink.findFirst({
      where: {
        id: linkId,
        organizationId: principal.organizationId,
      },
      include: { driver: true },
    });
    if (!existing || existing.driver?.userId !== principal.userId) {
      throw new ForbiddenException('Roster request not found for this driver.');
    }

    const updated = await this.prisma.driverRosterLink.update({
      where: { id: linkId },
      data: {
        status: 'ACCEPTED',
        acceptedAt: new Date(),
      },
      include: { driver: true },
    });

    const now = new Date();
    const assignmentKey = {
      driverId_childId: {
        driverId: existing.driverId,
        childId: existing.childId,
      },
    };
    const priorAssignment = await this.prisma.driverChildAssignment.findUnique({
      where: assignmentKey,
    });
    const shouldCreateCoinSnapshot =
      !(priorAssignment?.status === 'ACCEPTED' && !priorAssignment.endedAt);
    const coinSnapshot = shouldCreateCoinSnapshot
      ? await this.getCoinEarningAssignmentSnapshot(principal.organizationId)
      : null;

    await this.prisma.parentDriverLink.upsert({
      where: {
        parentUserId_driverId: {
          parentUserId: existing.parentUserId,
          driverId: existing.driverId,
        },
      },
      update: { status: 'ACCEPTED', respondedAt: now },
      create: {
        organizationId: principal.organizationId,
        parentUserId: existing.parentUserId,
        driverId: existing.driverId,
        status: 'ACCEPTED',
        respondedAt: now,
      },
    });
    const assignment = await this.prisma.$transaction(async (tx) => {
      const row = await tx.driverChildAssignment.upsert({
        where: assignmentKey,
        update: {
          status: 'ACCEPTED',
          acceptedAt: now,
          endedAt: null,
          ...(coinSnapshot ?? {}),
        },
        create: {
          organizationId: principal.organizationId,
          driverId: existing.driverId,
          childId: existing.childId,
          parentUserId: existing.parentUserId,
          status: 'ACCEPTED',
          acceptedAt: now,
          ...(coinSnapshot ?? {
            coinEarningEligible: false,
            coinEarningSettingsVersion: 0,
            coinEarningEnabledAt: null,
          }),
        },
      });
      if (coinSnapshot) {
        await tx.driverCoinAssignmentSnapshot.create({
          data: {
            organizationId: principal.organizationId,
            driverChildAssignmentId: row.id,
            coinEarningEligible: coinSnapshot.coinEarningEligible,
            settingsVersion: coinSnapshot.coinEarningSettingsVersion,
            coinEarningEnabledAt: coinSnapshot.coinEarningEnabledAt,
            acceptedAt: now,
          },
        });
      }
      return row;
    });

    // Notify Parent that Driver accepted their child link request (DB + FCM HIGH push)
    await this.notifications.notifyUser({
      organizationId: principal.organizationId,
      userId: existing.parentUserId,
      eventType: 'ROSTER_ACCEPTED',
      title: 'Driver accepted your request',
      body: `Auto Driver ${existing.driver?.displayName ?? ''} accepted your request. You can now assign pickup & drop stops.`,
      priority: 'HIGH',
      deepLink: 'assign_stops',
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'roster.driver_accepted_child',
      resourceType: 'driver_roster_link',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return this.mapRosterLink(updated);
  }

  /**
   * Lists all active routes & ordered stops persisted in PostgreSQL.
   */
  async listDriverRoutes(
    principal: AuthenticatedPrincipal,
  ): Promise<DriverCustomRoute[]> {
    const dbRoutes = await this.prisma.route.findMany({
      where: {
        organizationId: principal.organizationId,
        isActive: true,
      },
      include: {
        stops: { orderBy: { sequence: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    const driverId = driver?.id ?? principal.userId;

    return dbRoutes
      .filter((r: any) => !r.driverId || r.driverId === driverId)
      .map((r: any) => this.mapRoute(r, driverId));
  }

  /**
   * 3. Auto Driver creates their daily route & stops — persisted directly in PostgreSQL via Prisma.
   */
  async createDriverRoute(
    principal: AuthenticatedPrincipal,
    dto: CreateDriverRouteDto,
  ): Promise<DriverCustomRoute> {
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

    const code = `RT-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
    const dbRoute = await this.prisma.route.create({
      data: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        code,
        name: dto.name.trim(),
        stops: {
          create: dto.stops.map((s, idx) => ({
            organizationId: principal.organizationId,
            sequence: idx + 1,
            name: s.name.trim(),
            latitude: s.latitude,
            longitude: s.longitude,
            stopType: s.stopType ?? 'PICKUP_DROP',
            geofenceRadiusMeters: s.geofenceRadiusMeters ?? 50,
            scheduledTime: s.scheduledTime ?? null,
            estimatedArrivalOffsetMinutes:
              s.estimatedArrivalOffsetMinutes ?? null,
          })),
        },
      },
      include: {
        stops: { orderBy: { sequence: 'asc' } },
      },
    });

    return this.mapRoute(dbRoute, driver.id);
  }

  /**
   * 3b. Updates an existing route (including stops inserted between 2 stops) in PostgreSQL.
   */
  async updateDriverRoute(
    principal: AuthenticatedPrincipal,
    routeId: string,
    dto: UpdateDriverRouteDto,
  ): Promise<DriverCustomRoute> {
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

    const existing = await this.prisma.route.findFirst({
      where: {
        id: routeId,
        organizationId: principal.organizationId,
      },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
    if (!existing) {
      throw new NotFoundException('Route not found.');
    }
    if (existing.driverId && existing.driverId !== driver.id) {
      throw new ForbiddenException('Driver does not own this route.');
    }

    const dbRoute = await this.prisma.route.update({
      where: { id: routeId },
      data: {
        name: dto.name ? dto.name.trim() : existing.name,
        stops: {
          deleteMany: {},
          create: dto.stops.map((s, idx) => ({
            organizationId: principal.organizationId,
            sequence: idx + 1,
            name: s.name.trim(),
            latitude: s.latitude,
            longitude: s.longitude,
            stopType: s.stopType ?? 'PICKUP_DROP',
            geofenceRadiusMeters: s.geofenceRadiusMeters ?? 50,
            scheduledTime: s.scheduledTime ?? null,
            estimatedArrivalOffsetMinutes:
              s.estimatedArrivalOffsetMinutes ?? null,
          })),
        },
      },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });

    return this.mapRoute(dbRoute, driver.id);
  }

  /**
   * 3c. Inserts a new stop between 2 existing stops and re-sequences all stops in PostgreSQL.
   */
  async insertStopBetween(
    principal: AuthenticatedPrincipal,
    routeId: string,
    dto: InsertRouteStopDto,
  ): Promise<DriverCustomRoute> {
    const existing = await this.prisma.route.findFirst({
      where: {
        id: routeId,
        organizationId: principal.organizationId,
      },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
    if (!existing) {
      throw new NotFoundException('Route not found.');
    }

    const ordered = (existing.stops ?? [])
      .slice()
      .sort((a: any, b: any) => a.sequence - b.sequence)
      .map((s: any) => ({
        name: s.name,
        latitude: s.latitude,
        longitude: s.longitude,
      }));

    const insertIdx = Math.max(
      0,
      Math.min(ordered.length, Math.floor(dto.insertAtSequence) - 1),
    );
    ordered.splice(insertIdx, 0, {
      name: dto.name.trim(),
      latitude: dto.latitude,
      longitude: dto.longitude,
    });

    return this.updateDriverRoute(principal, routeId, {
      name: existing.name,
      stops: ordered,
    });
  }

  /**
   * 4. Parent assigns their child's Pickup & Drop stop from the Driver's route in PostgreSQL.
   */
  async assignChildStops(
    principal: AuthenticatedPrincipal,
    childId: string,
    dto: AssignChildStopDto,
  ): Promise<DriverRosterLink> {
    const link = await this.prisma.driverRosterLink.findFirst({
      where: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId,
        revokedAt: null,
      },
      include: { driver: true },
    });
    if (
      !link ||
      (link.status !== 'ACCEPTED' && link.status !== 'PENDING_DRIVER_ACCEPT')
    ) {
      throw new ForbiddenException(
        'Child must first be linked to an Auto Driver.',
      );
    }

    const route = await this.prisma.route.findFirst({
      where: {
        id: dto.routeId,
        organizationId: principal.organizationId,
        isActive: true,
      },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
    if (!route || (route.driverId && route.driverId !== link.driverId)) {
      throw new NotFoundException('Route not found for the linked Auto Driver.');
    }

    const hasPickup = (route.stops ?? []).some((s: any) => s.id === dto.pickupStopId);
    const hasDrop = (route.stops ?? []).some((s: any) => s.id === dto.dropStopId);
    if (!hasPickup || !hasDrop) {
      throw new BadRequestException('Selected stops do not belong to this route.');
    }

    const updated = await this.prisma.driverRosterLink.update({
      where: { id: link.id },
      data: {
        routeId: route.id,
        pickupStopId: dto.pickupStopId,
        dropStopId: dto.dropStopId,
      },
      include: { driver: true },
    });

    const assignmentKey = {
      driverId_childId: {
        driverId: link.driverId,
        childId,
      },
    };
    const priorAssignment = await this.prisma.driverChildAssignment.findUnique({
      where: assignmentKey,
    });
    const shouldCreateCoinSnapshot =
      !(priorAssignment?.status === 'ACCEPTED' && !priorAssignment.endedAt);
    const coinSnapshot = shouldCreateCoinSnapshot
      ? await this.getCoinEarningAssignmentSnapshot(principal.organizationId)
      : null;
    const acceptedAt = new Date();
    const assignment = await this.prisma.$transaction(async (tx) => {
      const row = await tx.driverChildAssignment.upsert({
        where: assignmentKey,
        update: {
          status: 'ACCEPTED',
          endedAt: null,
          ...(coinSnapshot ?? {}),
        },
        create: {
          organizationId: principal.organizationId,
          driverId: link.driverId,
          childId,
          parentUserId: principal.userId,
          status: 'ACCEPTED',
          acceptedAt,
          ...(coinSnapshot ?? {
            coinEarningEligible: false,
            coinEarningSettingsVersion: 0,
            coinEarningEnabledAt: null,
          }),
        },
      });
      if (coinSnapshot) {
        await tx.driverCoinAssignmentSnapshot.create({
          data: {
            organizationId: principal.organizationId,
            driverChildAssignmentId: row.id,
            coinEarningEligible: coinSnapshot.coinEarningEligible,
            settingsVersion: coinSnapshot.coinEarningSettingsVersion,
            coinEarningEnabledAt: coinSnapshot.coinEarningEnabledAt,
            acceptedAt,
          },
        });
      }
      return row;
    });
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    await this.prisma.childRouteAssignment.upsert({
      where: {
        driverChildAssignmentId_direction_validFrom: {
          driverChildAssignmentId: assignment.id,
          direction: 'MORNING',
          validFrom: today,
        },
      },
      update: {
        routeId: route.id,
        pickupStopId: dto.pickupStopId,
        dropStopId: dto.dropStopId,
        status: 'ACTIVE',
      },
      create: {
        organizationId: principal.organizationId,
        driverChildAssignmentId: assignment.id,
        routeId: route.id,
        pickupStopId: dto.pickupStopId,
        dropStopId: dto.dropStopId,
        direction: 'MORNING',
        validFrom: today,
        status: 'ACTIVE',
      },
    });

    if (link.driver?.userId) {
      await this.notifications.notifyUser({
        organizationId: principal.organizationId,
        userId: link.driver.userId,
        eventType: 'STOP_ASSIGNED',
        title: 'Pickup & drop stops updated',
        body: `A parent assigned pickup & drop stops on route ${route.name}. Open Kid T Driver to review your stop list.`,
        priority: 'NORMAL',
        deepLink: 'home',
      });
    }

    return this.mapRosterLink(updated);
  }

  // --- DAILY RECURRING RIDE (ZERO BOOKING / ZERO RE-ACCEPT) ---

  /**
   * 5. Driver simply starts the ride -> persisted in PostgreSQL & parents notified immediately.
   */
  async startRecurringRide(
    principal: AuthenticatedPrincipal,
    dto: StartRecurringRideDto,
    ipAddress?: string,
  ): Promise<RecurringRideSession> {
    const route = await this.prisma.route.findFirst({
      where: {
        id: dto.routeId,
        organizationId: principal.organizationId,
        isActive: true,
      },
    });
    if (!route) {
      throw new NotFoundException('Driver route not found.');
    }

    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        isActive: true,
      },
    });
    if (!driver || (route.driverId && route.driverId !== driver.id)) {
      throw new ForbiddenException('Driver does not own this route.');
    }

    const rideRow = await this.prisma.recurringRide.create({
      data: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        routeId: route.id,
        direction: dto.direction,
        status: 'ACTIVE',
      },
      include: { events: true },
    });

    const assignedLinks = await this.prisma.driverRosterLink.findMany({
      where: {
        organizationId: principal.organizationId,
        routeId: route.id,
        status: 'ACCEPTED',
      },
    });
    const assignedParents = Array.from(
      new Set<string>(assignedLinks.map((l: any) => String(l.parentUserId))),
    );

    await Promise.all(
      assignedParents.map((userId) =>
        this.notifications.createSafeMilestoneNotification({
          organizationId: principal.organizationId,
          userId,
          journeyId: rideRow.id,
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
      resourceId: rideRow.id,
      outcome: 'SUCCESS',
      metadata: { direction: dto.direction, notifiedParents: assignedParents.length },
      ipAddress,
    });

    return this.mapRide(rideRow);
  }

  /**
   * 6. Driver shares live location + driving speed (km/h); triggers 2-min countdown when <= 120s.
   */
  async updateLocationAndSpeed(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto: RecurringLocationPingDto,
  ) {
    const ride = await this.getAuthorizedDriverRide(principal, rideId, true);

    const eta = dto.etaSecondsToNextStop ?? null;
    const countdownActive = eta !== null && eta <= 120;
    const recordedAt = new Date();

    await this.prisma.recurringRide.update({
      where: { id: ride.id },
      data: {
        latestLatitude: dto.latitude,
        latestLongitude: dto.longitude,
        latestSpeedKmh: dto.speedKmh,
        etaSecondsToNextStop: eta,
        countdownActive,
        latestLocationAt: recordedAt,
      },
    });

    if (!ride.countdownActive && countdownActive) {
      const assignedLinks = await this.prisma.driverRosterLink.findMany({
        where: {
          organizationId: ride.organizationId,
          routeId: ride.routeId,
          status: 'ACCEPTED',
        },
      });
      const parentIds = Array.from(
        new Set<string>(assignedLinks.map((l: any) => String(l.parentUserId))),
      );
      await Promise.all(
        parentIds.map((userId) =>
          this.notifications.createSafeMilestoneNotification({
            organizationId: ride.organizationId,
            userId,
            journeyId: ride.id,
            eventType: 'ARRIVING_SOON',
          }),
        ),
      );
    }

    return {
      rideId: ride.id,
      speedKmh: dto.speedKmh,
      etaSecondsToNextStop: eta,
      countdownActive,
      freshness: classifyLocationFreshness(recordedAt),
    };
  }

  /**
   * 7. Driver scans Child's Student ID Card for PICKUP or DROP -> persists event & notifies parent.
   */
  async scanStudentIdCard(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto: ScanStudentIdCardDto,
    ipAddress?: string,
  ) {
    const ride = await this.getAuthorizedDriverRide(principal, rideId, true);

    const code = dto.studentIdCardCode.trim().toUpperCase();
    const link = await this.prisma.driverRosterLink.findFirst({
      where: {
        organizationId: principal.organizationId,
        driverId: ride.driverId,
        status: 'ACCEPTED',
        studentIdCardCode: code,
      },
    });
    if (!link) {
      throw new ForbiddenException(
        'Scanned Student ID Card does not belong to any accepted child for this driver.',
      );
    }

    const onboardType = dto.onboardType ?? 'ID_SCAN';
    const recordedLatitude = dto.recordedLatitude ?? ride.latestLatitude ?? null;
    const recordedLongitude = dto.recordedLongitude ?? ride.latestLongitude ?? null;
    const evtRow = await this.prisma.recurringRideEvent.create({
      data: {
        organizationId: ride.organizationId,
        rideId: ride.id,
        childId: link.childId,
        studentIdCardCode: code,
        eventType: dto.eventType,
        onboardType,
        locationLabel: dto.locationLabel.trim(),
        recordedLatitude,
        recordedLongitude,
      },
    });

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
      metadata: { childId: link.childId, locationLabel: evtRow.locationLabel },
      ipAddress,
    });

    return {
      id: evtRow.id,
      childId: evtRow.childId,
      studentIdCardCode: evtRow.studentIdCardCode,
      eventType: evtRow.eventType,
      onboardType: evtRow.onboardType,
      locationLabel: evtRow.locationLabel,
      recordedAt:
        evtRow.recordedAt instanceof Date
          ? evtRow.recordedAt.toISOString()
          : String(evtRow.recordedAt),
    };
  }

  /**
   * 7-Day Child Timeline: pickup time, drop time, action details, location & onboard type (Scan or List Check).
   */
  async getChildTimeline(
    principal: AuthenticatedPrincipal,
    childId: string,
    days = 7,
  ) {
    const guardianLink = await this.prisma.guardianChild.findFirst({
      where: {
        organizationId: principal.organizationId,
        guardianUserId: principal.userId,
        childId,
        status: 'VERIFIED',
      },
      include: { child: true },
    });
    if (!guardianLink) {
      throw new ForbiddenException(
        'Guardian does not have verified access to this child.',
      );
    }

    const safeDays = Math.min(Math.max(days, 1), 30);
    const since = new Date(Date.now() - safeDays * 86400 * 1000);

    const events = await this.prisma.recurringRideEvent.findMany({
      where: {
        organizationId: principal.organizationId,
        childId,
        recordedAt: { gte: since },
      },
      include: {
        ride: {
          include: {
            route: true,
            driver: true,
          },
        },
      },
      orderBy: { recordedAt: 'desc' },
      take: 200,
    });

    const pickupDropRows = await this.prisma.pickupDropEvent.findMany({
      where: {
        organizationId: principal.organizationId,
        childId,
        recordedAt: { gte: since },
      },
      orderBy: { recordedAt: 'desc' },
      take: 100,
    });

    const combined = [
      ...events.map((e: any) => ({
        id: e.id,
        recordedAt:
          e.recordedAt instanceof Date
            ? e.recordedAt.toISOString()
            : String(e.recordedAt),
        eventType: e.eventType,
        onboardType: e.onboardType ?? 'ID_SCAN',
        direction: e.ride?.direction ?? 'TO_DESTINATION',
        actionDetail:
          e.eventType === 'PICKUP'
            ? e.ride?.direction === 'TO_HOME'
              ? 'Return Pickup'
              : 'Morning Pickup'
            : e.ride?.direction === 'TO_HOME'
              ? 'Home Drop-off'
              : 'Destination Drop-off',
        locationLabel: e.locationLabel,
        routeName: e.ride?.route?.name ?? 'Daily Auto Route',
        driverName: e.ride?.driver?.displayName ?? 'Auto Driver',
        studentIdCardCode: e.studentIdCardCode,
      })),
      ...pickupDropRows.map((p: any) => ({
        id: p.id,
        recordedAt:
          p.recordedAt instanceof Date
            ? p.recordedAt.toISOString()
            : String(p.recordedAt),
        eventType: p.eventType,
        onboardType:
          p.notes && p.notes.includes('LIST_CHECK') ? 'LIST_CHECK' : 'ID_SCAN',
        direction: 'TO_DESTINATION',
        actionDetail:
          p.eventType === 'PICKUP' ? 'Verified Pickup' : 'Verified Drop-off',
        locationLabel: 'Authorized Stop',
        routeName: 'Assigned Auto Route',
        driverName: 'Auto Driver',
        studentIdCardCode: guardianLink.child?.displayCode ?? 'KID',
      })),
    ];

    combined.sort(
      (a, b) =>
        new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
    );

    return combined;
  }

  async completeRecurringRide(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto?: CompleteRecurringRideDto,
  ): Promise<RecurringRideSession> {
    const existing = await this.getAuthorizedDriverRide(principal, rideId, false);

    const completedAt = new Date();
    const updated = await this.prisma.recurringRide.update({
      where: { id: rideId },
      data: {
        status: 'COMPLETED',
        completedAt,
        latestLatitude: null,
        latestLongitude: null,
        latestSpeedKmh: null,
        etaSecondsToNextStop: null,
        countdownActive: false,
        latestLocationAt: null,
      },
      include: { events: true },
    });

    const [route, rosterLinks, childRows] = await Promise.all([
      this.prisma.route.findFirst({
        where: { id: existing.routeId, organizationId: principal.organizationId },
        include: { stops: { orderBy: { sequence: 'asc' } } },
      }),
      this.prisma.driverRosterLink.findMany({
        where: {
          organizationId: principal.organizationId,
          driverId: existing.driverId,
          status: 'ACCEPTED',
        },
        include: {
          child: true,
          pickupStop: true,
          dropStop: true,
        },
      }),
      this.prisma.child.findMany({
        where: {
          organizationId: principal.organizationId,
          id: { in: (updated.events ?? []).map((e: any) => e.childId) },
        },
      }),
    ]);

    const orderedStops = (route?.stops ?? [])
      .slice()
      .sort((a: any, b: any) => a.sequence - b.sequence);
    const firstRouteStop = orderedStops[0]?.name ?? 'Start Stop';
    const lastRouteStop =
      orderedStops.length > 0
        ? orderedStops[orderedStops.length - 1].name
        : 'Drop Point';

    const childById = new Map<string, any>();
    const linkByChildId = new Map<string, any>();
    for (const c of childRows) {
      childById.set(c.id, c);
    }
    for (const l of rosterLinks) {
      if (l.child) childById.set(l.childId, l.child);
      linkByChildId.set(l.childId, l);
    }

    const dbStudentSummaries: Array<Record<string, any>> = [];
    const expectedEventType =
      existing.direction === 'TO_HOME' ? 'DROP' : 'PICKUP';

    const eventsByChild = new Map<string, any[]>();
    for (const evt of updated.events ?? []) {
      const arr = eventsByChild.get(evt.childId) ?? [];
      arr.push(evt);
      eventsByChild.set(evt.childId, arr);
    }

    const seenChildIds = new Set<string>();
    const fmtIso = (v: any): string | null =>
      v instanceof Date ? v.toISOString() : v ? String(v) : null;

    for (const [childId, evts] of eventsByChild.entries()) {
      seenChildIds.add(childId);
      const child = childById.get(childId);
      const link = linkByChildId.get(childId);
      const pickupEvt = evts.find((e) => e.eventType === 'PICKUP');
      const dropEvt = evts.find((e) => e.eventType === 'DROP');
      const primaryEvt = evts[evts.length - 1];

      const pickupLocation =
        pickupEvt?.locationLabel ??
        link?.pickupStop?.name ??
        (existing.direction === 'TO_HOME' ? lastRouteStop : firstRouteStop);
      const dropLocation =
        dropEvt?.locationLabel ??
        link?.dropStop?.name ??
        (existing.direction === 'TO_HOME' ? firstRouteStop : lastRouteStop);

      dbStudentSummaries.push({
        childId,
        childName: this.decryptChildDisplayName(child),
        childCode: primaryEvt?.studentIdCardCode ?? link?.studentIdCardCode ?? null,
        stopName: primaryEvt?.locationLabel ?? pickupLocation,
        pickupLocation,
        dropLocation,
        pickupTime: pickupEvt ? fmtIso(pickupEvt.recordedAt) : null,
        dropTime: dropEvt ? fmtIso(dropEvt.recordedAt) : null,
        pickupRecordedLat: pickupEvt?.recordedLatitude ?? null,
        pickupRecordedLng: pickupEvt?.recordedLongitude ?? null,
        dropRecordedLat: dropEvt?.recordedLatitude ?? null,
        dropRecordedLng: dropEvt?.recordedLongitude ?? null,
        eventType: primaryEvt?.eventType ?? expectedEventType,
        onboardType: primaryEvt?.onboardType ?? 'ID_SCAN',
        status: 'COMPLETED',
        timeLabel: fmtIso(primaryEvt?.recordedAt),
      });
    }

    const routeLinks = rosterLinks.filter(
      (l: any) => !l.routeId || l.routeId === existing.routeId,
    );
    for (const l of routeLinks) {
      if (seenChildIds.has(l.childId)) continue;
      const pickupLocation =
        l.pickupStop?.name ??
        (existing.direction === 'TO_HOME' ? lastRouteStop : firstRouteStop);
      const dropLocation =
        l.dropStop?.name ??
        (existing.direction === 'TO_HOME' ? firstRouteStop : lastRouteStop);
      dbStudentSummaries.push({
        childId: l.childId,
        childName: this.decryptChildDisplayName(l.child),
        childCode: l.studentIdCardCode,
        stopName:
          existing.direction === 'TO_HOME' ? dropLocation : pickupLocation,
        pickupLocation,
        dropLocation,
        pickupTime: null,
        dropTime: null,
        eventType: expectedEventType,
        onboardType: 'PENDING',
        status: 'PENDING',
        timeLabel: null,
      });
    }

    const finalSummaries =
      dto?.studentSummaries && dto.studentSummaries.length > 0
        ? dto.studentSummaries.map((s) => {
            const link = s.childId ? linkByChildId.get(s.childId) : undefined;
            const pickupLoc =
              s.pickupLocation ??
              link?.pickupStop?.name ??
              (s.eventType === 'PICKUP'
                ? (s.stopName ?? firstRouteStop)
                : lastRouteStop);
            const dropLoc =
              s.dropLocation ??
              link?.dropStop?.name ??
              (s.eventType === 'DROP'
                ? (s.stopName ?? firstRouteStop)
                : lastRouteStop);
            const pickupTm =
              s.pickupTime ??
              (s.eventType === 'PICKUP' && s.status === 'COMPLETED'
                ? (s.timeLabel ?? null)
                : null);
            const dropTm =
              s.dropTime ??
              (s.eventType === 'DROP' && s.status === 'COMPLETED'
                ? (s.timeLabel ?? null)
                : null);
            return {
              childId: s.childId ?? null,
              childName: s.childName,
              childCode: s.childCode ?? null,
              stopName: s.stopName ?? pickupLoc,
              pickupLocation: pickupLoc,
              dropLocation: dropLoc,
              pickupTime: pickupTm,
              dropTime: dropTm,
              pickupRecordedLat:
                s.pickupRecordedLat ??
                (s.childId
                  ? (eventsByChild
                      .get(s.childId)
                      ?.find((e) => e.eventType === 'PICKUP')
                      ?.recordedLatitude ?? null)
                  : null),
              pickupRecordedLng:
                s.pickupRecordedLng ??
                (s.childId
                  ? (eventsByChild
                      .get(s.childId)
                      ?.find((e) => e.eventType === 'PICKUP')
                      ?.recordedLongitude ?? null)
                  : null),
              dropRecordedLat:
                s.dropRecordedLat ??
                (s.childId
                  ? (eventsByChild
                      .get(s.childId)
                      ?.find((e) => e.eventType === 'DROP')
                      ?.recordedLatitude ?? null)
                  : null),
              dropRecordedLng:
                s.dropRecordedLng ??
                (s.childId
                  ? (eventsByChild
                      .get(s.childId)
                      ?.find((e) => e.eventType === 'DROP')
                      ?.recordedLongitude ?? null)
                  : null),
              eventType: s.eventType,
              onboardType: s.onboardType ?? 'PENDING',
              status: s.status,
              timeLabel: s.timeLabel ?? pickupTm ?? dropTm ?? null,
            };
          })
        : dbStudentSummaries;

    const totalKids = dto?.totalKids ?? finalSummaries.length;
    const handledKids =
      dto?.handledKids ??
      finalSummaries.filter((s) => s.status === 'COMPLETED').length;
    const idScanCount = finalSummaries.filter(
      (s) => s.status === 'COMPLETED' && s.onboardType === 'ID_SCAN',
    ).length;
    const manualConfirmCount = finalSummaries.filter(
      (s) => s.status === 'COMPLETED' && s.onboardType === 'LIST_CHECK',
    ).length;
    const totalStops = dto?.totalStops ?? route?.stops?.length ?? 0;
    const completedStops = dto?.completedStops ?? totalStops;
    const startedAt =
      existing.startedAt instanceof Date
        ? existing.startedAt
        : new Date(existing.startedAt);
    const durationSeconds = Math.max(
      1,
      Math.round((completedAt.getTime() - startedAt.getTime()) / 1000),
    );

    await this.prisma.driverTripSummary.upsert({
      where: { recurringRideId: existing.id },
      update: {
        completedAt,
        durationSeconds,
        totalKids,
        handledKids,
        totalStops,
        completedStops,
        idScanCount,
        manualConfirmCount,
        studentSummaries: finalSummaries,
      },
      create: {
        organizationId: existing.organizationId,
        driverId: existing.driverId,
        routeId: existing.routeId,
        recurringRideId: existing.id,
        routeName: route?.name ?? 'Auto Route',
        direction: existing.direction,
        status: 'COMPLETED',
        startedAt,
        completedAt,
        durationSeconds,
        totalKids,
        handledKids,
        totalStops,
        completedStops,
        idScanCount,
        manualConfirmCount,
        studentSummaries: finalSummaries,
      },
    });

    const parentIdsToNotify = Array.from(
      new Set<string>(routeLinks.map((l: any) => String(l.parentUserId))),
    );
    await Promise.all(
      parentIdsToNotify.map((userId) =>
        this.notifications.createSafeMilestoneNotification({
          organizationId: existing.organizationId,
          userId,
          journeyId: existing.id,
          eventType: 'JOURNEY_COMPLETED',
        }),
      ),
    );

    return this.mapRide(updated);
  }

  private mapTripSummaryRow(row: any, tripNumber: number) {
    const startedAtDate =
      row.startedAt instanceof Date ? row.startedAt : new Date(row.startedAt);
    const yyyy = startedAtDate.getFullYear();
    const mm = String(startedAtDate.getMonth() + 1).padStart(2, '0');
    const dd = String(startedAtDate.getDate()).padStart(2, '0');
    const rawStudents = Array.isArray(row.studentSummaries)
      ? row.studentSummaries
      : [];
    const normalizedStudents = rawStudents.map((s: any) => {
      const evType = (s.eventType ?? 'PICKUP').toString().toUpperCase();
      const pickupLocation =
        s.pickupLocation ?? (evType === 'PICKUP' ? s.stopName : 'Start Stop');
      const dropLocation =
        s.dropLocation ?? (evType === 'DROP' ? s.stopName : 'Destination Gate');
      const pickupTime =
        s.pickupTime ??
        (evType === 'PICKUP' && s.status === 'COMPLETED' ? s.timeLabel : null);
      const dropTime =
        s.dropTime ??
        (evType === 'DROP' && s.status === 'COMPLETED' ? s.timeLabel : null);
      return {
        ...s,
        pickupLocation,
        dropLocation,
        pickupTime,
        dropTime,
        pickupRecordedLat: s.pickupRecordedLat ?? null,
        pickupRecordedLng: s.pickupRecordedLng ?? null,
        dropRecordedLat: s.dropRecordedLat ?? null,
        dropRecordedLng: s.dropRecordedLng ?? null,
      };
    });

    return {
      id: row.id,
      tripNumber,
      tripDate: `${yyyy}-${mm}-${dd}`,
      recurringRideId: row.recurringRideId ?? null,
      routeId: row.routeId,
      routeName: row.routeName,
      direction: row.direction === 'TO_HOME' ? 'Drop' : 'Pickup',
      startedAt:
        row.startedAt instanceof Date
          ? row.startedAt.toISOString()
          : String(row.startedAt),
      completedAt:
        row.completedAt instanceof Date
          ? row.completedAt.toISOString()
          : String(row.completedAt),
      durationSeconds: row.durationSeconds ?? 0,
      totalKids: row.totalKids ?? 0,
      handledKids: row.handledKids ?? 0,
      totalStops: row.totalStops ?? 0,
      completedStops: row.completedStops ?? 0,
      idScanCount: row.idScanCount ?? 0,
      manualConfirmCount: row.manualConfirmCount ?? 0,
      studentSummaries: normalizedStudents,
    };
  }

  async listDriverTodayTrips(principal: AuthenticatedPrincipal) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    if (!driver) return [];

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const rows = await this.prisma.driverTripSummary.findMany({
      where: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        startedAt: { gte: startOfToday },
      },
      orderBy: { completedAt: 'desc' },
      take: 30,
    });

    return rows.map((row: any, idx: number) =>
      this.mapTripSummaryRow(row, rows.length - idx),
    );
  }

  async listDriverTripHistory(
    principal: AuthenticatedPrincipal,
    date?: string,
  ) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    if (!driver) return [];

    let dateFilter: { gte: Date; lt: Date } | undefined;
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      const [y, m, d] = date
        .trim()
        .split('-')
        .map((p) => parseInt(p, 10));
      const dayStart = new Date(y, m - 1, d, 0, 0, 0, 0);
      const dayEnd = new Date(y, m - 1, d + 1, 0, 0, 0, 0);
      dateFilter = { gte: dayStart, lt: dayEnd };
    }

    const rows = await this.prisma.driverTripSummary.findMany({
      where: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        ...(dateFilter ? { startedAt: dateFilter } : {}),
      },
      orderBy: { completedAt: 'desc' },
      take: 100,
    });

    return rows.map((row: any, idx: number) =>
      this.mapTripSummaryRow(row, rows.length - idx),
    );
  }

  async getParentLiveTrack(principal: AuthenticatedPrincipal, childId: string) {
    const link = await this.prisma.driverRosterLink.findFirst({
      where: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId,
        status: 'ACCEPTED',
      },
    });
    if (!link || !link.routeId) {
      throw new ForbiddenException(
        'Child is not assigned to an active driver route.',
      );
    }

    const rideRow = await this.prisma.recurringRide.findFirst({
      where: {
        organizationId: principal.organizationId,
        routeId: link.routeId,
        status: 'ACTIVE',
      },
      include: { events: true },
    });
    if (!rideRow) {
      return {
        status: 'IDLE',
        location: null,
        speedKmh: null,
        countdownActive: false,
        freshness: LocationFreshness.UNAVAILABLE,
        events: [],
      };
    }

    const ride = this.mapRide(rideRow);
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

  private async getAuthorizedDriverRide(
    principal: AuthenticatedPrincipal,
    rideId: string,
    requireActive: boolean,
  ) {
    const ride = await this.prisma.recurringRide.findFirst({
      where: {
        id: rideId,
        organizationId: principal.organizationId,
      },
    });
    if (!ride) {
      throw new NotFoundException('Ride not found.');
    }
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    if (!driver || ride.driverId !== driver.id) {
      throw new ForbiddenException('Driver does not own this ride.');
    }
    if (requireActive && ride.status !== 'ACTIVE') {
      throw new BadRequestException('Ride is not active.');
    }
    return ride;
  }

  private decryptChildDisplayName(
    child?: { fullNameEncrypted?: string | null; displayCode?: string | null } | null,
  ): string {
    const decrypted = this.decryptFieldSafe(child?.fullNameEncrypted);
    return decrypted || child?.displayCode || 'Child';
  }

  async requestManualConfirmation(
    principal: AuthenticatedPrincipal,
    rideId: string,
    dto: RequestManualConfirmationDto,
    ipAddress?: string,
  ) {
    const ride = await this.getAuthorizedDriverRide(principal, rideId, true);

    const cleanChildId = dto.childId?.trim();
    const cleanCardCode = dto.studentIdCardCode?.trim().toUpperCase();
    if (!cleanChildId && !cleanCardCode) {
      throw new BadRequestException(
        'Provide either childId or studentIdCardCode to request parent confirmation.',
      );
    }

    const link = await this.prisma.driverRosterLink.findFirst({
      where: {
        organizationId: principal.organizationId,
        driverId: ride.driverId,
        status: 'ACCEPTED',
        ...(cleanChildId ? { childId: cleanChildId } : {}),
        ...(cleanCardCode ? { studentIdCardCode: cleanCardCode } : {}),
      },
      include: {
        child: true,
        driver: true,
      },
    });
    if (!link) {
      throw new ForbiddenException(
        'Child is not attached to this driver roster.',
      );
    }

    const childName = this.decryptChildDisplayName(link.child);
    const driverName = link.driver?.displayName ?? 'Auto Driver';
    const actionWord = dto.eventType === 'DROP' ? 'drop' : 'pickup';
    const actionTitle = dto.eventType === 'DROP' ? 'Drop' : 'Pickup';

    // Keep latest ride GPS synced with driver confirmation request location
    await this.prisma.recurringRide.update({
      where: { id: ride.id },
      data: {
        latestLatitude: dto.latitude,
        latestLongitude: dto.longitude,
        latestLocationAt: new Date(),
      },
    });

    // Replace any older pending request for same ride + child + action so parent answers one fresh prompt
    await this.prisma.manualConfirmationRequest.updateMany({
      where: {
        organizationId: ride.organizationId,
        rideId: ride.id,
        childId: link.childId,
        eventType: dto.eventType,
        status: 'PENDING',
      },
      data: { status: 'EXPIRED' },
    });

    const created = await this.prisma.manualConfirmationRequest.create({
      data: {
        organizationId: ride.organizationId,
        rideId: ride.id,
        childId: link.childId,
        parentUserId: link.parentUserId,
        driverId: ride.driverId,
        eventType: dto.eventType,
        stopName: dto.stopName.trim(),
        latitude: dto.latitude,
        longitude: dto.longitude,
        status: 'PENDING',
      },
    });

    await this.notifications.notifyUser({
      organizationId: ride.organizationId,
      userId: link.parentUserId,
      journeyId: ride.id,
      eventType:
        dto.eventType === 'DROP'
          ? 'CONFIRM_DROP_REQUEST'
          : 'CONFIRM_PICKUP_REQUEST',
      title: `Needs Attention: Confirm Child ${actionTitle}`,
      body: `Your child (${childName}) ${actionWord} — can you confirm? Stop: ${dto.stopName.trim()}. Open Kid T to view location on map.`,
      priority: 'HIGH',
      deepLink: 'home',
      data: { confirmationRequestId: created.id },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: `recurring_ride.manual_confirmation_requested`,
      resourceType: 'manual_confirmation_request',
      resourceId: created.id,
      outcome: 'SUCCESS',
      metadata: {
        rideId: ride.id,
        childId: link.childId,
        eventType: dto.eventType,
        stopName: created.stopName,
        latitude: created.latitude,
        longitude: created.longitude,
      },
      ipAddress,
    });

    return {
      id: created.id,
      rideId: created.rideId,
      childId: created.childId,
      studentIdCardCode: link.studentIdCardCode,
      childName,
      driverName,
      eventType: created.eventType,
      stopName: created.stopName,
      latitude: created.latitude,
      longitude: created.longitude,
      status: created.status,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async listRideConfirmations(
    principal: AuthenticatedPrincipal,
    rideId: string,
  ) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    if (!driver) {
      return [];
    }

    const rows = await this.prisma.manualConfirmationRequest.findMany({
      where: {
        organizationId: principal.organizationId,
        rideId,
        driverId: driver.id,
      },
      include: {
        child: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return rows.map((row) => ({
      id: row.id,
      rideId: row.rideId,
      childId: row.childId,
      childName: this.decryptChildDisplayName(row.child),
      eventType: row.eventType,
      stopName: row.stopName,
      latitude: row.latitude,
      longitude: row.longitude,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      respondedAt: row.respondedAt ? row.respondedAt.toISOString() : null,
    }));
  }

  async listParentPendingConfirmations(principal: AuthenticatedPrincipal) {
    const rows = await this.prisma.manualConfirmationRequest.findMany({
      where: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        status: 'PENDING',
      },
      include: {
        child: true,
        driver: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return rows.map((row) => ({
      id: row.id,
      rideId: row.rideId,
      childId: row.childId,
      childName: this.decryptChildDisplayName(row.child),
      driverName: row.driver?.displayName ?? 'Auto Driver',
      eventType: row.eventType,
      stopName: row.stopName,
      latitude: row.latitude,
      longitude: row.longitude,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async respondManualConfirmation(
    principal: AuthenticatedPrincipal,
    requestId: string,
    dto: RespondManualConfirmationDto,
    ipAddress?: string,
  ) {
    const requestRow = await this.prisma.manualConfirmationRequest.findFirst({
      where: {
        id: requestId,
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
      },
      include: {
        child: true,
        driver: true,
      },
    });
    if (!requestRow) {
      throw new NotFoundException('Confirmation request not found.');
    }
    if (requestRow.status !== 'PENDING') {
      return {
        id: requestRow.id,
        status: requestRow.status,
        respondedAt: requestRow.respondedAt?.toISOString() ?? null,
        eventId: null,
      };
    }

    const now = new Date();
    await this.prisma.manualConfirmationRequest.update({
      where: { id: requestRow.id },
      data: {
        status: dto.status,
        respondedAt: now,
      },
    });

    const childName = this.decryptChildDisplayName(requestRow.child);
    const actionLabel = requestRow.eventType === 'DROP' ? 'drop' : 'pickup';
    let eventId: string | null = null;

    if (dto.status === 'CONFIRMED') {
      const link = await this.prisma.driverRosterLink.findFirst({
        where: {
          organizationId: requestRow.organizationId,
          driverId: requestRow.driverId,
          childId: requestRow.childId,
          status: 'ACCEPTED',
        },
      });
      const evt = await this.prisma.recurringRideEvent.create({
        data: {
          organizationId: requestRow.organizationId,
          rideId: requestRow.rideId,
          childId: requestRow.childId,
          studentIdCardCode: link?.studentIdCardCode ?? 'MANUAL',
          eventType: requestRow.eventType,
          onboardType: 'LIST_CHECK',
          locationLabel: requestRow.stopName,
          recordedLatitude: requestRow.latitude,
          recordedLongitude: requestRow.longitude,
        },
      });
      eventId = evt.id;

      await this.notifications.createSafeMilestoneNotification({
        organizationId: requestRow.organizationId,
        userId: requestRow.parentUserId,
        journeyId: requestRow.rideId,
        eventType: requestRow.eventType,
      });

      if (requestRow.driver?.userId) {
        await this.notifications.notifyUser({
          organizationId: requestRow.organizationId,
          userId: requestRow.driver.userId,
          journeyId: requestRow.rideId,
          eventType: 'MANUAL_CONFIRMATION_APPROVED',
          title: `Parent Confirmed ${requestRow.eventType === 'DROP' ? 'Drop' : 'Pickup'}`,
          body: `Parent confirmed ${actionLabel} for ${childName} at ${requestRow.stopName}.`,
          priority: 'HIGH',
          deepLink: 'ride',
        });
      }
    } else if (requestRow.driver?.userId) {
      await this.notifications.notifyUser({
        organizationId: requestRow.organizationId,
        userId: requestRow.driver.userId,
        journeyId: requestRow.rideId,
        eventType: 'MANUAL_CONFIRMATION_DECLINED',
        title: `Parent Declined ${requestRow.eventType === 'DROP' ? 'Drop' : 'Pickup'}`,
        body: `Parent declined ${actionLabel} confirmation for ${childName} at ${requestRow.stopName}. Please verify before proceeding!`,
        priority: 'HIGH',
        deepLink: 'ride',
      });
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: `recurring_ride.manual_confirmation_${dto.status.toLowerCase()}`,
      resourceType: 'manual_confirmation_request',
      resourceId: requestRow.id,
      outcome: 'SUCCESS',
      metadata: {
        rideId: requestRow.rideId,
        childId: requestRow.childId,
        status: dto.status,
      },
      ipAddress,
    });

    return {
      id: requestRow.id,
      status: dto.status,
      respondedAt: now.toISOString(),
      eventId,
    };
  }

  private decryptFieldSafe(val?: string | null): string {
    if (!val) return '';
    if (!val.startsWith('v1:')) return val;
    try {
      return this.crypto.decryptField(val);
    } catch {
      try {
        // Fallback for records encrypted under default dev key
        return new CryptoService({
          encryptionKeyHex:
            '0000000000000000000000000000000000000000000000000000000000000000',
          blindIndexKeyHex:
            '1111111111111111111111111111111111111111111111111111111111111111',
        }).decryptField(val);
      } catch {
        return '';
      }
    }
  }

  async getParentProfile(principal: AuthenticatedPrincipal) {
    const user = await this.prisma.user.findUnique({
      where: { id: principal.userId },
      include: { parentProfile: true },
    });
    if (!user) {
      return {
        userId: principal.userId,
        displayName: 'Kid T Parent',
        phone: '',
        email: '',
      };
    }
    const displayName =
      this.decryptFieldSafe(user.parentProfile?.fullNameEncrypted) ||
      user.displayName;
    const phone = this.decryptFieldSafe(user.phoneEncrypted);
    const email = this.decryptFieldSafe(user.emailEncrypted);
    return {
      userId: user.id,
      displayName,
      phone,
      email,
    };
  }

  async getDriverProfile(principal: AuthenticatedPrincipal) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
      include: {
        user: true,
        verifications: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!driver) {
      return {
        driverId: principal.userId,
        displayName: 'Kid T Driver',
        phone: '',
        email: '',
        licenseNumber: 'PENDING-DL',
        verificationStatus: 'PENDING',
        profileCompleted: false,
        kycCompleted: false,
      };
    }

    const displayName =
      driver.displayName?.trim() || driver.user?.displayName?.trim() || 'Kid T Driver';
    const phone =
      this.decryptFieldSafe(driver.phoneEncrypted) ||
      this.decryptFieldSafe(driver.user?.phoneEncrypted);
    const email = this.decryptFieldSafe(driver.user?.emailEncrypted);
    const licenseNumber =
      this.decryptFieldSafe(driver.licenseNumberEncrypted) || 'PENDING-DL';
    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        organizationId: principal.organizationId,
        driverId: driver.id,
      },
    });

    const hasRealName =
      displayName.length >= 2 &&
      displayName.toLowerCase() !== 'kid t driver' &&
      displayName.toLowerCase() !== 'auto driver';
    const profileCompleted = hasRealName && phone.length >= 6;
    const hasSubmittedLicense =
      licenseNumber.length >= 4 && licenseNumber !== 'PENDING-DL';
    const kycCompleted =
      hasSubmittedLicense || (driver.verifications?.length ?? 0) > 0;

    return {
      driverId: driver.id,
      displayName,
      phone,
      email,
      licenseNumber,
      verificationStatus: driver.verificationStatus,
      vehicleRegistration: vehicle?.registrationNumber ?? null,
      vehicleModel: vehicle?.model ?? vehicle?.make ?? null,
      profileCompleted,
      kycCompleted,
    };
  }

  async updateDriverProfile(
    principal: AuthenticatedPrincipal,
    dto: UpdateDriverProfileDto,
  ) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    if (!driver) {
      throw new NotFoundException('Driver profile not found.');
    }

    const nextName = dto.displayName?.trim();
    const nextPhone = dto.phone?.trim();
    const nextEmail = dto.email?.trim().toLowerCase();
    const userUpdateData: Record<string, any> = {};
    if (nextName) userUpdateData.displayName = nextName;
    if (nextEmail && nextEmail.includes('@')) {
      const emailBlindIndex = this.crypto.computeBlindIndex(nextEmail);
      const conflict = await this.prisma.user.findUnique({
        where: { emailBlindIndex },
      });
      if (!conflict || conflict.id === principal.userId) {
        userUpdateData.emailEncrypted = this.crypto.encryptField(nextEmail);
        userUpdateData.emailBlindIndex = emailBlindIndex;
      }
    }
    if (Object.keys(userUpdateData).length > 0) {
      await this.prisma.user.update({
        where: { id: principal.userId },
        data: userUpdateData,
      });
    }

    await this.prisma.driver.update({
      where: { id: driver.id },
      data: {
        ...(nextName ? { displayName: nextName } : {}),
        ...(nextPhone
          ? {
            phoneEncrypted: this.crypto.encryptField(nextPhone),
            phoneBlindIndex: this.crypto.computeBlindIndex(nextPhone),
          }
          : {}),
      },
    });

    return this.getDriverProfile(principal);
  }

  async submitDriverKyc(
    principal: AuthenticatedPrincipal,
    dto: SubmitDriverKycDto,
    ipAddress?: string,
  ) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
    });
    if (!driver) {
      throw new NotFoundException('Driver profile not found.');
    }

    const cleanDl = dto.licenseNumber.trim().toUpperCase();
    await this.prisma.driver.update({
      where: { id: driver.id },
      data: {
        licenseNumberEncrypted: this.crypto.encryptField(cleanDl),
        verificationStatus: DriverVerificationStatus.APPROVED,
      },
    });

    await this.prisma.driverVerification.create({
      data: {
        organizationId: principal.organizationId,
        driverId: driver.id,
        evidenceObjectKey: `kyc/${driver.id}/dl-${Date.now()}`,
        status: DriverVerificationStatus.APPROVED,
        reviewNotes: [
          dto.aadhaarMasked ? `Aadhaar:${dto.aadhaarMasked}` : null,
          dto.panNumber ? `PAN:${dto.panNumber}` : null,
          dto.licenseExpiry ? `Exp:${dto.licenseExpiry}` : null,
        ]
          .filter(Boolean)
          .join(' | '),
        reviewedAt: new Date(),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'driver.kyc_submitted',
      resourceType: 'driver',
      resourceId: driver.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return this.getDriverProfile(principal);
  }

  async listDriverPromotions(principal: AuthenticatedPrincipal) {
    const driver = await this.prisma.driver.findFirst({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        isActive: true,
      },
    });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todayTripsCount = driver
      ? await this.prisma.driverTripSummary.count({
          where: {
            organizationId: principal.organizationId,
            driverId: driver.id,
            startedAt: { gte: startOfToday },
          },
        })
      : 0;

    const acceptedChildrenCount = driver
      ? await this.prisma.driverRosterLink.count({
          where: {
            organizationId: principal.organizationId,
            driverId: driver.id,
            status: 'ACCEPTED',
          },
        })
      : 0;

    return [
      {
        id: 'promo-trips-today',
        category: 'TRIPS',
        badge: 'On Duty',
        title: "Today's Ride Status",
        metricValue: `${todayTripsCount}`,
        metricLabel:
          acceptedChildrenCount > 0
            ? `Trips Today · ${acceptedChildrenCount} Kids`
            : 'Trips Completed Today',
        ctaLabel: 'Start Ride',
        actionTarget: 'home_start',
      },
      {
        id: 'promo-referral-campaign',
        category: 'REFERRAL',
        badge: 'Referral Bonus',
        title: 'Earn ₹11/Child Every Day',
        metricValue: '6x',
        metricLabel: 'Refer auto drivers & unlock priority routes',
        ctaLabel: 'Refer Now',
        actionTarget: 'referral',
      },
      {
        id: 'promo-new-feature-scan',
        category: 'NEW_FEATURE',
        badge: 'New Feature',
        title: 'Instant Student ID Scan',
        metricValue: '50m',
        metricLabel: 'Auto-notify parents at every stop arrival',
        ctaLabel: 'View Trips',
        actionTarget: 'ride',
      },
      {
        id: 'promo-safety-campaign',
        category: 'CAMPAIGN',
        badge: 'Safety First',
        title: 'Zero-Complaint Gold Badge',
        metricValue: '100%',
        metricLabel: 'GPS-verified pick-up & drop builds parent trust',
        ctaLabel: 'View Alerts',
        actionTarget: 'alerts',
      },
    ];
  }
}
