import { createHmac } from 'node:crypto';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedPrincipal, OrganizationRole, ROLE_PERMISSIONS } from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import {
  POINTS_PER_FREE_MONTH,
  SubscriptionsService,
} from '../src/modules/subscriptions/subscriptions.service';

describe('SubscriptionsService (Razorpay ₹29/mo, Referral Free Month & Expiry Monitoring)', () => {
  const crypto = new CryptoService();

  const parentPrincipal: AuthenticatedPrincipal = {
    userId: 'parent-1',
    organizationId: 'org-1',
    role: OrganizationRole.GUARDIAN,
    sessionId: 'sess-1',
    permissions: ROLE_PERMISSIONS[OrganizationRole.GUARDIAN],
  };

  const adminPrincipal: AuthenticatedPrincipal = {
    userId: 'admin-1',
    organizationId: 'org-1',
    role: OrganizationRole.ORG_ADMIN,
    sessionId: 'sess-admin',
    permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
  };

  function buildHarness(initialPoints = 0) {
    const subs = new Map<string, any>();
    const txs = new Map<string, any>();
    const ledger: any[] = [];
    if (initialPoints > 0) {
      ledger.push({
        id: 'led-init',
        userId: 'parent-1',
        entryType: 'CREDIT',
        points: initialPoints,
        reason: 'Initial referral reward',
      });
    }
    const child = {
      id: 'child-1',
      organizationId: 'org-1',
      displayCode: 'KID-101',
      fullNameEncrypted: crypto.encryptField('Aarav Sharma'),
    };
    const guardianLinks = [
      {
        id: 'gl-1',
        organizationId: 'org-1',
        guardianUserId: 'parent-1',
        childId: 'child-1',
        status: 'VERIFIED',
        revokedAt: null,
        child,
      },
    ];

    const rosterLinks = [
      {
        id: 'rl-1',
        organizationId: 'org-1',
        parentUserId: 'parent-1',
        childId: 'child-1',
        status: 'ACCEPTED',
      },
    ];

    let seq = 1;
    const prismaMock: any = {
      organizationIntegration: {
        findUnique: jest.fn(async () => null),
      },
      driverRosterLink: {
        findFirst: jest.fn(async ({ where }: any) =>
          rosterLinks.find(
            (r) =>
              r.organizationId === where.organizationId &&
              r.parentUserId === where.parentUserId &&
              r.childId === where.childId &&
              (!where.status || r.status === where.status),
          ) ?? null,
        ),
        findMany: jest.fn(async ({ where }: any) =>
          rosterLinks.filter(
            (r) =>
              r.organizationId === where.organizationId &&
              r.parentUserId === where.parentUserId &&
              (!where.status || r.status === where.status),
          ),
        ),
      },
      guardianChild: {
        findFirst: jest.fn(async ({ where }: any) =>
          guardianLinks.find(
            (g) =>
              g.organizationId === where.organizationId &&
              g.guardianUserId === where.guardianUserId &&
              g.childId === where.childId,
          ) ?? null,
        ),
        findMany: jest.fn(async ({ where }: any) =>
          guardianLinks.filter(
            (g) =>
              g.organizationId === where.organizationId &&
              g.guardianUserId === where.guardianUserId,
          ),
        ),
      },
      rewardPointsLedger: {
        findMany: jest.fn(async ({ where }: any) =>
          ledger.filter((e) => e.userId === where.userId),
        ),
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `led-${seq++}`, createdAt: new Date(), ...data };
          ledger.push(row);
          return row;
        }),
      },
      parentSubscription: {
        findUnique: jest.fn(async ({ where }: any) => {
          const k = where.organizationId_childId;
          return subs.get(`${k.organizationId}:${k.childId}`) ?? null;
        }),
        findMany: jest.fn(async ({ where }: any) =>
          Array.from(subs.values())
            .filter(
              (s) =>
                s.organizationId === where.organizationId &&
                (!where.parentUserId || s.parentUserId === where.parentUserId),
            )
            .map((s) => ({
              ...s,
              child,
              parent: { id: 'parent-1', displayName: 'Priya Sharma' },
            })),
        ),
        upsert: jest.fn(async ({ where, update, create }: any) => {
          const k = where.organizationId_childId;
          const key = `${k.organizationId}:${k.childId}`;
          const existing = subs.get(key);
          const now = new Date();
          const row = existing
            ? { ...existing, ...update, updatedAt: now }
            : { id: `sub-${seq++}`, createdAt: now, updatedAt: now, ...create };
          subs.set(key, row);
          return row;
        }),
      },
      paymentTransaction: {
        create: jest.fn(async ({ data }: any) => {
          const now = new Date();
          const row = { id: `tx-${seq++}`, createdAt: now, updatedAt: now, ...data };
          txs.set(row.id, row);
          return row;
        }),
        findUnique: jest.fn(async ({ where }: any) => {
          for (const t of txs.values()) {
            if (
              (where.id && t.id === where.id) ||
              (where.razorpayOrderId && t.razorpayOrderId === where.razorpayOrderId)
            ) {
              return t;
            }
          }
          return null;
        }),
        findMany: jest.fn(async ({ where }: any) =>
          Array.from(txs.values())
            .filter(
              (t) =>
                t.organizationId === where.organizationId &&
                (!where.parentUserId || t.parentUserId === where.parentUserId),
            )
            .map((t) => ({
              ...t,
              child,
              parent: { id: 'parent-1', displayName: 'Priya Sharma' },
            })),
        ),
        update: jest.fn(async ({ where, data }: any) => {
          const row = txs.get(where.id);
          Object.assign(row, data, { updatedAt: new Date() });
          return row;
        }),
      },
    };

    const auditMock: any = { record: jest.fn(async () => undefined) };
    const service = new SubscriptionsService(prismaMock, crypto, auditMock);
    return { service, subs, txs, ledger, auditMock };
  }

  it('creates ₹29 Razorpay order, rejects invalid signature, and activates 30-day subscription on valid HMAC', async () => {
    const { service } = buildHarness();

    const order = await service.createRazorpayOrder(parentPrincipal, {
      childId: 'child-1',
      months: 1,
    });
    expect(order.amountInr).toBe(29);
    expect(order.amountPaise).toBe(2900);
    expect(order.currency).toBe('INR');
    expect(order.orderId).toContain('order_rzp_sandbox_');

    // Invalid signature must fail
    await expect(
      service.verifyRazorpayPayment(parentPrincipal, {
        razorpayOrderId: order.orderId,
        razorpayPaymentId: 'pay_test_001',
        razorpaySignature: 'bad_sig_12345678',
      }),
    ).rejects.toThrow(UnauthorizedException);

    // Valid HMAC-SHA256 signature succeeds
    const validSig = createHmac('sha256', 'kidt_dev_sandbox_secret')
      .update(`${order.orderId}|pay_test_001`)
      .digest('hex');
    const verified = await service.verifyRazorpayPayment(parentPrincipal, {
      razorpayOrderId: order.orderId,
      razorpayPaymentId: 'pay_test_001',
      razorpaySignature: validSig,
    });
    expect(verified.verified).toBe(true);
    expect(verified.subscription?.status).toBe('ACTIVE');

    const overview = await service.getParentOverview(parentPrincipal);
    expect(overview.activeCount).toBe(1);
    expect(overview.subscriptions[0].daysRemaining).toBeGreaterThanOrEqual(29);
    expect(overview.payments).toHaveLength(1);
    expect(overview.payments[0].status).toBe('PAID');
  });

  it('redeems 500 referral points for a free 30-day subscription and monitors expiry dates', async () => {
    const { service, subs } = buildHarness(POINTS_PER_FREE_MONTH);

    const redeemed = await service.redeemReferralFreeSubscription(parentPrincipal, {
      childId: 'child-1',
    });
    expect(redeemed.redeemed).toBe(true);
    expect(redeemed.pointsUsed).toBe(500);
    expect(redeemed.remainingPoints).toBe(0);
    expect(redeemed.subscription.source).toBe('REFERRAL_FREE');

    // Second redemption with 0 balance fails
    await expect(
      service.redeemReferralFreeSubscription(parentPrincipal, {
        childId: 'child-1',
      }),
    ).rejects.toThrow(BadRequestException);

    // Simulate expiring in 3 days -> EXPIRING_SOON
    const subRow = subs.get('org-1:child-1');
    subRow.expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const overviewSoon = await service.getParentOverview(parentPrincipal);
    expect(overviewSoon.expiringSoonCount).toBe(1);
    expect(overviewSoon.subscriptions[0].status).toBe('EXPIRING_SOON');

    // Simulate expired yesterday -> EXPIRED
    subRow.expiresAt = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const adminMonitor = await service.getAdminExpiryMonitor(adminPrincipal);
    expect(adminMonitor.summary.expiredCount).toBe(1);
    expect(adminMonitor.summary.referralFreeCount).toBe(1);
    expect(adminMonitor.subscriptions[0].status).toBe('EXPIRED');
  });

  it('verifies Razorpay webhook HMAC-SHA256 and activates subscription on payment.captured', async () => {
    const { service } = buildHarness();
    const order = await service.createRazorpayOrder(parentPrincipal, {
      childId: 'child-1',
      months: 1,
    });

    const body = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_999',
            order_id: order.orderId,
          },
        },
      },
    };
    const raw = JSON.stringify(body);
    const sig = createHmac('sha256', 'kidt_dev_webhook_secret')
      .update(raw)
      .digest('hex');

    const res = await service.handleRazorpayWebhook(raw, sig, body);
    expect(res).toEqual({ received: true, matched: true, status: 'PAID' });

    const overview = await service.getParentOverview(parentPrincipal);
    expect(overview.activeCount).toBe(1);
  });
});
