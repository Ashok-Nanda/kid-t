import { NotificationsService } from '../src/modules/notifications/notifications.service';

describe('NotificationsService (Lock-Screen PII Minimization)', () => {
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
});
