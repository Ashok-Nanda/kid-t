import {
  AuthenticatedPrincipal,
  OrganizationRole,
  ROLE_PERMISSIONS,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import {
  ReferralsService,
  SUBSCRIPTION_REWARD_POINTS,
} from '../src/modules/referrals/referrals.service';

describe('ReferralsService (Wait for Subscription -> Credit Points)', () => {
  const parent: AuthenticatedPrincipal = {
    userId: '00000000-0000-4000-8000-000000000012',
    organizationId: 'org-1',
    role: OrganizationRole.GUARDIAN,
    sessionId: 's-1',
    permissions: ROLE_PERMISSIONS[OrganizationRole.GUARDIAN],
  };

  it('awards 0 points while waiting for subscription and credits +500 idempotently upon subscription', async () => {
    const prisma: any = await createInMemoryDemoStore(new CryptoService());
    const auditMock: any = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new ReferralsService(prisma, auditMock);

    const invite = await service.createInvite(parent, {
      referredName: 'Meena Reddy',
      referredContact: '+91 98765 00001',
    });
    expect(invite.status).toBe('WAITING_FOR_SUBSCRIPTION');
    expect(invite.pointsAwarded).toBe(0);

    const before = await service.getSummary(parent);
    expect(before.pointsBalance).toBe(0);
    expect(before.pendingCount).toBe(1);

    const activated = await service.activateSubscription(parent, invite.id);
    expect(activated.alreadyCredited).toBe(false);
    expect(activated.referral.status).toBe('SUBSCRIBED');
    expect(activated.referral.pointsAwarded).toBe(SUBSCRIPTION_REWARD_POINTS);

    // Second call must be idempotent (never double-credit)
    const duplicate = await service.activateSubscription(parent, invite.id);
    expect(duplicate.alreadyCredited).toBe(true);

    const after = await service.getSummary(parent);
    expect(after.pointsBalance).toBe(SUBSCRIPTION_REWARD_POINTS);
    expect(after.subscribedCount).toBe(1);
    expect(after.pendingCount).toBe(0);
  });
});
