import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AuthenticatedPrincipal,
  IntegrationCategory,
  OrganizationRole,
  Permission,
  ROLE_PERMISSIONS,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { PermissionsGuard } from '../src/modules/auth/guards/permissions.guard';
import { DeveloperService } from '../src/modules/developer/developer.service';

describe('Developer Section — RBAC, Encrypted Secrets, and Integration Controls', () => {
  it('allows ORG_ADMIN to manage developer integrations and blocks SUPPORT_AGENT / TRANSPORT_COORDINATOR', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Permission.DEVELOPER_MANAGE]),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    const adminPrincipal: AuthenticatedPrincipal = {
      userId: 'u-admin',
      organizationId: 'org-1',
      role: OrganizationRole.ORG_ADMIN,
      sessionId: 's-1',
      permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
    };
    expect(
      guard.canActivate({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ principal: adminPrincipal }) }),
      } as any),
    ).toBe(true);

    for (const restrictedRole of [
      OrganizationRole.SUPPORT_AGENT,
      OrganizationRole.TRANSPORT_COORDINATOR,
      OrganizationRole.SAFETY_REVIEWER,
    ]) {
      const principal: AuthenticatedPrincipal = {
        userId: `u-${restrictedRole}`,
        organizationId: 'org-1',
        role: restrictedRole,
        sessionId: 's-2',
        permissions: ROLE_PERMISSIONS[restrictedRole],
      };
      expect(() =>
        guard.canActivate({
          getHandler: () => ({}),
          getClass: () => ({}),
          switchToHttp: () => ({ getRequest: () => ({ principal }) }),
        } as any),
      ).toThrow(ForbiddenException);
    }
  });

  it('encrypts secrets at rest, masks returned secrets, preserves secrets on partial updates, and validates tests', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const auth = new AuthService(prisma, crypto, audit);
    const dev = new DeveloperService(prisma, crypto, audit);

    const adminLogin = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const adminPrincipal = await auth.verifyAccessToken(adminLogin.accessToken);

    // 1. Save Payment integration with secret
    const savedPayment = await dev.upsertIntegration(
      adminPrincipal,
      IntegrationCategory.PAYMENT,
      {
        provider: 'RAZORPAY',
        mode: 'LIVE',
        isEnabled: true,
        config: {
          publicKey: 'rzp_live_1234567890',
          currency: 'INR',
          parentSubscriptionInr: 29,
          driverRewardInr: 11,
        },
        secrets: {
          secretKey: 'super_secret_rzp_key_9999',
        },
      },
      '127.0.0.1',
    );

    expect(savedPayment.isEnabled).toBe(true);
    expect(savedPayment.mode).toBe('LIVE');
    expect(savedPayment.secretStatus.secretKey.configured).toBe(true);
    expect(savedPayment.secretStatus.secretKey.masked).not.toContain('super_secret');
    expect(JSON.stringify(savedPayment)).not.toContain('super_secret_rzp_key_9999');

    // 2. Partial update without re-entering secret preserves existing encrypted secret
    const updatedPayment = await dev.upsertIntegration(
      adminPrincipal,
      IntegrationCategory.PAYMENT,
      {
        provider: 'RAZORPAY',
        mode: 'LIVE',
        isEnabled: true,
        config: {
          publicKey: 'rzp_live_1234567890',
          currency: 'INR',
          parentSubscriptionInr: 35,
          driverRewardInr: 12,
        },
      },
    );
    expect(updatedPayment.secretStatus.secretKey.configured).toBe(true);
    expect(updatedPayment.config.parentSubscriptionInr).toBe(35);

    // 3. Test validation passes for valid Razorpay config
    const testRes = await dev.testIntegration(
      adminPrincipal,
      IntegrationCategory.PAYMENT,
      { pingTarget: false },
    );
    expect(testRes.status).toBe('PASSED');

    // 4. Maps integration enforces active-ride-only GPS invariant even if false is sent
    const savedMaps = await dev.upsertIntegration(
      adminPrincipal,
      IntegrationCategory.MAPS,
      {
        provider: 'OPENSTREETMAP',
        mode: 'LIVE',
        isEnabled: true,
        config: {
          enforceActiveRideOnlyGps: false,
          pollingIntervalSeconds: 8,
        },
      },
    );
    expect(savedMaps.config.enforceActiveRideOnlyGps).toBe(true);
    const mapClientCfg = await dev.getClientMapConfig(adminPrincipal);
    expect(mapClientCfg.provider).toBe('OPENSTREETMAP');
    expect(mapClientCfg.enforceActiveRideOnlyGps).toBe(true);
  });
});
