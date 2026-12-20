import { NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  IncidentCategory,
  IncidentStatus,
  OrganizationRole,
  ROLE_PERMISSIONS,
} from '@kid-t/shared';
import { IncidentsService } from '../src/modules/incidents/incidents.service';
import { LocationCacheService } from '../src/modules/journeys/location-cache.service';

describe('Slot 5 Quality, Safety & Pilot Readiness Gates', () => {
  const orgAdmin: AuthenticatedPrincipal = {
    userId: 'u-admin-1',
    organizationId: 'org-alpha',
    role: OrganizationRole.ORG_ADMIN,
    sessionId: 's-1',
    permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
  };

  describe('LocationCacheService (Ephemeral TTL & Purge on Completion)', () => {
    it('expires cached coordinates after TTL and purges immediately on clear()', () => {
      const cache = new LocationCacheService(60_000);
      const t0 = 1_700_000_000_000;

      cache.set(
        'j-1',
        {
          latitude: 12.97,
          longitude: 77.59,
          accuracyMeters: 6,
          recordedAt: new Date(t0),
        },
        60_000,
        t0,
      );

      expect(cache.get('j-1', t0 + 30_000)).not.toBeNull();
      // Expired after TTL
      expect(cache.get('j-1', t0 + 60_001)).toBeNull();

      // Immediate purge on journey completion
      cache.set(
        'j-2',
        {
          latitude: 12.97,
          longitude: 77.59,
          accuracyMeters: 6,
          recordedAt: new Date(t0),
        },
        60_000,
        t0,
      );
      cache.clear('j-2');
      expect(cache.get('j-2', t0 + 1_000)).toBeNull();
    });
  });

  describe('IncidentsService (Exception Handling & Tenant Isolation)', () => {
    it('reports and resolves incidents with audit trail and blocks cross-tenant updates', async () => {
      const auditEvents: any[] = [];
      const prismaMock: any = {
        journey: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'j-1',
            organizationId: 'org-alpha',
          }),
        },
        incident: {
          create: jest.fn(async ({ data }: any) => ({ id: 'inc-1', ...data })),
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
      const service = new IncidentsService(prismaMock, auditMock);

      const created = await service.reportIncident(orgAdmin, {
        journeyId: 'j-1',
        category: IncidentCategory.GPS_OUTAGE,
        summary: 'GPS signal dropped for 2 minutes in tunnel',
      });
      expect(created.status).toBe(IncidentStatus.OPEN);
      expect(auditEvents[0].action).toBe(AuditAction.INCIDENT_REPORTED);

      // Cross-tenant resolution attempt must fail with NotFoundException
      prismaMock.incident.findFirst.mockResolvedValueOnce(null);
      await expect(
        service.updateIncident(orgAdmin, 'inc-other-org', {
          status: IncidentStatus.RESOLVED,
          resolutionNotes: 'Cross-tenant attempt',
        }),
      ).rejects.toThrow(NotFoundException);

      // Same-tenant resolution succeeds and records audit
      prismaMock.incident.findFirst.mockResolvedValueOnce({
        id: 'inc-1',
        organizationId: 'org-alpha',
        status: IncidentStatus.OPEN,
      });
      const resolved = await service.updateIncident(orgAdmin, 'inc-1', {
        status: IncidentStatus.RESOLVED,
        resolutionNotes: 'Driver signal restored and verified.',
      });
      expect(resolved.status).toBe(IncidentStatus.RESOLVED);
      expect(
        auditEvents.some((e) => e.action === AuditAction.INCIDENT_UPDATED),
      ).toBe(true);
    });
  });
});
