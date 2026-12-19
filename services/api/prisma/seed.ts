/**
 * Kid T — Synthetic Seed Data (Development / Testing Only)
 *
 * Uses clearly synthetic organizations, staff, drivers, guardians, children,
 * vehicles, routes, and a planned journey. Never use real personal data.
 */
import {
  DriverVerificationStatus,
  GuardianLinkStatus,
  OrganizationRole,
  PrismaClient,
  VehicleStatus,
} from '@prisma/client';
import { CryptoService } from '../src/common/crypto/crypto.service';

const prisma = new PrismaClient();

async function main() {
  const crypto = new CryptoService();

  const org = await prisma.organization.upsert({
    where: { slug: 'demo-school-alpha' },
    update: {},
    create: {
      slug: 'demo-school-alpha',
      name: 'Demo School Alpha (Synthetic)',
      timezone: 'UTC',
    },
  });

  const syntheticUsers: Array<{
    key: string;
    email: string;
    displayName: string;
    role: OrganizationRole;
    password: string;
  }> = [
    {
      key: 'admin',
      email: 'admin@demo-school-alpha.example',
      displayName: 'Synthetic Org Admin',
      role: OrganizationRole.ORG_ADMIN,
      password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!SyntheticAdmin2026',
    },
    {
      key: 'coordinator',
      email: 'coordinator@demo-school-alpha.example',
      displayName: 'Synthetic Transport Coordinator',
      role: OrganizationRole.TRANSPORT_COORDINATOR,
      password:
        process.env.SEED_COORDINATOR_PASSWORD || 'ChangeMe!SyntheticCoord2026',
    },
    {
      key: 'safety',
      email: 'safety@demo-school-alpha.example',
      displayName: 'Synthetic Safety Reviewer',
      role: OrganizationRole.SAFETY_REVIEWER,
      password:
        process.env.SEED_SAFETY_PASSWORD || 'ChangeMe!SyntheticSafety2026',
    },
    {
      key: 'driver',
      email: 'driver1@demo-school-alpha.example',
      displayName: 'Synthetic Driver 01',
      role: OrganizationRole.DRIVER,
      password:
        process.env.SEED_DRIVER_PASSWORD || 'ChangeMe!SyntheticDriver2026',
    },
    {
      key: 'guardian',
      email: 'guardian1@demo-school-alpha.example',
      displayName: 'Synthetic Guardian 01',
      role: OrganizationRole.GUARDIAN,
      password:
        process.env.SEED_GUARDIAN_PASSWORD || 'ChangeMe!SyntheticGuardian2026',
    },
  ];

  const usersByKey = new Map<string, string>();
  for (const item of syntheticUsers) {
    const emailBlindIndex = crypto.computeBlindIndex(item.email);
    const emailEncrypted = crypto.encryptField(item.email.trim().toLowerCase());
    const passwordHash = await crypto.hashPassword(item.password);

    const user = await prisma.user.upsert({
      where: { emailBlindIndex },
      update: {},
      create: {
        displayName: item.displayName,
        emailEncrypted,
        emailBlindIndex,
        passwordHash,
      },
    });
    usersByKey.set(item.key, user.id);

    await prisma.organizationMembership.upsert({
      where: {
        organizationId_userId: {
          organizationId: org.id,
          userId: user.id,
        },
      },
      update: {},
      create: {
        organizationId: org.id,
        userId: user.id,
        role: item.role,
      },
    });
  }

  // Synthetic child + verified guardian link
  const child = await prisma.child.upsert({
    where: {
      organizationId_displayCode: {
        organizationId: org.id,
        displayCode: 'SYN-CHILD-001',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      displayCode: 'SYN-CHILD-001',
      fullNameEncrypted: crypto.encryptField('Synthetic Student One'),
      gradeOrGroup: 'Grade 3A',
    },
  });

  await prisma.guardianChild.upsert({
    where: {
      organizationId_guardianUserId_childId: {
        organizationId: org.id,
        guardianUserId: usersByKey.get('guardian')!,
        childId: child.id,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      guardianUserId: usersByKey.get('guardian')!,
      childId: child.id,
      relationship: 'Parent',
      status: GuardianLinkStatus.VERIFIED,
      proofReference: 'private://org/demo-school-alpha/consent/syn-001.pdf',
      verifiedByUserId: usersByKey.get('admin')!,
      verifiedAt: new Date(),
    },
  });

  // Synthetic approved driver + approved vehicle + route + stops
  await prisma.driver.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: usersByKey.get('driver')!,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: usersByKey.get('driver')!,
      licenseNumberEncrypted: crypto.encryptField('SYN-DL-0001'),
      verificationStatus: DriverVerificationStatus.APPROVED,
    },
  });

  await prisma.vehicle.upsert({
    where: {
      organizationId_registrationNumber: {
        organizationId: org.id,
        registrationNumber: 'SYN-BUS-101',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      registrationNumber: 'SYN-BUS-101',
      capacity: 24,
      status: VehicleStatus.APPROVED,
    },
  });

  const route = await prisma.route.upsert({
    where: {
      organizationId_code: {
        organizationId: org.id,
        code: 'RT-NORTH-AM',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      code: 'RT-NORTH-AM',
      name: 'North Corridor Morning (Synthetic)',
    },
  });

  await prisma.routeStop.upsert({
    where: { routeId_sequence: { routeId: route.id, sequence: 1 } },
    update: {},
    create: {
      organizationId: org.id,
      routeId: route.id,
      sequence: 1,
      name: 'Synthetic Stop 1 — North Gate',
      latitude: 0.0,
      longitude: 0.0,
    },
  });

  await prisma.routeStop.upsert({
    where: { routeId_sequence: { routeId: route.id, sequence: 2 } },
    update: {},
    create: {
      organizationId: org.id,
      routeId: route.id,
      sequence: 2,
      name: 'Synthetic Stop 2 — Demo School Alpha',
      latitude: 0.01,
      longitude: 0.01,
    },
  });

  console.log(
    `Seeded synthetic org "${org.slug}" with ${syntheticUsers.length} users, child, verified guardian, driver, vehicle, and route.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
