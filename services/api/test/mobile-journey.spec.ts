import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  JourneyStatus,
  LocationFreshness,
  OrganizationRole,
  PickupDropEventType,
  ROLE_PERMISSIONS,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import {
  classifyLocationFreshness,
  MobileJourneyService,
} from '../src/modules/journeys/mobile-journey.service';

describe('MobileJourneyService (Slot 4 Active Journey, GPS & Pickup/Drop)', () => {
  const crypto = new CryptoService();

  const driverPrincipal: AuthenticatedPrincipal = {
    userId: 'u-driver-1',
    organizationId: 'org-alpha',
    role: OrganizationRole.DRIVER,
    sessionId: 's-drv-1',
    permissions: ROLE_PERMISSIONS[OrganizationRole.DRIVER],
  };

  const guardianPrincipal: AuthenticatedPrincipal = {
    userId: 'u-guardian-1',
    organizationId: 'org-alpha',
    role: OrganizationRole.GUARDIAN,
    sessionId: 's-grd-1',
    permissions: ROLE_PERMISSIONS[OrganizationRole.GUARDIAN],
  };

  function buildHarness() {
    const eventsByKey = new Map<string, any>();
    const prismaMock: any = {
      driver: { findFirst: jest.fn() },
      journey: {
        findFirst: jest.fn(),
        update: jest.fn(async ({ where, data }: any) => ({
          id: where.id,
          ...data,
        })),
      },
      locationSample: {
        create: jest.fn(async ({ data }: any) => ({ id: 'loc-1', ...data })),
      },
      pickupDropEvent: {
        findUnique: jest.fn(async ({ where }: any) => {
          const k = `${where.journeyId_idempotencyKey.journeyId}:${where.journeyId_idempotencyKey.idempotencyKey}`;
          return eventsByKey.get(k) ?? null;
        }),
        create: jest.fn(async ({ data }: any) => {
          const rec = { id: `evt-${eventsByKey.size + 1}`, ...data };
          eventsByKey.set(`${data.journeyId}:${data.idempotencyKey}`, rec);
          return rec;
        }),
      },
      guardianChild: { findFirst: jest.fn() },
      journeyPassenger: { findFirst: jest.fn() },
    };
    const auditMock: any = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new MobileJourneyService(prismaMock, crypto, auditMock);
    return { service, prismaMock, auditMock };
  }

  it('blocks unassigned driver from starting or updating another driver journey', async () => {
    const { service, prismaMock } = buildHarness();
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      userId: 'u-driver-1',
      verificationStatus: DriverVerificationStatus.APPROVED,
    });
    prismaMock.journey.findFirst.mockResolvedValue({
      id: 'j-1',
      organizationId: 'org-alpha',
      driverId: 'drv-OTHER',
      status: JourneyStatus.PUBLISHED,
      vehicle: { status: VehicleStatus.APPROVED },
      passengers: [],
    });

    await expect(service.startJourney(driverPrincipal, 'j-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects GPS updates when journey is not ACTIVE', async () => {
    const { service, prismaMock } = buildHarness();
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      userId: 'u-driver-1',
      verificationStatus: DriverVerificationStatus.APPROVED,
    });
    prismaMock.journey.findFirst.mockResolvedValue({
      id: 'j-1',
      organizationId: 'org-alpha',
      driverId: 'drv-1',
      status: JourneyStatus.COMPLETED,
      vehicle: { status: VehicleStatus.APPROVED },
      passengers: [],
    });

    await expect(
      service.submitLocation(driverPrincipal, 'j-1', {
        latitude: 12.97,
        longitude: 77.59,
        recordedAt: new Date().toISOString(),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('handles idempotent pickup/drop retries without duplicating events', async () => {
    const { service, prismaMock } = buildHarness();
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      userId: 'u-driver-1',
      verificationStatus: DriverVerificationStatus.APPROVED,
    });
    prismaMock.journey.findFirst.mockResolvedValue({
      id: 'j-1',
      organizationId: 'org-alpha',
      driverId: 'drv-1',
      status: JourneyStatus.ACTIVE,
      vehicle: { status: VehicleStatus.APPROVED },
      passengers: [{ childId: 'child-1' }],
    });

    const payload = {
      childId: 'child-1',
      eventType: PickupDropEventType.PICKUP,
      idempotencyKey: 'retry-safe-key-001',
      recordedAt: new Date().toISOString(),
    };

    const first = await service.recordPickupDrop(driverPrincipal, 'j-1', payload);
    const second = await service.recordPickupDrop(driverPrincipal, 'j-1', payload);

    expect(first.deduplicated).toBe(false);
    expect(second.deduplicated).toBe(true);
    expect(second.event.id).toBe(first.event.id);
    expect(prismaMock.pickupDropEvent.create).toHaveBeenCalledTimes(1);
  });

  it('blocks unlinked guardian and hides location once journey is COMPLETED', async () => {
    const { service, prismaMock } = buildHarness();

    // Unlinked guardian -> Forbidden
    prismaMock.guardianChild.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.getParentChildActiveJourney(guardianPrincipal, 'child-unlinked'),
    ).rejects.toThrow(ForbiddenException);

    // Linked guardian, COMPLETED journey -> location must be null & UNAVAILABLE
    prismaMock.guardianChild.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    prismaMock.journeyPassenger.findFirst.mockResolvedValueOnce({
      journeyId: 'j-1',
      journey: {
        id: 'j-1',
        status: JourneyStatus.COMPLETED,
        serviceDate: new Date(),
        startedAt: new Date(),
        completedAt: new Date(),
        route: { id: 'r-1', code: 'RT-1', name: 'North' },
        vehicle: { registrationNumber: 'SYN-BUS-101' },
        locationSamples: [
          {
            latitude: 12.97,
            longitude: 77.59,
            accuracyMeters: 5,
            recordedAt: new Date(),
          },
        ],
        pickupDropEvents: [],
      },
    });

    const result = await service.getParentChildActiveJourney(
      guardianPrincipal,
      'child-1',
    );
    expect(result.location).toBeNull();
    expect(result.freshness).toBe(LocationFreshness.UNAVAILABLE);
  });

  it('classifies GPS freshness honestly as LIVE, STALE, or UNAVAILABLE', () => {
    const now = Date.now();
    expect(classifyLocationFreshness(new Date(now - 10_000), now)).toBe(
      LocationFreshness.LIVE,
    );
    expect(classifyLocationFreshness(new Date(now - 90_000), now)).toBe(
      LocationFreshness.STALE,
    );
    expect(classifyLocationFreshness(null, now)).toBe(
      LocationFreshness.UNAVAILABLE,
    );
  });
});
