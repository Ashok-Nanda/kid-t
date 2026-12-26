import { BadRequestException } from '@nestjs/common';
import {
  OrganizationRole,
  ROLE_PERMISSIONS,
  type AuthenticatedPrincipal,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/demo-store';
import { SubscriptionsService } from '../src/modules/subscriptions/subscriptions.service';

describe('SubscriptionsService — Admin Payment & Customer Management', () => {
  const adminPrincipal: AuthenticatedPrincipal = {
    userId: '00000000-0000-4000-8000-000000000010',
    organizationId: 'org-1',
    role: OrganizationRole.ORG_ADMIN,
    permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
    sessionId: 'sess-billing-test',
  };

  it('surfaces unsubscribed child in paymentRequired, activates manual payment, suspends, and refunds', async () => {
    process.env.FIELD_ENCRYPTION_KEY_HEX =
      '0000000000000000000000000000000000000000000000000000000000000000';
    process.env.BLIND_INDEX_KEY_HEX =
      '1111111111111111111111111111111111111111111111111111111111111111';

    const crypto = new CryptoService();
    const store: any = await createInMemoryDemoStore(crypto);

    // Attach in-memory delegates for ParentSubscription & PaymentTransaction
    const subsMap = new Map<string, any>();
    const txMap = new Map<string, any>();
    let seq = 1;
    store.parentSubscription = {
      findMany: async ({ where }: any = {}) =>
        Array.from(subsMap.values())
          .filter((s) => !where?.organizationId || s.organizationId === where.organizationId)
          .map((s) => ({
            ...s,
            child: store.__children?.get?.(s.childId) ?? children.find((c: any) => c.id === s.childId),
            parent: { id: s.parentUserId, displayName: 'Priya Parent' },
          })),
      findUnique: async ({ where }: any) => {
        if (where?.organizationId_childId) {
          const { organizationId, childId } = where.organizationId_childId;
          return (
            Array.from(subsMap.values()).find(
              (s) => s.organizationId === organizationId && s.childId === childId,
            ) ?? null
          );
        }
        return subsMap.get(where?.id) ?? null;
      },
      findFirst: async ({ where }: any) =>
        Array.from(subsMap.values()).find(
          (s) =>
            (!where?.id || s.id === where.id) &&
            (!where?.organizationId || s.organizationId === where.organizationId),
        ) ?? null,
      upsert: async ({ where, create, update }: any) => {
        const existing = await store.parentSubscription.findUnique({ where });
        if (existing) {
          const next = { ...existing, ...update, updatedAt: new Date() };
          subsMap.set(next.id, next);
          return next;
        }
        const created = {
          id: `sub-${seq++}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...create,
        };
        subsMap.set(created.id, created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const existing = subsMap.get(where.id);
        const next = { ...existing, ...data, updatedAt: new Date() };
        subsMap.set(next.id, next);
        return next;
      },
    };
    store.paymentTransaction = {
      findMany: async ({ where }: any = {}) =>
        Array.from(txMap.values())
          .filter((t) => !where?.organizationId || t.organizationId === where.organizationId)
          .map((t) => ({
            ...t,
            child: children.find((c: any) => c.id === t.childId),
            parent: { id: t.parentUserId, displayName: 'Priya Parent' },
          })),
      findFirst: async ({ where }: any) =>
        Array.from(txMap.values()).find(
          (t) =>
            (!where?.id || t.id === where.id) &&
            (!where?.organizationId || t.organizationId === where.organizationId),
        ) ?? null,
      create: async ({ data }: any) => {
        const created = {
          id: `tx-${seq++}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        txMap.set(created.id, created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const existing = txMap.get(where.id);
        const next = { ...existing, ...data, updatedAt: new Date() };
        txMap.set(next.id, next);
        return next;
      },
    };

    const auditMock: any = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new SubscriptionsService(store, crypto, auditMock);

    const children = await store.child.findMany({});
    expect(children.length).toBeGreaterThan(0);
    const child = children[0];
    const childId = child.id;
    const principal: AuthenticatedPrincipal = {
      ...adminPrincipal,
      organizationId: child.organizationId,
    };

    // 1. Initially unsubscribed -> appears in paymentRequired & customer 360°
    const initial = await service.getAdminExpiryMonitor(principal);
    expect(initial.summary.paymentRequiredCount).toBeGreaterThanOrEqual(1);
    expect(
      initial.paymentRequired.some(
        (r) => r.childId === childId && r.urgency === 'UNSUBSCRIBED',
      ),
    ).toBe(true);
    expect(initial.customers.length).toBeGreaterThanOrEqual(1);

    // 2. Send bulk reminder
    const rem = await service.adminSendPaymentReminder(principal, {
      sendToAllDue: true,
    });
    expect(rem.sentCount).toBeGreaterThanOrEqual(1);

    // 3. Activate manual UPI payment for 3 months
    const activated = await service.adminActivateManualSubscription(
      principal,
      {
        childId,
        months: 3,
        source: 'UPI_MANUAL',
        referenceNumber: 'UTR-123456',
      },
    );
    expect(activated.amountInr).toBe(87);
    expect(activated.receipt).toBe('UTR-123456');

    const afterActivate = await service.getAdminExpiryMonitor(principal);
    expect(
      afterActivate.paymentRequired.some((r) => r.childId === childId),
    ).toBe(false);
    expect(afterActivate.summary.totalRevenueInr).toBeGreaterThanOrEqual(87);
    expect(afterActivate.summary.mrrInr).toBeGreaterThanOrEqual(29);

    // 4. Suspend subscription
    const suspended = await service.adminUpdateSubscriptionStatus(
      principal,
      activated.subscriptionId,
      { status: 'SUSPENDED', reason: 'Manual review' },
    );
    expect(suspended.status).toBe('SUSPENDED');

    // 5. Refund payment and revoke subscription
    const refunded = await service.adminRefundPayment(
      principal,
      activated.transactionId,
      { reason: 'Duplicate UPI transfer', revokeSubscription: true },
    );
    expect(refunded.status).toBe('REFUNDED');

    // 6. Double-refund is rejected
    await expect(
      service.adminRefundPayment(principal, activated.transactionId, {
        reason: 'Second attempt',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
