/**
 * Kid T — Synthetic Seed Data (Development / Testing Only)
 *
 * Uses clearly synthetic Parent + Auto Driver network data.
 * Never use real child, parent, or driver records in seed scripts.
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
    where: { slug: 'kid-t-auto-network' },
    update: {},
    create: {
      slug: 'kid-t-auto-network',
      name: 'Kid T Auto Network (Synthetic)',
      timezone: 'Asia/Kolkata',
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
      email: 'admin@kidt-auto.example',
      displayName: 'Kid T Ops Admin',
      role: OrganizationRole.ORG_ADMIN,
      password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!SyntheticAdmin2026',
    },
    {
      key: 'coordinator',
      email: 'coordinator@kidt-auto.example',
      displayName: 'Kid T Ride Coordinator',
      role: OrganizationRole.TRANSPORT_COORDINATOR,
      password:
        process.env.SEED_COORDINATOR_PASSWORD || 'ChangeMe!SyntheticCoord2026',
    },
    {
      key: 'safety',
      email: 'safety@kidt-auto.example',
      displayName: 'Kid T Safety Reviewer',
      role: OrganizationRole.SAFETY_REVIEWER,
      password:
        process.env.SEED_SAFETY_PASSWORD || 'ChangeMe!SyntheticSafety2026',
    },
    {
      key: 'driver',
      email: 'driver1@kidt-auto.example',
      displayName: 'Ramesh Kumar (Auto Driver)',
      role: OrganizationRole.DRIVER,
      password:
        process.env.SEED_DRIVER_PASSWORD || 'ChangeMe!SyntheticDriver2026',
    },
    {
      key: 'guardian',
      email: 'parent1@kidt-auto.example',
      displayName: 'Priya Sharma (Parent)',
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

  // Synthetic child + verified parent link
  const child = await prisma.child.upsert({
    where: {
      organizationId_displayCode: {
        organizationId: org.id,
        displayCode: 'KID-001',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      displayCode: 'KID-001',
      fullNameEncrypted: crypto.encryptField('Aarav Sharma (Synthetic)'),
      gradeOrGroup: 'North Zone Pickup',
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
      proofReference: 'private://org/kid-t-auto-network/consent/syn-001.pdf',
      verifiedByUserId: usersByKey.get('admin')!,
      verifiedAt: new Date(),
    },
  });

  // Synthetic approved auto driver + approved auto + route + stops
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
        registrationNumber: 'KA-01-AU-1234',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      registrationNumber: 'KA-01-AU-1234',
      capacity: 4,
      status: VehicleStatus.APPROVED,
    },
  });

  const route = await prisma.route.upsert({
    where: {
      organizationId_code: {
        organizationId: org.id,
        code: 'RT-101',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      code: 'RT-101',
      name: 'North Zone Morning Auto Ride (Synthetic)',
    },
  });

  await prisma.routeStop.upsert({
    where: { routeId_sequence: { routeId: route.id, sequence: 1 } },
    update: {},
    create: {
      organizationId: org.id,
      routeId: route.id,
      sequence: 1,
      name: 'Home Pickup — Green Park Gate',
      latitude: 12.9716,
      longitude: 77.5946,
    },
  });

  await prisma.routeStop.upsert({
    where: { routeId_sequence: { routeId: route.id, sequence: 2 } },
    update: {},
    create: {
      organizationId: org.id,
      routeId: route.id,
      sequence: 2,
      name: 'Drop Point — Main Road Junction',
      latitude: 12.9816,
      longitude: 77.6046,
    },
  });

  console.log(
    `Seeded synthetic auto network "${org.slug}" with ${syntheticUsers.length} users, child, verified parent, auto driver, auto, and route.`,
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
