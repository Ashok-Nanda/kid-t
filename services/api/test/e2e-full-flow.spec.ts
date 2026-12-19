import {
  IncidentCategory,
  IncidentStatus,
  JourneyStatus,
  LocationFreshness,
  PickupDropEventType,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import { AdminService } from '../src/modules/admin/admin.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { IncidentsService } from '../src/modules/incidents/incidents.service';
import { LocationCacheService } from '../src/modules/journeys/location-cache.service';
import { MobileJourneyService } from '../src/modules/journeys/mobile-journey.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { OperationsService } from '../src/modules/operations/operations.service';

describe('End-to-End Platform Flow (Admin -> Driver -> Parent -> Incidents -> Audit)', () => {
  it('executes the complete Kid T journey lifecycle end-to-end with security & privacy invariants', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const notifications = new NotificationsService(prisma);
    const locationCache = new LocationCacheService();
    const auth = new AuthService(prisma, crypto, audit);
    const admin = new AdminService(prisma, audit);
    const ops = new OperationsService(prisma, crypto, audit);
    const mobile = new MobileJourneyService(
      prisma,
      crypto,
      audit,
      locationCache,
      notifications,
    );
    const incidents = new IncidentsService(prisma, audit);

    // 1. Admin signs in and inspects seeded org, children, drivers, vehicles, routes, journeys
    const adminLogin = await auth.login(
      'admin@demo-school-alpha.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const adminPrincipal = await auth.verifyAccessToken(adminLogin.accessToken);
    const org = await admin.getOrganization(adminPrincipal);
    expect(org.slug).toBe('demo-school-alpha');

    const journeys = await ops.listJourneys(adminPrincipal);
    expect(journeys.length).toBeGreaterThanOrEqual(1);
    const journeyId = journeys[0].id;
    const childId = journeys[0].passengers[0].childId;

    // 2. Driver signs in, sees assigned journey, starts it, sends GPS, records Pickup & Drop
    const driverLogin = await auth.login(
      'driver1@demo-school-alpha.example',
      'ChangeMe!SyntheticDriver2026',
    );
    const driverPrincipal = await auth.verifyAccessToken(driverLogin.accessToken);
    const assigned = await mobile.listDriverAssignedJourneys(driverPrincipal);
    expect(assigned.some((j: any) => j.id === journeyId)).toBe(true);

    const started = await mobile.startJourney(driverPrincipal, journeyId);
    expect(started.status).toBe(JourneyStatus.ACTIVE);

    const ping = await mobile.submitLocation(driverPrincipal, journeyId, {
      latitude: 12.9716,
      longitude: 77.5946,
      accuracyMeters: 6.5,
      recordedAt: new Date().toISOString(),
    });
    expect(ping.freshness).toBe(LocationFreshness.LIVE);

    const pickup1 = await mobile.recordPickupDrop(driverPrincipal, journeyId, {
      childId,
      eventType: PickupDropEventType.PICKUP,
      idempotencyKey: 'e2e-pickup-001',
      recordedAt: new Date().toISOString(),
    });
    expect(pickup1.deduplicated).toBe(false);

    // Offline retry with same idempotencyKey must deduplicate
    const pickupRetry = await mobile.recordPickupDrop(driverPrincipal, journeyId, {
      childId,
      eventType: PickupDropEventType.PICKUP,
      idempotencyKey: 'e2e-pickup-001',
      recordedAt: new Date().toISOString(),
    });
    expect(pickupRetry.deduplicated).toBe(true);

    // 3. Parent signs in, sees verified child, LIVE GPS, pickup milestone, and lock-screen-safe notifications
    const parentLogin = await auth.login(
      'guardian1@demo-school-alpha.example',
      'ChangeMe!SyntheticGuardian2026',
    );
    const parentPrincipal = await auth.verifyAccessToken(parentLogin.accessToken);
    const myChildren = await mobile.listParentChildren(parentPrincipal);
    expect(myChildren).toHaveLength(1);
    expect(myChildren[0].fullName).toBe('Synthetic Student One');

    const activeView = await mobile.getParentChildActiveJourney(
      parentPrincipal,
      childId,
    );
    expect(activeView.journey?.status).toBe(JourneyStatus.ACTIVE);
    expect(activeView.freshness).toBe(LocationFreshness.LIVE);
    expect(activeView.location?.latitude).toBeCloseTo(12.9716);
    expect(activeView.milestones).toHaveLength(1);

    const parentNotifs = await notifications.listForUser(parentPrincipal);
    expect(parentNotifs.length).toBeGreaterThanOrEqual(2); // JOURNEY_STARTED + PICKUP
    // Lock-screen privacy invariant: child full name must NOT appear in notification body
    for (const n of parentNotifs) {
      expect(n.body).not.toContain('Synthetic Student One');
    }

    // 4. Driver completes journey -> live location immediately stops & is hidden from Parent
    await mobile.completeJourney(driverPrincipal, journeyId);
    expect(locationCache.get(journeyId)).toBeNull();

    const completedView = await mobile.getParentChildActiveJourney(
      parentPrincipal,
      childId,
    );
    expect(completedView.journey?.status).toBe(JourneyStatus.COMPLETED);
    expect(completedView.location).toBeNull();
    expect(completedView.freshness).toBe(LocationFreshness.UNAVAILABLE);

    // 5. Driver reports incident -> Admin resolves it -> Audit trail captures all actions
    const inc = await incidents.reportIncident(driverPrincipal, {
      journeyId,
      category: IncidentCategory.LATE_JOURNEY,
      summary: 'Traffic delay near North Gate intersection',
    });
    const resolved = await incidents.updateIncident(adminPrincipal, inc.id, {
      status: IncidentStatus.RESOLVED,
      resolutionNotes: 'Noted and communicated to operations.',
    });
    expect(resolved.status).toBe(IncidentStatus.RESOLVED);

    const auditLog = await admin.listAuditEvents(adminPrincipal, 50);
    expect(auditLog.length).toBeGreaterThanOrEqual(8);
  });
});
