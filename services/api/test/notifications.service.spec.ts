import { ForbiddenException } from '@nestjs/common';
import { OrganizationRole, ROLE_PERMISSIONS } from '@kid-t/shared';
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
});
