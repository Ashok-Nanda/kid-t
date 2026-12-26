import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { OrganizationRole, ROLE_PERMISSIONS } from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/demo-store';
import { NotificationsService } from '../src/modules/notifications/notifications.service';

describe('NotificationsService (Lock-Screen PII Minimization & Tenant Isolation)', () => {
  it('generates lock-screen-safe milestone alerts without child names or GPS coordinates', async () => {
    const createdRecords: any[] = [];
    const prismaMock: any = {
      notification: {
        create: jest.fn(async ({ data }: any) => {
          createdRecords.push(data);
          return { id: `notif-${createdRecords.length}`, ...data };
        }),
      },
    };

    const service = new NotificationsService(prismaMock);
    const notif = await service.createSafeMilestoneNotification({
      organizationId: 'org-alpha',
      userId: 'u-guardian-1',
      journeyId: 'j-1',
      eventType: 'PICKUP',
    });

    expect(notif.title).toBe('Pickup update recorded');
    expect(notif.body).not.toMatch(/\d+\.\d{3,}/); // no GPS coordinates
    expect(notif.organizationId).toBe('org-alpha');
  });

  it('blocks cross-tenant or cross-user device token hijacking', async () => {
    const prismaMock: any = {
      deviceToken: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'dt-1',
          organizationId: 'org-alpha',
          userId: 'u-parent-1',
          token: 'fcm-token-0123456789abcdef',
        }),
        upsert: jest.fn(),
      },
    };
    const service = new NotificationsService(prismaMock);
    await expect(
      service.registerDevice(
        {
          userId: 'u-attacker',
          organizationId: 'org-beta',
          role: OrganizationRole.GUARDIAN,
          sessionId: 's-9',
          permissions: ROLE_PERMISSIONS[OrganizationRole.GUARDIAN],
        },
        { platform: 'android', token: 'fcm-token-0123456789abcdef' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('estimates audience, schedules, sends, and cancels push notification campaigns', async () => {
    const store: any = await createInMemoryDemoStore(new CryptoService());
    const auditMock: any = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new NotificationsService(store, auditMock);

    const children = await store.child.findMany({});
    const orgId = children[0].organizationId;
    const adminPrincipal = {
      userId: 'u-admin-1',
      organizationId: orgId,
      role: OrganizationRole.ORG_ADMIN,
      sessionId: 's-camp-1',
      permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
    };

    const est = await service.estimateAdminCampaignAudience(adminPrincipal, {
      audience: 'BOTH',
      segment: 'ALL',
    });
    expect(est.recipientCount).toBeGreaterThanOrEqual(1);

    // Send immediate campaign to Parents
    const sent = await service.createAdminCampaign(adminPrincipal, {
      name: 'Monsoon Advisory',
      audience: 'PARENTS',
      segment: 'ALL',
      title: 'Rain Advisory for Morning Pickup',
      body: 'Please be ready 5 minutes early due to light rain in your zone.',
      priority: 'HIGH',
      deepLink: 'track',
      deliveryMode: 'SEND_NOW',
    });
    expect(sent.status).toBe('SENT');
    expect(sent.deliveredCount).toBeGreaterThanOrEqual(1);

    // Schedule future campaign for Drivers & then cancel it
    const futureIso = new Date(Date.now() + 3600_000).toISOString();
    const scheduled = await service.createAdminCampaign(adminPrincipal, {
      name: 'Driver Safety Check',
      audience: 'DRIVERS',
      segment: 'APPROVED_ONLY',
      title: 'Morning Student ID Scan Reminder',
      body: 'Always scan Student ID cards before starting your morning auto trip.',
      deliveryMode: 'SCHEDULE',
      scheduledAt: futureIso,
    });
    expect(scheduled.status).toBe('SCHEDULED');

    const cancelled = await service.cancelAdminCampaign(
      adminPrincipal,
      scheduled.id,
    );
    expect(cancelled.status).toBe('CANCELLED');

    await expect(
      service.sendAdminCampaignNow(adminPrincipal, cancelled.id),
    ).rejects.toThrow(BadRequestException);

    const overview = await service.listAdminCampaigns(adminPrincipal);
    expect(overview.summary.totalCampaigns).toBe(2);
    expect(overview.summary.sentCount).toBe(1);
  });
});
