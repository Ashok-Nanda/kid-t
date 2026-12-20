import { ForbiddenException } from '@nestjs/common';
import { LocationFreshness } from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { RecurringRidesService } from '../src/modules/recurring/recurring-rides.service';

describe('RecurringRidesService (One-Time Setup -> Daily Auto Ride + ID Card Scan + Speed)', () => {
  it('completes one-time driver mobile link, stop assignment, 2-min countdown, ID card scan, and speed tracking', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const notifications = new NotificationsService(prisma);
    const auth = new AuthService(prisma, crypto, audit);
    const service = new RecurringRidesService(prisma, audit, notifications);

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

    const childId = '00000000-0000-4000-8000-000000000020';

    // 1. One-time setup: Parent links child via Driver's mobile number
    const link = await service.linkChildToDriverByMobile(parent, {
      childId,
      studentIdCardCode: 'KID-ID-001',
      driverMobileNumber: '+91 98765 43210',
    });
    expect(link.status).toBe('PENDING_DRIVER_ACCEPT');

    // 2. Registered Auto Driver accepts child once
    const accepted = await service.driverAcceptChild(driver, link.id);
    expect(accepted.status).toBe('ACCEPTED');

    // 3. Driver creates daily route & stops
    const route = await service.createDriverRoute(driver, {
      name: 'Morning & Return Auto Route',
      stops: [
        { name: 'Green Park Gate', latitude: 12.9716, longitude: 77.5946 },
        { name: 'Main Gate Drop', latitude: 12.9816, longitude: 77.6046 },
      ],
    });

    // 4. Parent assigns child's pickup & drop stops from Driver's route
    const assigned = await service.assignChildStops(parent, childId, {
      routeId: route.id,
      pickupStopId: route.stops[0].id,
      dropStopId: route.stops[1].id,
    });
    expect(assigned.pickupStopId).toBe(route.stops[0].id);

    // 5. Daily Ride (Zero Booking!): Driver starts ride -> parent notified
    const ride = await service.startRecurringRide(driver, {
      routeId: route.id,
      direction: 'TO_DESTINATION',
    });
    expect(ride.status).toBe('ACTIVE');

    // 6. Driver sends live GPS + driving speed (32 km/h) + 110s ETA -> triggers 2-min countdown!
    const ping = await service.updateLocationAndSpeed(driver, ride.id, {
      latitude: 12.971,
      longitude: 77.594,
      speedKmh: 32,
      etaSecondsToNextStop: 110,
    });
    expect(ping.countdownActive).toBe(true);
    expect(ping.speedKmh).toBe(32);

    // 7. Unknown ID card scan must be rejected
    await expect(
      service.scanStudentIdCard(driver, ride.id, {
        studentIdCardCode: 'WRONG-ID',
        eventType: 'PICKUP',
        locationLabel: 'Green Park Gate',
      }),
    ).rejects.toThrow(ForbiddenException);

    // 8. Valid Student ID Card scan confirms PICKUP -> Parent tracks speed & location -> DROP
    const pickup = await service.scanStudentIdCard(driver, ride.id, {
      studentIdCardCode: 'KID-ID-001',
      eventType: 'PICKUP',
      locationLabel: 'Green Park Gate',
    });
    expect(pickup.eventType).toBe('PICKUP');

    const track = await service.getParentLiveTrack(parent, childId);
    expect(track.speedKmh).toBe(32);
    expect(track.countdownActive).toBe(true);
    expect(track.freshness).toBe(LocationFreshness.LIVE);
    expect(track.events).toHaveLength(1);

    const drop = await service.scanStudentIdCard(driver, ride.id, {
      studentIdCardCode: 'KID-ID-001',
      eventType: 'DROP',
      locationLabel: 'Main Gate Drop',
    });
    expect(drop.eventType).toBe('DROP');

    // Completing ride stops live GPS
    await service.completeRecurringRide(driver, ride.id);
    const afterEnd = await service.getParentLiveTrack(parent, childId);
    expect(afterEnd.status).toBe('IDLE');
    expect(afterEnd.location).toBeNull();
  });
});
