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

  // Seed synthetic operator network & accounts (Parents + Auto Drivers only)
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
  ) {
    const u = {
      id,
      displayName,
      emailEncrypted: crypto.encryptField(email),
      emailBlindIndex: crypto.computeBlindIndex(email),
      phoneEncrypted: null,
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
    driverUserId,
    'driver1@kidt-auto.example',
    'Ramesh Kumar (Auto Driver)',
    OrganizationRole.DRIVER,
    'ChangeMe!SyntheticDriver2026',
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

  return {
    organization: {
      findUnique: async ({ where }: any) => orgs.get(where.id) ?? null,
    },
    user: {
      findUnique: async ({ where }: any) => {
        const u = Array.from(users.values()).find(
          (x) =>
            (where.id && x.id === where.id) ||
            (where.emailBlindIndex && x.emailBlindIndex === where.emailBlindIndex),
        );
        if (!u) return null;
        return {
          ...u,
          memberships: Array.from(memberships.values())
            .filter((m) => m.userId === u.id && m.status === 'ACTIVE')
            .map((m) => ({ ...m, organization: orgs.get(m.organizationId) })),
        };
      },
    },
    organizationMembership: {
      findMany: async ({ where }: any) =>
        Array.from(memberships.values())
          .filter((m) => !where?.organizationId || m.organizationId === where.organizationId)
          .map((m) => ({ ...m, user: users.get(m.userId) })),
      findFirst: async ({ where }: any) =>
        Array.from(memberships.values()).find(
          (m) =>
            (!where.organizationId || m.organizationId === where.organizationId) &&
            (!where.userId || m.userId === where.userId) &&
            (!where.status || m.status === where.status),
        ) ?? null,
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
        const r = { id, organizationId: data.organizationId, code: data.code, name: data.name, isActive: true, createdAt: new Date(), updatedAt: new Date() };
        routes.set(id, r);
        for (const s of data.stops?.create ?? []) {
          const sid = randomUUID();
          routeStops.set(sid, { id: sid, routeId: id, createdAt: new Date(), ...s });
        }
        return hydrateRoute(r);
      },
      findFirst: async ({ where }: any) =>
        Array.from(routes.values()).find(
          (r) =>
            r.id === where.id &&
            r.organizationId === where.organizationId &&
            (where.isActive === undefined || r.isActive === where.isActive),
        ) ?? null,
      findMany: async ({ where }: any) =>
        Array.from(routes.values())
          .filter((r) => !where?.organizationId || r.organizationId === where.organizationId)
          .map(hydrateRoute),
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
  };
}
