import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AuthenticatedPrincipal,
  canAccessPanel,
  getDefaultPanelForRole,
  IncidentCategory,
  IncidentStatus,
  OrganizationRole,
  Permission,
  ROLE_PERMISSIONS,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import { AdminService } from '../src/modules/admin/admin.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { PermissionsGuard } from '../src/modules/auth/guards/permissions.guard';
import { IncidentsService } from '../src/modules/incidents/incidents.service';
import { SupportService } from '../src/modules/support/support.service';

describe('Admin & Support Panels — RBAC, Encrypted Tickets, Masked Lookup, and Analytics', () => {
  it('routes roles to the right default panel and enforces Admin vs Support boundaries', () => {
    expect(getDefaultPanelForRole(OrganizationRole.ORG_ADMIN)).toBe('admin');
    expect(getDefaultPanelForRole(OrganizationRole.PLATFORM_ADMIN)).toBe('admin');
    expect(getDefaultPanelForRole(OrganizationRole.SUPPORT_AGENT)).toBe('support');
    expect(getDefaultPanelForRole(OrganizationRole.SAFETY_REVIEWER)).toBe('support');

    expect(canAccessPanel(OrganizationRole.ORG_ADMIN, 'admin')).toBe(true);
    expect(canAccessPanel(OrganizationRole.ORG_ADMIN, 'support')).toBe(true);
    expect(canAccessPanel(OrganizationRole.SUPPORT_AGENT, 'support')).toBe(true);
    expect(canAccessPanel(OrganizationRole.SUPPORT_AGENT, 'admin')).toBe(false);
    expect(canAccessPanel(OrganizationRole.SAFETY_REVIEWER, 'admin')).toBe(false);
  });

  it('blocks SUPPORT_AGENT from admin-only permissions while permitting support & incident triage', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Permission.USER_MANAGE]),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    const supportPrincipal: AuthenticatedPrincipal = {
      userId: 'u-support',
      organizationId: 'org-1',
      role: OrganizationRole.SUPPORT_AGENT,
      sessionId: 's-sup',
      permissions: ROLE_PERMISSIONS[OrganizationRole.SUPPORT_AGENT],
    };

    expect(() =>
      guard.canActivate({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ principal: supportPrincipal }) }),
      } as any),
    ).toThrow(ForbiddenException);

    const incidentReflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Permission.INCIDENT_MANAGE]),
    } as unknown as Reflector;
    const incidentGuard = new PermissionsGuard(incidentReflector);
    expect(
      incidentGuard.canActivate({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ principal: supportPrincipal }) }),
      } as any),
    ).toBe(true);
  });

  it('runs end-to-end support ticket encryption, audited masked lookup, incident triage, and real analytics', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const auth = new AuthService(prisma, crypto, audit);
    const admin = new AdminService(prisma, audit, crypto);
    const support = new SupportService(prisma, crypto, audit);
    const incidents = new IncidentsService(prisma, audit);

    const supportLogin = await auth.login(
      'support@kidt-auto.example',
      'ChangeMe!SyntheticSupport2026',
    );
    const supportPrincipal = await auth.verifyAccessToken(
      supportLogin.accessToken,
    );
    expect(supportPrincipal.role).toBe(OrganizationRole.SUPPORT_AGENT);

    // 1. Support Agent creates an encrypted ticket and replies
    const ticket = await support.createTicket(
      supportPrincipal,
      {
        category: SupportTicketCategory.RIDE_DELAY,
        priority: SupportTicketPriority.HIGH,
        subject: 'Auto running 10 mins late at Green Park',
        description: 'Parent called regarding morning auto delay.',
      },
      '127.0.0.1',
    );
    expect(ticket.status).toBe(SupportTicketStatus.OPEN);
    expect(ticket.description).toBe(
      'Parent called regarding morning auto delay.',
    );

    const replied = await support.replyToTicket(
      supportPrincipal,
      ticket.id,
      { message: 'Driver contacted; ETA 4 mins.' },
      '127.0.0.1',
    );
    expect(replied.messages).toHaveLength(1);
    expect(replied.status).toBe(SupportTicketStatus.IN_PROGRESS);

    // 2. Data-minimized support lookup masks child name and records audit event
    const lookup = await support.lookup(supportPrincipal, 'KID-001', '127.0.0.1');
    expect(lookup.children).toHaveLength(1);
    expect(lookup.children[0].displayCode).toBe('KID-001');
    expect(lookup.children[0].maskedName).not.toContain('Aarav');

    // 3. Support Agent resolves an incident
    const inc = await incidents.reportIncident(supportPrincipal, {
      category: IncidentCategory.LATE_JOURNEY,
      summary: 'Traffic congestion near Junction',
    });
    const resolved = await incidents.updateIncident(supportPrincipal, inc.id, {
      status: IncidentStatus.RESOLVED,
      resolutionNotes: 'Parent notified via support call.',
    });
    expect(resolved.status).toBe(IncidentStatus.RESOLVED);

    // 4. Admin updates org settings, adds staff member, and fetches real analytics
    const adminLogin = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const adminPrincipal = await auth.verifyAccessToken(adminLogin.accessToken);

    const updatedOrg = await admin.updateOrganization(adminPrincipal, {
      name: 'Kid T Bengaluru Ops',
    });
    expect(updatedOrg.name).toBe('Kid T Bengaluru Ops');

    const newStaff = await admin.createMember(adminPrincipal, {
      displayName: 'Kavya Safety',
      email: 'kavya.safety@kidt-auto.example',
      role: OrganizationRole.SAFETY_REVIEWER,
    });
    expect(newStaff.role).toBe(OrganizationRole.SAFETY_REVIEWER);

    const analytics = await admin.getAnalytics(adminPrincipal, '7d');
    expect(analytics.dailySeries).toHaveLength(7);
    expect(analytics.summary.totalChildren).toBeGreaterThanOrEqual(1);
    expect(analytics.summary.inProgressSupportTickets).toBe(1);
    expect(analytics.summary.resolvedIncidents).toBe(1);
  });
});
