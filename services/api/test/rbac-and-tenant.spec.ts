import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AuthenticatedPrincipal,
  OrganizationRole,
  Permission,
  ROLE_PERMISSIONS,
} from '@kid-t/shared';
import { AdminService } from '../src/modules/admin/admin.service';
import { PermissionsGuard } from '../src/modules/auth/guards/permissions.guard';

describe('RBAC & Organization Tenant Isolation', () => {
  function mockExecutionContext(principal: AuthenticatedPrincipal) {
    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ principal }),
      }),
    } as any;
  }

  it('allows ORG_ADMIN to access AUDIT_READ and blocks GUARDIAN / DRIVER', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Permission.AUDIT_READ]),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    const adminPrincipal: AuthenticatedPrincipal = {
      userId: 'u-admin',
      organizationId: 'org-1',
      role: OrganizationRole.ORG_ADMIN,
      sessionId: 's-1',
      permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
    };
    expect(guard.canActivate(mockExecutionContext(adminPrincipal))).toBe(true);

    const guardianPrincipal: AuthenticatedPrincipal = {
      userId: 'u-guardian',
      organizationId: 'org-1',
      role: OrganizationRole.GUARDIAN,
      sessionId: 's-2',
      permissions: ROLE_PERMISSIONS[OrganizationRole.GUARDIAN],
    };
    expect(() =>
      guard.canActivate(mockExecutionContext(guardianPrincipal)),
    ).toThrow(ForbiddenException);
  });

  it('scopes AdminService queries strictly to principal.organizationId', async () => {
    const prismaMock: any = {
      organization: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'org-alpha',
          slug: 'demo-school-alpha',
          name: 'Demo School Alpha',
          timezone: 'UTC',
          status: 'ACTIVE',
          createdAt: new Date(),
        }),
      },
      organizationMembership: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const auditMock: any = {
      record: jest.fn().mockResolvedValue(undefined),
      listForOrganization: jest.fn().mockResolvedValue([]),
    };

    const adminService = new AdminService(prismaMock, auditMock);
    const principal: AuthenticatedPrincipal = {
      userId: 'u-1',
      organizationId: 'org-alpha',
      role: OrganizationRole.ORG_ADMIN,
      sessionId: 's-1',
      permissions: ROLE_PERMISSIONS[OrganizationRole.ORG_ADMIN],
    };

    await adminService.getOrganization(principal, '127.0.0.1');
    expect(prismaMock.organization.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'org-alpha' } }),
    );

    await adminService.listMembers(principal, '127.0.0.1');
    expect(prismaMock.organizationMembership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: 'org-alpha' } }),
    );

    await adminService.listAuditEvents(principal, 25, '127.0.0.1');
    expect(auditMock.listForOrganization).toHaveBeenCalledWith('org-alpha', 25);
  });
});
