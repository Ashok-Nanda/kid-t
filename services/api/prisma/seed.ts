/**
 * Kid T — Minimal Seed Accounts (Development / Testing Only)
 *
 * Seeds strictly:
 *  - 1 Organization (kid-t-auto-network)
 *  - 1 Admin   (admin@kidt-auto.example   / +919000000001)
 *  - 1 Support (support@kidt-auto.example / +919000000002)
 *  - 1 Driver  (driver1@kidt-auto.example / +919876543210)
 *  - 1 Parent  (parent1@kidt-auto.example / +919876500001) + 1 Child (KID-001)
 *
 * Common debug OTP for all mobile numbers in non-production: 130120
 */
import {
  DriverVerificationStatus,
  GuardianLinkStatus,
  OrganizationRole,
  PrismaClient,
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
      name: 'Kid T Auto Network',
      timezone: 'Asia/Kolkata',
    },
  });

  const seedUsers: Array<{
    key: 'admin' | 'support' | 'driver' | 'guardian';
    email: string;
    phone: string;
    displayName: string;
    role: OrganizationRole;
    password: string;
  }> = [
    {
      key: 'admin',
      email: 'admin@kidt-auto.example',
      phone: '+919000000001',
      displayName: 'Kid T Admin',
      role: OrganizationRole.ORG_ADMIN,
      password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!SyntheticAdmin2026',
    },
    {
      key: 'support',
      email: 'support@kidt-auto.example',
      phone: '+919000000002',
      displayName: 'Kid T Support',
      role: OrganizationRole.SUPPORT_AGENT,
      password:
        process.env.SEED_SUPPORT_PASSWORD || 'ChangeMe!SyntheticSupport2026',
    },
    {
      key: 'driver',
      email: 'driver1@kidt-auto.example',
      phone: '+919876543210',
      displayName: 'Ramesh Kumar',
      role: OrganizationRole.DRIVER,
      password: process.env.SEED_DRIVER_PASSWORD || 'ChangeMe!SyntheticDriver2026',
    },
    {
      key: 'guardian',
      email: 'parent1@kidt-auto.example',
      phone: '+919876500001',
      displayName: 'Priya Sharma',
      role: OrganizationRole.GUARDIAN,
      password:
        process.env.SEED_GUARDIAN_PASSWORD || 'ChangeMe!SyntheticGuardian2026',
    },
  ];

  const usersByKey = new Map<string, string>();
  for (const item of seedUsers) {
    const emailBlindIndex = crypto.computeBlindIndex(item.email);
    const emailEncrypted = crypto.encryptField(item.email.trim().toLowerCase());
    const phoneNormalized = item.phone.replace(/[\s-]/g, '').trim();
    const phoneBlindIndex = crypto.computeBlindIndex(phoneNormalized);
    const phoneEncrypted = crypto.encryptField(phoneNormalized);
    const passwordHash = await crypto.hashPassword(item.password);

    const user = await prisma.user.upsert({
      where: { emailBlindIndex },
      update: { phoneEncrypted, phoneBlindIndex },
      create: {
        displayName: item.displayName,
        emailEncrypted,
        emailBlindIndex,
        phoneEncrypted,
        phoneBlindIndex,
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

  // Driver account profile
  const driverPhone = '+919876543210';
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
      displayName: 'Ramesh Kumar',
      phoneEncrypted: crypto.encryptField(driverPhone),
      phoneBlindIndex: crypto.computeBlindIndex(driverPhone),
      licenseNumberEncrypted: crypto.encryptField('KA01-20190045128'),
      verificationStatus: DriverVerificationStatus.APPROVED,
    },
  });

  // Parent account profile + 1 child
  await prisma.parentProfile.upsert({
    where: { userId: usersByKey.get('guardian')! },
    update: {},
    create: {
      organizationId: org.id,
      userId: usersByKey.get('guardian')!,
      fullNameEncrypted: crypto.encryptField('Priya Sharma'),
      preferredLanguage: 'en',
    },
  });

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
      fullNameEncrypted: crypto.encryptField('Aarav Sharma'),
      studentCardStatus: 'NOT_ISSUED',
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
      verifiedByUserId: usersByKey.get('admin')!,
      verifiedAt: new Date(),
    },
  });

  console.log(
    'Seeded 1 org, 1 admin (+919000000001), 1 driver (+919876543210), 1 parent (+919876500001) with 1 child (KID-001).',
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
