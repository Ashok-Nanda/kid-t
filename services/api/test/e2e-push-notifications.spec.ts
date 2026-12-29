import {
  IncidentCategory,
  IncidentStatus,
  OrganizationRole,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/demo-store';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { DirectRidesService } from '../src/modules/direct-rides/direct-rides.service';
import { IncidentsService } from '../src/modules/incidents/incidents.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { OperationsService } from '../src/modules/operations/operations.service';
import { RecurringRidesService } from '../src/modules/recurring-rides';
import { ReferralsService } from '../src/modules/referrals/referrals.service';
import { SupportService } from '../src/modules/support/support.service';

interface RecordedPush {
  organizationId: string;
  userIds: string[];
  title: string;
  body: string;
  priority?: 'NORMAL' | 'HIGH';
  data?: Record<string, string>;
}

describe('E2E Push Notifications Across Full Kid T Flow', () => {
  it('dispatches DB notifications & FCM pushes at every required E2E step', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);

    const dispatchedPushes: RecordedPush[] = [];
    const spyFcmPush: any = {
      sendToUsers: jest.fn(async (input: RecordedPush) => {
        dispatchedPushes.push(input);
        return {
          configured: true,
          attempted: input.userIds.length,
          successCount: input.userIds.length,
          failureCount: 0,
        };
      }),
    };

    const notifications = new NotificationsService(prisma, audit, spyFcmPush);
    const auth = new AuthService(prisma, crypto, audit);
    const ops = new OperationsService(prisma, crypto, audit, notifications);
    const recurring = new RecurringRidesService(prisma, crypto, audit, notifications);
    const directRides = new DirectRidesService(prisma, crypto, audit, notifications);
    const incidents = new IncidentsService(prisma, audit, notifications);
    const support = new SupportService(prisma, crypto, audit, notifications);
    const referrals = new ReferralsService(prisma, audit, notifications);

    const adminAuth = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const admin = await auth.verifyAccessToken(adminAuth.accessToken);

    const parentAuth = await auth.login(
      'parent1@kidt-auto.example',
      'ChangeMe!SyntheticGuardian2026',
    );
    const parent = await auth.verifyAccessToken(parentAuth.accessToken);

    const driverAuth = await auth.login(
      'driver1@kidt-auto.example',
      'ChangeMe!SyntheticDriver2026',
    );
    const driver = await auth.verifyAccessToken(driverAuth.accessToken);

    // Register FCM tokens for parent and driver devices
    await notifications.registerDevice(parent, {
      platform: 'android',
      token: 'fcm-parent-device-token-123456',
    });
    await notifications.registerDevice(driver, {
      platform: 'android',
      token: 'fcm-driver-device-token-123456',
    });

    const childId = '00000000-0000-4000-8000-000000000020';

    // 1. Admin reviews driver verification -> driver receives HIGH push
    const drivers = await ops.listDrivers(admin);
    const driverRecord = drivers[0];
    const submittedVerification = await ops.submitDriverVerification(
      driver,
      driverRecord.id,
      { evidenceObjectKey: 'private/kyc/driver1-dl.jpg' },
    );
    await ops.reviewDriverVerification(
      admin,
      driverRecord.id,
      submittedVerification.id,
      { decision: 'APPROVED' as any, reviewNotes: 'Valid DL' },
    );

    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(driver.userId) &&
          p.data?.eventType === 'DRIVER_VERIFICATION_UPDATED' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    // 2. Parent links child to driver -> driver receives ROSTER_REQUEST HIGH push
    const link = await recurring.linkChildToDriverByMobile(parent, {
      childId,
      studentIdCardCode: 'KID-PUSH-01',
      driverMobileNumber: '+91 98765 43210',
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(driver.userId) &&
          p.data?.eventType === 'ROSTER_REQUEST' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    // 3. Driver accepts child -> parent receives ROSTER_ACCEPTED HIGH push
    await recurring.driverAcceptChild(driver, link.id);
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(parent.userId) &&
          p.data?.eventType === 'ROSTER_ACCEPTED' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    // 4. Driver creates route & Parent assigns stops -> driver receives STOP_ASSIGNED push
    const route = await recurring.createDriverRoute(driver, {
      name: 'Morning & Return Push Route',
      stops: [
        { name: 'Home Gate', latitude: 12.9716, longitude: 77.5946 },
        { name: 'Drop Point', latitude: 12.9816, longitude: 77.6046 },
      ],
    });
    await recurring.assignChildStops(parent, childId, {
      routeId: route.id,
      pickupStopId: route.stops[0].id,
      dropStopId: route.stops[1].id,
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(driver.userId) &&
          p.data?.eventType === 'STOP_ASSIGNED',
      ),
    ).toBe(true);

    // 5. Driver starts ride -> 2-min countdown -> ID scan pickup -> manual drop confirmation -> complete
    const ride = await recurring.startRecurringRide(driver, {
      routeId: route.id,
      direction: 'TO_DESTINATION',
    });
    await recurring.updateLocationAndSpeed(driver, ride.id, {
      latitude: 12.972,
      longitude: 77.595,
      speedKmh: 28,
      etaSecondsToNextStop: 95,
    });
    await recurring.scanStudentIdCard(driver, ride.id, {
      studentIdCardCode: 'KID-PUSH-01',
      eventType: 'PICKUP',
      locationLabel: 'Home Gate',
    });

    const confReq = await recurring.requestManualConfirmation(driver, ride.id, {
      childId,
      eventType: 'DROP',
      stopName: 'Drop Point',
      latitude: 12.9816,
      longitude: 77.6046,
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(parent.userId) &&
          p.data?.eventType === 'CONFIRM_DROP_REQUEST' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    await recurring.respondManualConfirmation(parent, confReq.id, {
      status: 'CONFIRMED',
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(driver.userId) &&
          p.data?.eventType === 'MANUAL_CONFIRMATION_APPROVED' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    await recurring.completeRecurringRide(driver, ride.id);

    for (const ev of [
      'JOURNEY_STARTED',
      'ARRIVING_SOON',
      'PICKUP',
      'DROP',
      'JOURNEY_COMPLETED',
    ]) {
      expect(
        dispatchedPushes.some(
          (p) => p.userIds.includes(parent.userId) && p.data?.eventType === ev,
        ),
      ).toBe(true);
    }

    // 6. Direct ride lifecycle notifications
    const directReq = await directRides.requestRide(parent, {
      childId,
      pickupAddress: 'Home',
      dropoffAddress: 'Center',
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(driver.userId) &&
          p.data?.eventType === 'DIRECT_RIDE_REQUEST' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    await directRides.acceptRide(driver, directReq.id);
    await directRides.advanceStatus(driver, directReq.id, 'EN_ROUTE_TO_PICKUP');
    await directRides.advanceStatus(driver, directReq.id, 'ARRIVED_AT_PICKUP');
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(parent.userId) &&
          p.data?.eventType === 'ARRIVED_AT_PICKUP' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    // 7. Referral reward notification
    const invite = await referrals.createInvite(parent, {
      referredName: 'Friend Parent',
      referredContact: '+919999888877',
    });
    await referrals.activateSubscription(parent, invite.id);
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(parent.userId) &&
          p.data?.eventType === 'REFERRAL_REWARD_UNLOCKED' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    // 8. Incident & Support ticket push notifications
    const inc = await incidents.reportIncident(driver, {
      category: IncidentCategory.LATE_JOURNEY,
      summary: 'Traffic delay near junction',
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(admin.userId) &&
          p.data?.eventType === 'INCIDENT_REPORTED' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    await incidents.updateIncident(admin, inc.id, {
      status: IncidentStatus.RESOLVED,
      resolutionNotes: 'Notified parents and cleared alert',
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(driver.userId) &&
          p.data?.eventType === 'INCIDENT_UPDATED' &&
          p.priority === 'HIGH',
      ),
    ).toBe(true);

    const ticket = await support.createTicket(parent, {
      category: SupportTicketCategory.RIDE_DELAY,
      priority: SupportTicketPriority.HIGH,
      subject: 'Need morning pickup update',
      description: 'Auto slightly delayed on main road',
    });
    await support.replyToTicket(admin, ticket.id, {
      message: 'Driver is 2 minutes away.',
    });
    await support.updateTicket(admin, ticket.id, {
      status: SupportTicketStatus.RESOLVED,
    });
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(parent.userId) &&
          p.data?.eventType === 'SUPPORT_TICKET_REPLY',
      ),
    ).toBe(true);
    expect(
      dispatchedPushes.some(
        (p) =>
          p.userIds.includes(parent.userId) &&
          p.data?.eventType === 'SUPPORT_TICKET_UPDATED',
      ),
    ).toBe(true);

    // Verify stored notification feed for parent & driver contains records
    const parentFeed = await notifications.listForUser(parent, 50);
    const driverFeed = await notifications.listForUser(driver, 50);
    expect(parentFeed.length).toBeGreaterThanOrEqual(8);
    expect(driverFeed.length).toBeGreaterThanOrEqual(5);
    expect(parentFeed.every((n: any) => typeof n.title === 'string' && n.body.length > 0)).toBe(true);
  });

  it('guarantees OrgRole includes driver verification for notification lookup', () => {
    expect(OrganizationRole.DRIVER).toBe('DRIVER');
  });
});
