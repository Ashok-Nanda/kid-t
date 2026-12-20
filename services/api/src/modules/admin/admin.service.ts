import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuthenticatedPrincipal } from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getOrganization(principal: AuthenticatedPrincipal, ipAddress?: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: principal.organizationId },
      select: {
        id: true,
        slug: true,
        name: true,
        timezone: true,
        status: true,
        createdAt: true,
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.ADMIN_ORG_READ,
      resourceType: 'organization',
      resourceId: organization.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return organization;
  }

  async listMembers(principal: AuthenticatedPrincipal, ipAddress?: string) {
    const memberships = await this.prisma.organizationMembership.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        role: true,
        status: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            displayName: true,
            isActive: true,
          },
        },
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.ADMIN_MEMBERS_READ,
      resourceType: 'organization_membership',
      outcome: 'SUCCESS',
      metadata: { count: memberships.length },
      ipAddress,
    });

    return memberships;
  }

  async listAuditEvents(
    principal: AuthenticatedPrincipal,
    limit = 50,
    ipAddress?: string,
  ) {
    const events = await this.audit.listForOrganization(
      principal.organizationId,
      limit,
    );

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.ADMIN_AUDIT_READ,
      resourceType: 'audit_event',
      outcome: 'SUCCESS',
      metadata: { returnedCount: events.length },
      ipAddress,
    });

    return events;
  }
}
