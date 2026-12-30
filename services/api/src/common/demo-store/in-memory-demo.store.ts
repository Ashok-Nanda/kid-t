import { randomUUID } from 'node:crypto';
import {
  DriverVerificationStatus,
  GuardianLinkStatus,
  JourneyStatus,
  OrganizationRole,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../crypto/crypto.service';

/**
 * Lightweight synthetic in-memory Prisma-compatible store used ONLY when
 * DEMO_IN_MEMORY_DB=true (local preview without Docker/PostgreSQL) or in
 * full end-to-end integration tests. Production always uses PostgreSQL/PostGIS.
 */
export async function createInMemoryDemoStore(crypto: CryptoService) {
  const orgs = new Map<string, any>();
  const users = new Map<string, any>();
  const memberships = new Map<string, any>();
  const sessions = new Map<string, any>();
  const auditEvents: any[] = [];
  const children = new Map<string, any>();
  const guardianLinks = new Map<string, any>();
  const drivers = new Map<string, any>();
  const driverVerifications = new Map<string, any>();
  const vehicles = new Map<string, any>();
  const routes = new Map<string, any>();
  const routeStops = new Map<string, any>();
  const schedules = new Map<string, any>();
  const journeys = new Map<string, any>();
  const journeyPassengers: any[] = [];
  const locationSamples: any[] = [];
  const pickupDropEvents: any[] = [];
  const incidents = new Map<string, any>();
  const deviceTokens = new Map<string, any>();
  const notifications: any[] = [];
  const notificationDeliveries: any[] = [];
  const driverRosterLinks = new Map<string, any>();
  const recurringRides = new Map<string, any>();
  const recurringRideEvents: any[] = [];
  const driverTripSummaries = new Map<string, any>();
  const manualConfirmationRequests = new Map<string, any>();
  const referrals = new Map<string, any>();
  const referralCodes = new Map<string, any>();
  const rewardPointsLedger: any[] = [];
  const parentDriverLinks = new Map<string, any>();
  const driverChildAssignments = new Map<string, any>();
  const driverCoinSettings = new Map<string, any>();
  const driverCoinAssignmentSnapshots: any[] = [];
  const childRouteAssignments = new Map<string, any>();
  const directRides = new Map<string, any>();
  const supportTickets = new Map<string, any>();
  const supportTicketMessages = new Map<string, any>();
  const organizationIntegrations = new Map<string, any>();

  const orgId = '00000000-0000-4000-8000-000000000001';
  orgs.set(orgId, {
    id: orgId,
    slug: 'kid-t-auto-network',
    name: 'Kid T Auto Network (Synthetic)',
    timezone: 'Asia/Kolkata',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  async function seedUser(
    id: string,
    email: string,
    displayName: string,
    role: OrganizationRole,
    password: string,
    phone?: string,
  ) {
    const u = {
      id,
      displayName,
      emailEncrypted: crypto.encryptField(email),
      emailBlindIndex: crypto.computeBlindIndex(email),
      phoneEncrypted: phone ? crypto.encryptField(phone) : null,
      phoneBlindIndex: phone ? crypto.computeBlindIndex(phone) : null,
      preferredLanguage: 'en',
      twoFactorEnabled: false,
      twoFactorSecretEncrypted: null,
      twoFactorBackupCodesEncrypted: null,
      twoFactorEnabledAt: null,
      lastLoginAt: null,
      passwordHash: await crypto.hashPassword(password),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    users.set(id, u);
    const mId = randomUUID();
    memberships.set(mId, {
      id: mId,
      organizationId: orgId,
      userId: id,
      role,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  const adminId = '00000000-0000-4000-8000-000000000010';
  const supportUserId = '00000000-0000-4000-8000-000000000013';
  const driverUserId = '00000000-0000-4000-8000-000000000011';
  const guardianUserId = '00000000-0000-4000-8000-000000000012';

  await seedUser(
    adminId,
    'admin@kidt-auto.example',
    'Kid T Ops Admin',
    OrganizationRole.ORG_ADMIN,
    'ChangeMe!SyntheticAdmin2026',
  );
  await seedUser(
    supportUserId,
    'support@kidt-auto.example',
    'Kid T Support Agent',
    OrganizationRole.SUPPORT_AGENT,
    'ChangeMe!SyntheticSupport2026',
    '+919000000002',
  );
  await seedUser(
    driverUserId,
    'driver1@kidt-auto.example',
    'Ramesh Kumar (Auto Driver)',
    OrganizationRole.DRIVER,
    'ChangeMe!SyntheticDriver2026',
    '+919876543210',
  );
  await seedUser(
    guardianUserId,
    'parent1@kidt-auto.example',
    'Priya Sharma (Parent)',
    OrganizationRole.GUARDIAN,
    'ChangeMe!SyntheticGuardian2026',
  );

  const childId = '00000000-0000-4000-8000-000000000020';
  children.set(childId, {
    id: childId,
    organizationId: orgId,
    displayCode: 'KID-001',
    fullNameEncrypted: crypto.encryptField('Aarav Sharma (Synthetic)'),
    gradeOrGroup: 'North Zone Pickup',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const glId = randomUUID();
  guardianLinks.set(glId, {
    id: glId,
    organizationId: orgId,
    guardianUserId,
    childId,
    relationship: 'Parent',
    status: GuardianLinkStatus.VERIFIED,
    proofReference: 'private://org/kid-t-auto-network/consent/syn-001.pdf',
    verifiedByUserId: adminId,
    verifiedAt: new Date(),
    revokedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const driverId = '00000000-0000-4000-8000-000000000030';
  drivers.set(driverId, {
    id: driverId,
    organizationId: orgId,
    userId: driverUserId,
    licenseNumberEncrypted: crypto.encryptField('SYN-DL-0001'),
    verificationStatus: DriverVerificationStatus.APPROVED,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const vehicleId = '00000000-0000-4000-8000-000000000040';
  vehicles.set(vehicleId, {
    id: vehicleId,
    organizationId: orgId,
    registrationNumber: 'KA-01-AU-1234',
    capacity: 4,
    status: VehicleStatus.APPROVED,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const routeId = '00000000-0000-4000-8000-000000000050';
  routes.set(routeId, {
    id: routeId,
    organizationId: orgId,
    code: 'RT-101',
    name: 'North Zone Morning Auto Ride',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const stop1Id = randomUUID();
  const stop2Id = randomUUID();
  routeStops.set(stop1Id, {
    id: stop1Id,
    organizationId: orgId,
    routeId,
    sequence: 1,
    name: 'Home Pickup — Green Park Gate',
    latitude: 12.9716,
    longitude: 77.5946,
    createdAt: new Date(),
  });
  routeStops.set(stop2Id, {
    id: stop2Id,
    organizationId: orgId,
    routeId,
    sequence: 2,
    name: 'Drop Point — Main Road Junction',
    latitude: 12.9816,
    longitude: 77.6046,
    createdAt: new Date(),
  });

  const journeyId = '00000000-0000-4000-8000-000000000060';
  journeys.set(journeyId, {
    id: journeyId,
    organizationId: orgId,
    routeId,
    scheduleId: null,
    driverId,
    vehicleId,
    serviceDate: new Date(),
    status: JourneyStatus.PUBLISHED,
    startedAt: null,
    completedAt: null,
    cancelledAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  journeyPassengers.push({
    id: randomUUID(),
    organizationId: orgId,
    journeyId,
    childId,
    pickupStopId: stop1Id,
    dropStopId: stop2Id,
    createdAt: new Date(),
  });

  const hydrateRoute = (r: any) => ({
    ...r,
    stops: Array.from(routeStops.values())
      .filter((s) => s.routeId === r.id)
      .sort((a, b) => a.sequence - b.sequence),
  });

  const hydrateJourney = (j: any) => {
    const r = routes.get(j.routeId);
    const d = drivers.get(j.driverId);
    const v = vehicles.get(j.vehicleId);
    const passengers = journeyPassengers
      .filter((p) => p.journeyId === j.id)
      .map((p) => ({ ...p, child: children.get(p.childId) }));
    const locs = locationSamples
      .filter((l) => l.journeyId === j.id)
      .sort((a, b) => b.recordedAt.getTime() - a.recordedAt.getTime());
    const evts = pickupDropEvents
      .filter((e) => e.journeyId === j.id)
      .sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());
    return {
      ...j,
      route: r ? hydrateRoute(r) : null,
      driver: d ? { ...d, user: users.get(d.userId) } : null,
      vehicle: v ?? null,
      passengers,
      locationSamples: locs,
      pickupDropEvents: evts,
    };
  };

  const store: any = {
    organization: {
      findUnique: async ({ where }: any) => orgs.get(where.id) ?? null,
      update: async ({ where, data }: any) => {
        const o = orgs.get(where.id);
        if (!o) return null;
        Object.assign(o, data, { updatedAt: new Date() });
        return o;
      },
    },
    user: {
      findUnique: async ({ where }: any) => {
        const u = Array.from(users.values()).find(
          (x) =>
            (where.id && x.id === where.id) ||
            (where.emailBlindIndex && x.emailBlindIndex === where.emailBlindIndex) ||
            (where.phoneBlindIndex && x.phoneBlindIndex === where.phoneBlindIndex),
        );
        if (!u) return null;
        return {
          ...u,
          memberships: Array.from(memberships.values())
            .filter((m) => m.userId === u.id && m.status === 'ACTIVE')
            .map((m) => ({ ...m, organization: orgs.get(m.organizationId) })),
        };
      },
      create: async ({ data }: any) => {
        const id = randomUUID();
        const { memberships: nestedMemberships, ...rest } = data;
        const u = {
          id,
          preferredLanguage: 'en',
          twoFactorEnabled: false,
          twoFactorSecretEncrypted: null,
          twoFactorBackupCodesEncrypted: null,
          twoFactorEnabledAt: null,
          lastLoginAt: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...rest,
        };
        users.set(id, u);
        if (nestedMemberships?.create) {
          const mId = randomUUID();
          memberships.set(mId, {
            id: mId,
            userId: id,
            status: 'ACTIVE',
            createdAt: new Date(),
            updatedAt: new Date(),
            ...nestedMemberships.create,
          });
        }
        return {
          ...u,
          memberships: Array.from(memberships.values()).filter((m) => m.userId === id),
        };
      },
      update: async ({ where, data }: any) => {
        const u = users.get(where.id);
        if (!u) return null;
        Object.assign(u, data, { updatedAt: new Date() });
        return u;
      },
    },
    organizationMembership: {
      findMany: async ({ where }: any) =>
        Array.from(memberships.values())
          .filter(
            (m) =>
              (!where?.organizationId || m.organizationId === where.organizationId) &&
              (!where?.status || m.status === where.status) &&
              (!where?.role ||
                (typeof where.role === 'string'
                  ? m.role === where.role
                  : Array.isArray(where.role?.in)
                    ? where.role.in.includes(m.role)
                    : true)),
          )
          .map((m) => {
            const u = users.get(m.userId);
            return {
              ...m,
              user: u
                ? {
                    ...u,
                    guardianLinks: Array.from(guardianLinks.values()).filter(
                      (gl) =>
                        gl.guardianUserId === u.id &&
                        gl.status === GuardianLinkStatus.VERIFIED &&
                        !gl.revokedAt,
                    ),
                  }
                : null,
            };
          }),
      findFirst: async ({ where }: any) =>
        Array.from(memberships.values()).find(
          (m) =>
            (!where.organizationId || m.organizationId === where.organizationId) &&
            (!where.id || m.id === where.id) &&
            (!where.userId || m.userId === where.userId) &&
            (!where.status || m.status === where.status),
        ) ?? null,
      create: async ({ data }: any) => {
        const id = randomUUID();
        const m = { id, status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date(), ...data };
        memberships.set(id, m);
        return { ...m, user: users.get(m.userId) };
      },
      update: async ({ where, data }: any) => {
        const m = memberships.get(where.id);
        if (!m) return null;
        Object.assign(m, data, { updatedAt: new Date() });
        return { ...m, user: users.get(m.userId) };
      },
      findUnique: async ({ where }: any) => {
        const k = where.organizationId_userId;
        return (
          Array.from(memberships.values()).find(
            (m) => m.organizationId === k.organizationId && m.userId === k.userId,
          ) ?? null
        );
      },
    },
    session: {
      create: async ({ data }: any) => {
        const s = { id: randomUUID(), revokedAt: null, replacedBySessionId: null, createdAt: new Date(), ...data };
        sessions.set(s.id, s);
        return s;
      },
      findUnique: async ({ where }: any) => {
        const s = Array.from(sessions.values()).find(
          (x) =>
            (where.id && x.id === where.id) ||
            (where.refreshTokenHash && x.refreshTokenHash === where.refreshTokenHash),
        );
        if (!s) return null;
        return { ...s, user: users.get(s.userId) };
      },
      findFirst: async ({ where, include }: any) => {
        const matches = Array.from(sessions.values())
          .filter((x) => {
            if (where?.userId && x.userId !== where.userId) return false;
            if (where?.organizationId && x.organizationId !== where.organizationId) {
              return false;
            }
            if (where?.revokedAt === null && x.revokedAt !== null) return false;
            if (where?.expiresAt?.gt && x.expiresAt <= where.expiresAt.gt) return false;
            if (where?.user) {
              const u = users.get(x.userId);
              if (!u) return false;
              if (where.user.isActive !== undefined && u.isActive !== where.user.isActive) {
                return false;
              }
              if (where.user.memberships?.some) {
                const reqRole = where.user.memberships.some.role;
                const reqStatus = where.user.memberships.some.status;
                const hasMembership = Array.from(memberships.values()).some(
                  (m) =>
                    m.userId === x.userId &&
                    (!reqRole || m.role === reqRole) &&
                    (!reqStatus || m.status === reqStatus),
                );
                if (!hasMembership) return false;
              }
            }
            return true;
          })
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const s = matches[0];
        if (!s) return null;
        if (!include?.user) return s;
        const u = users.get(s.userId);
        const reqRole = include.user.include?.memberships?.where?.role;
        const reqStatus = include.user.include?.memberships?.where?.status;
        const userMemberships = Array.from(memberships.values()).filter(
          (m) =>
            m.userId === s.userId &&
            (!reqRole || m.role === reqRole) &&
            (!reqStatus || m.status === reqStatus),
        );
        return {
          ...s,
          user: u ? { ...u, memberships: userMemberships } : null,
        };
      },
      findMany: async ({ where }: any) => {
        return Array.from(sessions.values())
          .filter(
            (x) =>
              (!where?.userId || x.userId === where.userId) &&
              (!where?.organizationId || x.organizationId === where.organizationId) &&
              (where?.revokedAt === undefined || x.revokedAt === where.revokedAt) &&
              (!where?.expiresAt?.gt || x.expiresAt > where.expiresAt.gt) &&
              (!where?.id?.not || x.id !== where.id.not),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      },
      update: async ({ where, data }: any) => {
        const s = sessions.get(where.id);
        Object.assign(s, data);
        return s;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const s of sessions.values()) {
          if (
            (!where.id || s.id === where.id) &&
            (!where.userId || s.userId === where.userId) &&
            (!where.organizationId || s.organizationId === where.organizationId) &&
            (where.revokedAt === undefined || s.revokedAt === where.revokedAt)
          ) {
            Object.assign(s, data);
            count++;
          }
        }
        return { count };
      },
    },
    auditEvent: {
      create: async ({ data }: any) => {
        const e = { id: randomUUID(), createdAt: new Date(), ...data };
        auditEvents.unshift(e);
        return e;
      },
      findMany: async ({ where, take }: any) =>
        auditEvents
          .filter((e) => !where?.organizationId || e.organizationId === where.organizationId)
          .slice(0, take ?? 50),
    },
    child: {
      create: async ({ data }: any) => {
        const c = { id: randomUUID(), isActive: true, createdAt: new Date(), updatedAt: new Date(), ...data };
        children.set(c.id, c);
        return c;
      },
      findFirst: async ({ where }: any) =>
        Array.from(children.values()).find(
          (c) =>
            (!where.id || c.id === where.id) &&
            (!where.organizationId || c.organizationId === where.organizationId),
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(children.values())
          .filter(
            (c) =>
              (!where?.organizationId || c.organizationId === where.organizationId) &&
              (!where?.id?.in || where.id.in.includes(c.id)) &&
              (where?.isActive === undefined || c.isActive === where.isActive),
          )
          .map((c) => ({
            ...c,
            guardianLinks: Array.from(guardianLinks.values()).filter(
              (l) => l.childId === c.id && l.status === GuardianLinkStatus.VERIFIED && !l.revokedAt,
            ),
          })),
    },
    guardianChild: {
      findFirst: async ({ where }: any) =>
        Array.from(guardianLinks.values()).find(
          (l) =>
            (!where.id || l.id === where.id) &&
            (!where.organizationId || l.organizationId === where.organizationId) &&
            (!where.guardianUserId || l.guardianUserId === where.guardianUserId) &&
            (!where.childId || l.childId === where.childId) &&
            (!where.status || l.status === where.status) &&
            (where.revokedAt === undefined || l.revokedAt === where.revokedAt),
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(guardianLinks.values())
          .filter(
            (l) =>
              (!where?.organizationId || l.organizationId === where.organizationId) &&
              (!where?.guardianUserId || l.guardianUserId === where.guardianUserId) &&
              (!where?.childId?.in || where.childId.in.includes(l.childId)) &&
              (!where?.status || l.status === where.status) &&
              (where?.revokedAt === undefined || l.revokedAt === where.revokedAt),
          )
          .map((l) => ({ ...l, child: children.get(l.childId) })),
      upsert: async ({ where, create, update }: any) => {
        const k = where.organizationId_guardianUserId_childId;
        const existing = Array.from(guardianLinks.values()).find(
          (l) =>
            l.organizationId === k.organizationId &&
            l.guardianUserId === k.guardianUserId &&
            l.childId === k.childId,
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const rec = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...create };
        guardianLinks.set(rec.id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const l = guardianLinks.get(where.id);
        Object.assign(l, data);
        return l;
      },
    },
    driver: {
      create: async ({ data }: any) => {
        const d = { id: randomUUID(), isActive: true, createdAt: new Date(), updatedAt: new Date(), ...data };
        drivers.set(d.id, d);
        return d;
      },
      findFirst: async ({ where }: any) =>
        Array.from(drivers.values()).find(
          (d) =>
            (!where.id || d.id === where.id) &&
            (!where.organizationId || d.organizationId === where.organizationId) &&
            (!where.userId || d.userId === where.userId) &&
            (where.isActive === undefined || d.isActive === where.isActive),
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(drivers.values())
          .filter((d) => !where?.organizationId || d.organizationId === where.organizationId)
          .map((d) => ({
            ...d,
            user: users.get(d.userId),
            verifications: Array.from(driverVerifications.values()).filter((v) => v.driverId === d.id),
          })),
      update: async ({ where, data }: any) => {
        const d = drivers.get(where.id);
        Object.assign(d, data);
        return d;
      },
    },
    driverVerification: {
      create: async ({ data }: any) => {
        const v = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        driverVerifications.set(v.id, v);
        return v;
      },
      findFirst: async ({ where }: any) =>
        Array.from(driverVerifications.values()).find(
          (v) =>
            v.id === where.id &&
            v.driverId === where.driverId &&
            v.organizationId === where.organizationId,
        ) ?? null,
      update: async ({ where, data }: any) => {
        const v = driverVerifications.get(where.id);
        Object.assign(v, data);
        return v;
      },
    },
    vehicle: {
      create: async ({ data }: any) => {
        const v = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        vehicles.set(v.id, v);
        return v;
      },
      findFirst: async ({ where }: any) =>
        Array.from(vehicles.values()).find(
          (v) => v.id === where.id && v.organizationId === where.organizationId,
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(vehicles.values()).filter(
          (v) => !where?.organizationId || v.organizationId === where.organizationId,
        ),
      update: async ({ where, data }: any) => {
        const v = vehicles.get(where.id);
        Object.assign(v, data);
        return v;
      },
    },
    route: {
      create: async ({ data }: any) => {
        const id = randomUUID();
        const r = {
          id,
          organizationId: data.organizationId,
          driverId: data.driverId ?? null,
          code: data.code,
          name: data.name,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        routes.set(id, r);
        for (const s of data.stops?.create ?? []) {
          const sid = randomUUID();
          routeStops.set(sid, {
            id: sid,
            routeId: id,
            geofenceRadiusMeters: 50,
            scheduledTime: null,
            createdAt: new Date(),
            ...s,
          });
        }
        return hydrateRoute(r);
      },
      update: async ({ where, data }: any) => {
        const r = routes.get(where.id);
        if (!r) return null;
        if (data.name !== undefined) r.name = data.name;
        if (data.isActive !== undefined) r.isActive = data.isActive;
        r.updatedAt = new Date();
        if (data.stops?.deleteMany !== undefined) {
          for (const [sid, s] of routeStops.entries()) {
            if (s.routeId === r.id) routeStops.delete(sid);
          }
        }
        for (const s of data.stops?.create ?? []) {
          const sid = randomUUID();
          routeStops.set(sid, { id: sid, routeId: r.id, createdAt: new Date(), ...s });
        }
        return hydrateRoute(r);
      },
      findFirst: async ({ where }: any) => {
        const found = Array.from(routes.values()).find(
          (r) =>
            r.id === where.id &&
            r.organizationId === where.organizationId &&
            (where.isActive === undefined || r.isActive === where.isActive),
        );
        return found ? hydrateRoute(found) : null;
      },
      findMany: async ({ where }: any) =>
        Array.from(routes.values())
          .filter(
            (r) =>
              (!where?.organizationId || r.organizationId === where.organizationId) &&
              (where?.isActive === undefined || r.isActive === where.isActive),
          )
          .map(hydrateRoute),
    },
    routeStop: {
      create: async ({ data }: any) => {
        const sid = randomUUID();
        const stop = { id: sid, createdAt: new Date(), ...data };
        routeStops.set(sid, stop);
        return stop;
      },
      deleteMany: async ({ where }: any) => {
        let count = 0;
        for (const [sid, s] of routeStops.entries()) {
          if (!where?.routeId || s.routeId === where.routeId) {
            routeStops.delete(sid);
            count++;
          }
        }
        return { count };
      },
      update: async ({ where, data }: any) => {
        const s = routeStops.get(where.id);
        if (!s) return null;
        Object.assign(s, data);
        return s;
      },
    },
    schedule: {
      create: async ({ data }: any) => {
        const s = { id: randomUUID(), isActive: true, createdAt: new Date(), updatedAt: new Date(), ...data };
        schedules.set(s.id, s);
        return s;
      },
      findMany: async ({ where }: any) =>
        Array.from(schedules.values())
          .filter((s) => !where?.organizationId || s.organizationId === where.organizationId)
          .map((s) => ({ ...s, route: routes.get(s.routeId) })),
    },
    journey: {
      create: async ({ data }: any) => {
        const id = randomUUID();
        const { passengers, ...rest } = data;
        const j = { id, startedAt: null, completedAt: null, cancelledAt: null, createdAt: new Date(), updatedAt: new Date(), ...rest };
        journeys.set(id, j);
        for (const p of passengers?.create ?? []) {
          journeyPassengers.push({ id: randomUUID(), journeyId: id, createdAt: new Date(), ...p });
        }
        return hydrateJourney(j);
      },
      findFirst: async ({ where }: any) => {
        const j = Array.from(journeys.values()).find(
          (x) => x.id === where.id && x.organizationId === where.organizationId,
        );
        return j ? hydrateJourney(j) : null;
      },
      findMany: async ({ where }: any) =>
        Array.from(journeys.values())
          .filter(
            (j) =>
              (!where?.organizationId || j.organizationId === where.organizationId) &&
              (!where?.driverId || j.driverId === where.driverId) &&
              (!where?.status?.in || where.status.in.includes(j.status)),
          )
          .map(hydrateJourney),
      count: async ({ where }: any) =>
        Array.from(journeys.values()).filter(
          (j) =>
            (!where?.organizationId || j.organizationId === where.organizationId) &&
            (!where?.status || j.status === where.status),
        ).length,
      update: async ({ where, data }: any) => {
        const j = journeys.get(where.id);
        Object.assign(j, data, { updatedAt: new Date() });
        return hydrateJourney(j);
      },
    },
    journeyPassenger: {
      findFirst: async ({ where }: any) => {
        const p = journeyPassengers.find((x) => {
          const j = journeys.get(x.journeyId);
          return (
            x.organizationId === where.organizationId &&
            x.childId === where.childId &&
            j &&
            (!where.journey?.status?.in || where.journey.status.in.includes(j.status))
          );
        });
        if (!p) return null;
        return { ...p, journey: hydrateJourney(journeys.get(p.journeyId)) };
      },
    },
    locationSample: {
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), createdAt: new Date(), ...data };
        locationSamples.push(rec);
        return rec;
      },
    },
    pickupDropEvent: {
      findUnique: async ({ where }: any) => {
        const k = where.journeyId_idempotencyKey;
        return (
          pickupDropEvents.find(
            (e) => e.journeyId === k.journeyId && e.idempotencyKey === k.idempotencyKey,
          ) ?? null
        );
      },
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), createdAt: new Date(), ...data };
        pickupDropEvents.push(rec);
        return rec;
      },
    },
    incident: {
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), resolutionNotes: null, resolvedByUserId: null, resolvedAt: null, createdAt: new Date(), updatedAt: new Date(), ...data };
        incidents.set(rec.id, rec);
        return rec;
      },
      findFirst: async ({ where }: any) =>
        Array.from(incidents.values()).find(
          (i) => i.id === where.id && i.organizationId === where.organizationId,
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(incidents.values()).filter(
          (i) => !where?.organizationId || i.organizationId === where.organizationId,
        ),
      update: async ({ where, data }: any) => {
        const i = incidents.get(where.id);
        Object.assign(i, data, { updatedAt: new Date() });
        return i;
      },
    },
    deviceToken: {
      findUnique: async ({ where }: any) => deviceTokens.get(where.token) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const existing = deviceTokens.get(where.token);
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const rec = { id: randomUUID(), isActive: true, createdAt: new Date(), updatedAt: new Date(), ...create };
        deviceTokens.set(rec.token, rec);
        return rec;
      },
    },
    notification: {
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), readAt: null, createdAt: new Date(), ...data };
        notifications.unshift(rec);
        return rec;
      },
      findMany: async ({ where, take }: any) =>
        notifications
          .filter(
            (n) =>
              n.organizationId === where.organizationId &&
              n.userId === where.userId,
          )
          .slice(0, take ?? 30),
    },
    notificationDelivery: {
      count: async ({ where }: any) =>
        notificationDeliveries.filter((d) => !where?.status || d.status === where.status).length,
    },
    driverRosterLink: {
      upsert: async ({ where, create, update }: any) => {
        const k = where.organizationId_childId_driverId;
        const existing = Array.from(driverRosterLinks.values()).find(
          (l) =>
            l.organizationId === k.organizationId &&
            l.childId === k.childId &&
            l.driverId === k.driverId,
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing, driver: drivers.get(existing.driverId) };
        }
        const rec = {
          id: randomUUID(),
          status: 'PENDING_DRIVER_ACCEPT',
          routeId: null,
          pickupStopId: null,
          dropStopId: null,
          acceptedAt: null,
          revokedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...create,
        };
        driverRosterLinks.set(rec.id, rec);
        return { ...rec, driver: drivers.get(rec.driverId) };
      },
      findFirst: async ({ where }: any) => {
        const rec = Array.from(driverRosterLinks.values()).find(
          (l) =>
            (!where.id || l.id === where.id) &&
            (!where.organizationId || l.organizationId === where.organizationId) &&
            (!where.parentUserId || l.parentUserId === where.parentUserId) &&
            (!where.childId || l.childId === where.childId) &&
            (!where.routeId || l.routeId === where.routeId) &&
            (!where.studentIdCardCode || l.studentIdCardCode === where.studentIdCardCode) &&
            (!where.status || l.status === where.status),
        );
        if (!rec) return null;
        return { ...rec, driver: drivers.get(rec.driverId) };
      },
      findMany: async ({ where }: any) =>
        Array.from(driverRosterLinks.values()).filter(
          (l) =>
            (!where?.organizationId || l.organizationId === where.organizationId) &&
            (!where?.routeId || l.routeId === where.routeId) &&
            (!where?.status || l.status === where.status),
        ),
      update: async ({ where, data }: any) => {
        const rec = driverRosterLinks.get(where.id);
        Object.assign(rec, data, { updatedAt: new Date() });
        return { ...rec, driver: drivers.get(rec.driverId) };
      },
    },
    recurringRide: {
      create: async ({ data }: any) => {
        const rec = {
          id: randomUUID(),
          status: 'ACTIVE',
          latestLatitude: null,
          latestLongitude: null,
          latestSpeedKmh: null,
          etaSecondsToNextStop: null,
          countdownActive: false,
          latestLocationAt: null,
          startedAt: new Date(),
          completedAt: null,
          updatedAt: new Date(),
          ...data,
        };
        recurringRides.set(rec.id, rec);
        return {
          ...rec,
          events: recurringRideEvents.filter((e) => e.rideId === rec.id),
        };
      },
      findFirst: async ({ where }: any) => {
        const rec = Array.from(recurringRides.values()).find(
          (r) =>
            (!where.id || r.id === where.id) &&
            (!where.organizationId || r.organizationId === where.organizationId) &&
            (!where.routeId || r.routeId === where.routeId) &&
            (!where.status || r.status === where.status),
        );
        if (!rec) return null;
        return {
          ...rec,
          events: recurringRideEvents.filter((e) => e.rideId === rec.id),
        };
      },
      findMany: async ({ where }: any) =>
        Array.from(recurringRides.values())
          .filter(
            (r) =>
              (!where?.organizationId || r.organizationId === where.organizationId) &&
              (!where?.status || r.status === where.status),
          )
          .map((r) => ({
            ...r,
            route: routes.get(r.routeId) ? hydrateRoute(routes.get(r.routeId)) : null,
            driver: drivers.get(r.driverId)
              ? { ...drivers.get(r.driverId), user: users.get(drivers.get(r.driverId).userId) }
              : null,
          })),
      count: async ({ where }: any) =>
        Array.from(recurringRides.values()).filter(
          (r) =>
            (!where?.organizationId || r.organizationId === where.organizationId) &&
            (!where?.status || r.status === where.status),
        ).length,
      update: async ({ where, data }: any) => {
        const rec = recurringRides.get(where.id);
        Object.assign(rec, data, { updatedAt: new Date() });
        return {
          ...rec,
          events: recurringRideEvents.filter((e) => e.rideId === rec.id),
        };
      },
    },
    recurringRideEvent: {
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), recordedAt: new Date(), ...data };
        recurringRideEvents.push(rec);
        return rec;
      },
    },
    driverTripSummary: {
      upsert: async ({ where, update, create }: any) => {
        const existing = Array.from(driverTripSummaries.values()).find(
          (s) => s.recurringRideId === where.recurringRideId,
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const rec = { id: randomUUID(), createdAt: new Date(), ...create };
        driverTripSummaries.set(rec.id, rec);
        return rec;
      },
      findMany: async ({ where, include }: any) =>
        Array.from(driverTripSummaries.values())
          .filter(
            (s) =>
              (!where?.organizationId || s.organizationId === where.organizationId) &&
              (!where?.driverId || s.driverId === where.driverId) &&
              (!where?.startedAt?.gte ||
                new Date(s.startedAt).getTime() >=
                  new Date(where.startedAt.gte).getTime()) &&
              (!where?.startedAt?.lt ||
                new Date(s.startedAt).getTime() <
                  new Date(where.startedAt.lt).getTime()),
          )
          .sort(
            (a, b) =>
              new Date(b.completedAt).getTime() -
              new Date(a.completedAt).getTime(),
          )
          .map((s) => ({
            ...s,
            ...(include?.driver
              ? {
                  driver: drivers.get(s.driverId)
                    ? {
                        ...drivers.get(s.driverId),
                        user: users.get(drivers.get(s.driverId).userId) ?? null,
                      }
                    : null,
                }
              : {}),
          })),
    },
    manualConfirmationRequest: {
      create: async ({ data }: any) => {
        const rec = {
          id: randomUUID(),
          status: 'PENDING',
          respondedAt: null,
          createdAt: new Date(),
          ...data,
        };
        manualConfirmationRequests.set(rec.id, rec);
        return rec;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const r of manualConfirmationRequests.values()) {
          if (
            (!where.organizationId || r.organizationId === where.organizationId) &&
            (!where.rideId || r.rideId === where.rideId) &&
            (!where.childId || r.childId === where.childId) &&
            (!where.eventType || r.eventType === where.eventType) &&
            (!where.status || r.status === where.status)
          ) {
            Object.assign(r, data);
            count++;
          }
        }
        return { count };
      },
      findFirst: async ({ where, include }: any) => {
        const found = Array.from(manualConfirmationRequests.values()).find(
          (r) =>
            (!where.id || r.id === where.id) &&
            (!where.organizationId || r.organizationId === where.organizationId) &&
            (!where.parentUserId || r.parentUserId === where.parentUserId),
        );
        if (!found) return null;
        return {
          ...found,
          ...(include?.child ? { child: children.get(found.childId) ?? null } : {}),
          ...(include?.driver ? { driver: drivers.get(found.driverId) ?? null } : {}),
        };
      },
      findMany: async ({ where, include }: any) =>
        Array.from(manualConfirmationRequests.values())
          .filter(
            (r) =>
              (!where.organizationId || r.organizationId === where.organizationId) &&
              (!where.rideId || r.rideId === where.rideId) &&
              (!where.driverId || r.driverId === where.driverId) &&
              (!where.parentUserId || r.parentUserId === where.parentUserId) &&
              (!where.status || r.status === where.status),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((r) => ({
            ...r,
            ...(include?.child ? { child: children.get(r.childId) ?? null } : {}),
            ...(include?.driver ? { driver: drivers.get(r.driverId) ?? null } : {}),
          })),
      update: async ({ where, data }: any) => {
        const rec = manualConfirmationRequests.get(where.id);
        Object.assign(rec, data);
        return rec;
      },
      count: async ({ where }: any) =>
        Array.from(manualConfirmationRequests.values()).filter(
          (r) =>
            (!where?.organizationId || r.organizationId === where.organizationId) &&
            (!where?.status || r.status === where.status),
        ).length,
    },
    referral: {
      create: async ({ data }: any) => {
        const rec = {
          id: randomUUID(),
          status: 'WAITING_FOR_SUBSCRIPTION',
          pointsAwarded: 0,
          subscribedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        referrals.set(rec.id, rec);
        return rec;
      },
      findFirst: async ({ where }: any) =>
        Array.from(referrals.values()).find(
          (r) =>
            (!where.id || r.id === where.id) &&
            (!where.organizationId || r.organizationId === where.organizationId) &&
            (!where.referrerUserId || r.referrerUserId === where.referrerUserId),
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(referrals.values())
          .filter(
            (r) =>
              (!where?.organizationId || r.organizationId === where.organizationId) &&
              (!where?.referrerUserId || r.referrerUserId === where.referrerUserId),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      update: async ({ where, data }: any) => {
        const rec = referrals.get(where.id);
        Object.assign(rec, data, { updatedAt: new Date() });
        return rec;
      },
    },
    referralCode: {
      upsert: async ({ where, create, update }: any) => {
        const existing = Array.from(referralCodes.values()).find(
          (c) => c.ownerUserId === where.ownerUserId,
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const rec = { id: randomUUID(), createdAt: new Date(), ...create };
        referralCodes.set(rec.id, rec);
        return rec;
      },
    },
    rewardPointsLedger: {
      findMany: async ({ where }: any) =>
        rewardPointsLedger.filter((e) => !where?.userId || e.userId === where.userId),
      upsert: async ({ where, create }: any) => {
        const existing = rewardPointsLedger.find(
          (e) => e.idempotencyKey === where.idempotencyKey,
        );
        if (existing) return existing;
        const rec = { id: randomUUID(), createdAt: new Date(), ...create };
        rewardPointsLedger.push(rec);
        return rec;
      },
    },
    parentDriverLink: {
      upsert: async ({ where, create, update }: any) => {
        const k = where.parentUserId_driverId;
        const existing = Array.from(parentDriverLinks.values()).find(
          (l) => l.parentUserId === k.parentUserId && l.driverId === k.driverId,
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const rec = { id: randomUUID(), requestedAt: new Date(), createdAt: new Date(), updatedAt: new Date(), ...create };
        parentDriverLinks.set(rec.id, rec);
        return rec;
      },
    },
    driverCoinSettings: {
      findUnique: async ({ where }: any) =>
        Array.from(driverCoinSettings.values()).find(
          (s) => s.organizationId === where.organizationId,
        ) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const existing = Array.from(driverCoinSettings.values()).find(
          (s) => s.organizationId === where.organizationId,
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const rec = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...create };
        driverCoinSettings.set(rec.id, rec);
        return rec;
      },
    },
    driverCoinAssignmentSnapshot: {
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), createdAt: new Date(), ...data };
        driverCoinAssignmentSnapshots.push(rec);
        return rec;
      },
      findMany: async ({ where }: any = {}) =>
        driverCoinAssignmentSnapshots.filter(
          (s) =>
            (!where?.organizationId || s.organizationId === where.organizationId) &&
            (!where?.driverChildAssignmentId ||
              s.driverChildAssignmentId === where.driverChildAssignmentId),
        ),
    },
    driverChildAssignment: {
      findUnique: async ({ where }: any) => {
        const k = where.driverId_childId;
        return Array.from(driverChildAssignments.values()).find(
          (a) => a.driverId === k.driverId && a.childId === k.childId,
        ) ?? null;
      },
      upsert: async ({ where, create, update }: any) => {
        const k = where.driverId_childId;
        const existing = Array.from(driverChildAssignments.values()).find(
          (a) => a.driverId === k.driverId && a.childId === k.childId,
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const rec = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...create };
        driverChildAssignments.set(rec.id, rec);
        return rec;
      },
    },
    childRouteAssignment: {
      upsert: async ({ where, create, update }: any) => {
        const k = where.driverChildAssignmentId_direction_validFrom;
        const existing = Array.from(childRouteAssignments.values()).find(
          (a) =>
            a.driverChildAssignmentId === k.driverChildAssignmentId &&
            a.direction === k.direction &&
            a.validFrom?.getTime?.() === k.validFrom?.getTime?.(),
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const rec = { id: randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...create };
        childRouteAssignments.set(rec.id, rec);
        return rec;
      },
    },
    directRide: {
      create: async ({ data }: any) => {
        const rec = {
          id: randomUUID(),
          status: 'REQUESTED',
          driverId: null,
          driverUserId: null,
          driverName: null,
          autoRegistration: null,
          failedPickupAttempts: 0,
          failedHandoverAttempts: 0,
          pickupConfirmedAt: null,
          handoverConfirmedAt: null,
          completedAt: null,
          declinedByDriverIds: [],
          latestLatitude: null,
          latestLongitude: null,
          latestAccuracyMeters: null,
          latestLocationAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        directRides.set(rec.id, rec);
        return rec;
      },
      findFirst: async ({ where }: any) =>
        Array.from(directRides.values()).find(
          (r) =>
            (!where.id || r.id === where.id) &&
            (!where.organizationId || r.organizationId === where.organizationId),
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(directRides.values())
          .filter((r) => {
            if (where?.organizationId && r.organizationId !== where.organizationId) return false;
            if (where?.parentUserId && r.parentUserId !== where.parentUserId) return false;
            if (where?.status?.notIn && where.status.notIn.includes(r.status)) return false;
            return true;
          })
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      count: async ({ where }: any) =>
        Array.from(directRides.values()).filter(
          (r) =>
            (!where?.organizationId || r.organizationId === where.organizationId) &&
            (!where?.status?.notIn || !where.status.notIn.includes(r.status)),
        ).length,
      update: async ({ where, data }: any) => {
        const rec = directRides.get(where.id);
        Object.assign(rec, data, { updatedAt: new Date() });
        return rec;
      },
    },
    supportTicket: {
      create: async ({ data }: any) => {
        const rec = {
          id: randomUUID(),
          assignedToUserId: null,
          journeyId: null,
          priority: 'NORMAL',
          status: 'OPEN',
          resolvedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        supportTickets.set(rec.id, rec);
        return rec;
      },
      findFirst: async ({ where }: any) => {
        const t = Array.from(supportTickets.values()).find(
          (x) =>
            (!where?.id || x.id === where.id) &&
            (!where?.organizationId || x.organizationId === where.organizationId),
        );
        if (!t) return null;
        const creator = users.get(t.createdByUserId);
        const creatorMemberships = Array.from(memberships.values()).filter(
          (m) => m.userId === t.createdByUserId && m.organizationId === t.organizationId,
        );
        const assignee = t.assignedToUserId ? users.get(t.assignedToUserId) : null;
        const journey = t.journeyId ? hydrateJourney(journeys.get(t.journeyId)) : null;
        const msgs = Array.from(supportTicketMessages.values())
          .filter((m) => m.ticketId === t.id)
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
          .map((m) => {
            const sender = users.get(m.senderUserId);
            const senderMemberships = Array.from(memberships.values()).filter(
              (mb) => mb.userId === m.senderUserId && mb.organizationId === t.organizationId,
            );
            return {
              ...m,
              sender: sender ? { ...sender, memberships: senderMemberships } : { id: m.senderUserId, displayName: 'User', memberships: [] },
            };
          });
        return {
          ...t,
          createdBy: creator ? { ...creator, memberships: creatorMemberships } : { id: t.createdByUserId, displayName: 'User', memberships: [] },
          assignedTo: assignee ? { id: assignee.id, displayName: assignee.displayName } : null,
          journey,
          messages: msgs,
        };
      },
      findMany: async ({ where }: any) =>
        Array.from(supportTickets.values())
          .filter(
            (t) =>
              (!where?.organizationId || t.organizationId === where.organizationId) &&
              (!where?.createdByUserId || t.createdByUserId === where.createdByUserId) &&
              (!where?.status || t.status === where.status) &&
              (!where?.priority || t.priority === where.priority) &&
              (!where?.category || t.category === where.category) &&
              (!where?.assignedToUserId || t.assignedToUserId === where.assignedToUserId),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((t) => {
            const creator = users.get(t.createdByUserId);
            const creatorMemberships = Array.from(memberships.values()).filter(
              (m) => m.userId === t.createdByUserId && m.organizationId === t.organizationId,
            );
            const assignee = t.assignedToUserId ? users.get(t.assignedToUserId) : null;
            const journey = t.journeyId ? hydrateJourney(journeys.get(t.journeyId)) : null;
            const msgCount = Array.from(supportTicketMessages.values()).filter(
              (m) => m.ticketId === t.id,
            ).length;
            return {
              ...t,
              createdBy: creator ? { ...creator, memberships: creatorMemberships } : { id: t.createdByUserId, displayName: 'User', memberships: [] },
              assignedTo: assignee ? { id: assignee.id, displayName: assignee.displayName } : null,
              journey,
              _count: { messages: msgCount },
            };
          }),
      update: async ({ where, data }: any) => {
        const t = supportTickets.get(where.id);
        if (!t) return null;
        Object.assign(t, data, { updatedAt: new Date() });
        return t;
      },
    },
    supportTicketMessage: {
      create: async ({ data }: any) => {
        const rec = { id: randomUUID(), attachmentObjectKey: null, createdAt: new Date(), ...data };
        supportTicketMessages.set(rec.id, rec);
        return rec;
      },
    },
    organizationIntegration: {
      findMany: async ({ where }: any) =>
        Array.from(organizationIntegrations.values()).filter(
          (i) => !where?.organizationId || i.organizationId === where.organizationId,
        ),
      findUnique: async ({ where }: any) => {
        const k = where.organizationId_category;
        if (k) {
          return (
            Array.from(organizationIntegrations.values()).find(
              (i) => i.organizationId === k.organizationId && i.category === k.category,
            ) ?? null
          );
        }
        return organizationIntegrations.get(where.id) ?? null;
      },
      upsert: async ({ where, create, update }: any) => {
        const k = where.organizationId_category;
        const existing = Array.from(organizationIntegrations.values()).find(
          (i) => i.organizationId === k.organizationId && i.category === k.category,
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const rec = {
          id: randomUUID(),
          mode: 'SANDBOX',
          isEnabled: false,
          config: {},
          secretsEncrypted: null,
          updatedByUserId: null,
          lastTestedAt: null,
          lastTestStatus: null,
          lastTestMessage: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...create,
        };
        organizationIntegrations.set(rec.id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const existing = organizationIntegrations.get(where.id);
        if (!existing) return null;
        Object.assign(existing, data, { updatedAt: new Date() });
        return existing;
      },
    },
    $queryRaw: async () => [{ ok: 1 }],
  };
  store.$transaction = async (callback: (tx: any) => Promise<any>) => callback(store);
  return store;
}
