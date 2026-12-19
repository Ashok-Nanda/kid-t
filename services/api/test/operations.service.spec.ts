import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  GuardianLinkStatus,
  JourneyStatus,
  OrganizationRole,
  ROLE_PERMISSIONS,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { OperationsService } from '../src/modules/operations/operations.service';

describe('OperationsService (Slot 3 Core Transport Operations)', () => {
  const crypto = new CryptoService();
  const orgAdmin: AuthenticatedPrincipal = {
    userId: 'u-admin-1',
    organizationId: 'org-alpha',
    role: OrganizationRole.ORG_ADMIN,
    sessionId: 's-1',
    permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
  };

  function buildHarness() {
    const auditEvents: any[] = [];
    const prismaMock: any = {
      child: {
        create: jest.fn(async ({ data }: any) => ({
          id: 'child-1',
          isActive: true,
          createdAt: new Date(),
          ...data,
        })),
        findMany: jest.fn(),
        findFirst: jest.fn(),
      },
      driver: {
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      driverVerification: {
        create: jest.fn(async ({ data }: any) => ({ id: 'ver-1', ...data })),
        findFirst: jest.fn(),
        update: jest.fn(async ({ where, data }: any) => ({ id: where.id, ...data })),
      },
      vehicle: {
        findFirst: jest.fn(),
      },
      route: {
        findFirst: jest.fn(),
      },
      journey: {
        create: jest.fn(async ({ data }: any) => ({
          id: 'journey-1',
          status: data.status,
          routeId: data.routeId,
          driverId: data.driverId,
          vehicleId: data.vehicleId,
        })),
        findFirst: jest.fn(),
        update: jest.fn(async ({ where, data }: any) => ({
          id: where.id,
          ...data,
        })),
      },
    };
    const auditMock: any = {
      record: jest.fn(async (evt: any) => auditEvents.push(evt)),
    };
    const service = new OperationsService(prismaMock, crypto, auditMock);
    return { service, prismaMock, auditEvents };
  }

  it('encrypts child fullName at rest and records CHILD_CREATED audit event', async () => {
    const { service, prismaMock, auditEvents } = buildHarness();
    const created = await service.createChild(orgAdmin, {
      displayCode: 'SYN-CHILD-009',
      fullName: 'Synthetic Child Nine',
      gradeOrGroup: 'Grade 2',
    });

    const createCall = prismaMock.child.create.mock.calls[0][0].data;
    expect(createCall.fullNameEncrypted).not.toContain('Synthetic Child Nine');
    expect(crypto.decryptField(createCall.fullNameEncrypted)).toBe(
      'Synthetic Child Nine',
    );
    expect(created.fullName).toBe('Synthetic Child Nine');
    expect(auditEvents[0].action).toBe(AuditAction.CHILD_CREATED);
  });

  it('rejects public HTTP/HTTPS URLs for driver verification evidence', async () => {
    const { service } = buildHarness();
    await expect(
      service.submitDriverVerification(orgAdmin, 'drv-1', {
        evidenceObjectKey: 'https://public-bucket.example.com/license.pdf',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks journey creation if driver is unverified or vehicle is not approved', async () => {
    const { service, prismaMock } = buildHarness();
    prismaMock.route.findFirst.mockResolvedValue({
      id: 'rt-1',
      organizationId: 'org-alpha',
      isActive: true,
    });
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      organizationId: 'org-alpha',
      isActive: true,
      verificationStatus: DriverVerificationStatus.PENDING,
    });
    prismaMock.vehicle.findFirst.mockResolvedValue({
      id: 'veh-1',
      organizationId: 'org-alpha',
      capacity: 10,
      status: VehicleStatus.APPROVED,
    });

    await expect(
      service.createJourney(orgAdmin, {
        routeId: 'rt-1',
        driverId: 'drv-1',
        vehicleId: 'veh-1',
        serviceDate: '2026-12-20T07:30:00.000Z',
        passengerChildIds: ['child-1'],
      }),
    ).rejects.toThrow('driver must be active and verification-approved');

    // Now approve driver but leave vehicle pending
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      organizationId: 'org-alpha',
      isActive: true,
      verificationStatus: DriverVerificationStatus.APPROVED,
    });
    prismaMock.vehicle.findFirst.mockResolvedValue({
      id: 'veh-1',
      organizationId: 'org-alpha',
      capacity: 10,
      status: VehicleStatus.PENDING,
    });

    await expect(
      service.createJourney(orgAdmin, {
        routeId: 'rt-1',
        driverId: 'drv-1',
        vehicleId: 'veh-1',
        serviceDate: '2026-12-20T07:30:00.000Z',
        passengerChildIds: ['child-1'],
      }),
    ).rejects.toThrow('vehicle must be approved');
  });

  it('blocks journey creation if a child lacks an active verified guardian link', async () => {
    const { service, prismaMock } = buildHarness();
    prismaMock.route.findFirst.mockResolvedValue({
      id: 'rt-1',
      organizationId: 'org-alpha',
      isActive: true,
    });
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      organizationId: 'org-alpha',
      isActive: true,
      verificationStatus: DriverVerificationStatus.APPROVED,
    });
    prismaMock.vehicle.findFirst.mockResolvedValue({
      id: 'veh-1',
      organizationId: 'org-alpha',
      capacity: 10,
      status: VehicleStatus.APPROVED,
    });
    prismaMock.child.findMany.mockResolvedValue([
      {
        id: 'child-1',
        displayCode: 'SYN-CHILD-001',
        organizationId: 'org-alpha',
        isActive: true,
        guardianLinks: [], // no verified link
      },
    ]);

    await expect(
      service.createJourney(orgAdmin, {
        routeId: 'rt-1',
        driverId: 'drv-1',
        vehicleId: 'veh-1',
        serviceDate: '2026-12-20T07:30:00.000Z',
        passengerChildIds: ['child-1'],
      }),
    ).rejects.toThrow('does not have an active verified guardian link');
  });

  it('creates and publishes a journey when all safety gates pass and rejects cross-tenant or invalid publish', async () => {
    const { service, prismaMock, auditEvents } = buildHarness();
    prismaMock.route.findFirst.mockResolvedValue({
      id: 'rt-1',
      organizationId: 'org-alpha',
      isActive: true,
    });
    prismaMock.driver.findFirst.mockResolvedValue({
      id: 'drv-1',
      organizationId: 'org-alpha',
      isActive: true,
      verificationStatus: DriverVerificationStatus.APPROVED,
    });
    prismaMock.vehicle.findFirst.mockResolvedValue({
      id: 'veh-1',
      organizationId: 'org-alpha',
      capacity: 10,
      status: VehicleStatus.APPROVED,
    });
    prismaMock.child.findMany.mockResolvedValue([
      {
        id: 'child-1',
        displayCode: 'SYN-CHILD-001',
        organizationId: 'org-alpha',
        isActive: true,
        guardianLinks: [{ id: 'gl-1', status: GuardianLinkStatus.VERIFIED }],
      },
    ]);

    const journey = await service.createJourney(orgAdmin, {
      routeId: 'rt-1',
      driverId: 'drv-1',
      vehicleId: 'veh-1',
      serviceDate: '2026-12-20T07:30:00.000Z',
      passengerChildIds: ['child-1'],
    });
    expect(journey.status).toBe(JourneyStatus.PLANNED);
    expect(
      auditEvents.some((e) => e.action === AuditAction.JOURNEY_CREATED),
    ).toBe(true);

    prismaMock.journey.findFirst.mockResolvedValueOnce({
      id: 'journey-1',
      organizationId: 'org-alpha',
      status: JourneyStatus.PLANNED,
    });
    const published = await service.publishJourney(orgAdmin, 'journey-1');
    expect(published.status).toBe(JourneyStatus.PUBLISHED);

    // Publishing an already-published journey must fail
    prismaMock.journey.findFirst.mockResolvedValueOnce({
      id: 'journey-1',
      organizationId: 'org-alpha',
      status: JourneyStatus.PUBLISHED,
    });
    await expect(service.publishJourney(orgAdmin, 'journey-1')).rejects.toThrow(
      BadRequestException,
    );

    // Cross-tenant journey lookup returns NotFoundException
    prismaMock.journey.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.publishJourney(orgAdmin, 'journey-other-org'),
    ).rejects.toThrow(NotFoundException);
  });
});
