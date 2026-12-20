import { ForbiddenException } from '@nestjs/common';
import { LocationFreshness } from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { DirectRidesService } from '../src/modules/rides/direct-rides.service';

describe('DirectRidesService (Parent <-> Auto Driver 10-Stage Flow & OTP Gates)', () => {
  it('enforces pickup & handover OTP codes, hides codes from driver, and purges GPS on completion', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const notifications = new NotificationsService(prisma);
    const auth = new AuthService(prisma, crypto, audit);
    const rides = new DirectRidesService(prisma, crypto, audit, notifications);

    const parentAuth = await auth.login(
      'parent1@kidt-auto.example',
      'ChangeMe!SyntheticGuardian2026',
    );
    const parentPrincipal = await auth.verifyAccessToken(parentAuth.accessToken);

    const driverAuth = await auth.login(
      'driver1@kidt-auto.example',
      'ChangeMe!SyntheticDriver2026',
    );
    const driverPrincipal = await auth.verifyAccessToken(driverAuth.accessToken);

    // 1. Parent requests an auto ride for verified child
    const requested = await rides.requestRide(parentPrincipal, {
      childId: '00000000-0000-4000-8000-000000000020',
      pickupAddress: 'Green Park Gate, North Zone',
      dropoffAddress: 'Main Road Tuition Center',
    });
    expect(requested.status).toBe('REQUESTED');
    expect(requested.pickupVerificationCode).toHaveLength(4);
    expect(requested.handoverVerificationCode).toHaveLength(4);

    // 2. Driver sees request (WITHOUT secret OTP codes) and accepts
    const openRequests = await rides.listDriverRideRequests(driverPrincipal);
    expect(openRequests).toHaveLength(1);
    expect((openRequests[0] as any).pickupVerificationCode).toBeUndefined();

    const accepted = await rides.acceptRide(driverPrincipal, requested.id);
    expect(accepted.status).toBe('DRIVER_ASSIGNED');

    // 3. Driver progresses to pickup and streams live GPS
    await rides.advanceStatus(driverPrincipal, requested.id, 'EN_ROUTE_TO_PICKUP');
    const ping = await rides.submitRideLocation(driverPrincipal, requested.id, {
      latitude: 12.9716,
      longitude: 77.5946,
      accuracyMeters: 6,
    });
    expect(ping.freshness).toBe(LocationFreshness.LIVE);

    await rides.advanceStatus(driverPrincipal, requested.id, 'ARRIVED_AT_PICKUP');

    // 4. Wrong pickup OTP MUST be blocked (no unverified pickup tap!)
    await expect(
      rides.verifyPickup(driverPrincipal, requested.id, '0000'),
    ).rejects.toThrow(ForbiddenException);

    // Correct pickup OTP transitions ride to IN_TRANSIT
    const inTransit = await rides.verifyPickup(
      driverPrincipal,
      requested.id,
      requested.pickupVerificationCode,
    );
    expect(inTransit.status).toBe('IN_TRANSIT');

    // 5. Driver arrives at drop-off; wrong handover OTP MUST be blocked
    await rides.advanceStatus(driverPrincipal, requested.id, 'ARRIVED_AT_DROPOFF');
    await expect(
      rides.verifyHandoverAndComplete(driverPrincipal, requested.id, '9999'),
    ).rejects.toThrow(ForbiddenException);

    // Correct handover OTP completes ride and immediately purges live GPS
    const completed = await rides.verifyHandoverAndComplete(
      driverPrincipal,
      requested.id,
      requested.handoverVerificationCode,
    );
    expect(completed.status).toBe('COMPLETED');

    const parentViews = await rides.listParentRides(parentPrincipal);
    expect(parentViews[0].status).toBe('COMPLETED');
    expect(parentViews[0].location).toBeNull();
    expect(parentViews[0].freshness).toBe(LocationFreshness.UNAVAILABLE);
  });
});
