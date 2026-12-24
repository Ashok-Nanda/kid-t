import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  GuardianLinkStatus,
  IncidentStatus,
  JourneyStatus,
  OrganizationRole,
  SupportTicketStatus,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  CreateMemberDto,
  UpdateMemberDto,
  UpdateOrganizationDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly crypto?: CryptoService,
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

  async updateOrganization(
    principal: AuthenticatedPrincipal,
    dto: UpdateOrganizationDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.organization.findUnique({
      where: { id: principal.organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Organization not found.');
    }

    const updated = await this.prisma.organization.update({
      where: { id: principal.organizationId },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.timezone ? { timezone: dto.timezone.trim() } : {}),
      },
      select: {
        id: true,
        slug: true,
        name: true,
        timezone: true,
        status: true,
        createdAt: true,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.ADMIN_ORG_UPDATED,
      resourceType: 'organization',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      metadata: {
        nameChanged: Boolean(dto.name),
        timezoneChanged: Boolean(dto.timezone),
      },
      ipAddress,
    });

    return updated;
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

  async createMember(
    principal: AuthenticatedPrincipal,
    dto: CreateMemberDto,
    ipAddress?: string,
  ) {
    if (!this.crypto) {
      throw new BadRequestException('Crypto service unavailable.');
    }

    const email = dto.email.trim().toLowerCase();
    const emailBlindIndex = this.crypto.computeBlindIndex(email);

    let phoneNormalized: string | null = null;
    let phoneBlindIndex: string | null = null;
    if (dto.phone) {
      const digits = dto.phone.replace(/\D/g, '');
      phoneNormalized =
        digits.length === 10
          ? `+91${digits}`
          : digits.startsWith('91') && digits.length > 10
            ? `+${digits}`
            : `+${digits}`;
      phoneBlindIndex = this.crypto.computeBlindIndex(phoneNormalized);
    }

    let user = await this.prisma.user.findUnique({
      where: { emailBlindIndex },
    });

    if (!user && phoneBlindIndex) {
      user = await this.prisma.user.findUnique({
        where: { phoneBlindIndex },
      });
    }

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          displayName: dto.displayName.trim(),
          emailEncrypted: this.crypto.encryptField(email),
          emailBlindIndex,
          phoneEncrypted: phoneNormalized
            ? this.crypto.encryptField(phoneNormalized)
            : null,
          phoneBlindIndex,
          passwordHash: await this.crypto.hashPassword(
            this.crypto.generateOpaqueToken(),
          ),
        },
      });
    }

    const existingMembership =
      await this.prisma.organizationMembership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: principal.organizationId,
            userId: user.id,
          },
        },
      });

    if (existingMembership) {
      throw new ConflictException(
        'User already has a membership in this organization.',
      );
    }

    const membership = await this.prisma.organizationMembership.create({
      data: {
        organizationId: principal.organizationId,
        userId: user.id,
        role: dto.role,
        status: 'ACTIVE',
      },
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
      action: AuditAction.ADMIN_MEMBER_CREATED,
      resourceType: 'organization_membership',
      resourceId: membership.id,
      outcome: 'SUCCESS',
      metadata: { assignedRole: dto.role },
      ipAddress,
    });

    return membership;
  }

  async updateMember(
    principal: AuthenticatedPrincipal,
    membershipId: string,
    dto: UpdateMemberDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.organizationMembership.findFirst({
      where: {
        id: membershipId,
        organizationId: principal.organizationId,
      },
    });

    if (!existing) {
      throw new NotFoundException('Organization member not found.');
    }

    if (existing.userId === principal.userId && dto.status === 'REVOKED') {
      throw new BadRequestException('You cannot revoke your own membership.');
    }
    if (
      existing.userId === principal.userId &&
      dto.role &&
      dto.role !== principal.role &&
      principal.role !== OrganizationRole.PLATFORM_ADMIN
    ) {
      throw new BadRequestException('You cannot downgrade your own role.');
    }

    const updated = await this.prisma.organizationMembership.update({
      where: { id: existing.id },
      data: {
        ...(dto.role ? { role: dto.role } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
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
      action: AuditAction.ADMIN_MEMBER_UPDATED,
      resourceType: 'organization_membership',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      metadata: {
        previousRole: existing.role,
        newRole: updated.role,
        previousStatus: existing.status,
        newStatus: updated.status,
      },
      ipAddress,
    });

    return updated;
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

  async getAnalytics(principal: AuthenticatedPrincipal, range: '7d' | '30d' | '90d' = '7d') {
    const days = range === '90d' ? 90 : range === '30d' ? 30 : 7;
    const now = new Date();
    const startDate = new Date(now);
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const orgWhere = { organizationId: principal.organizationId };

    const [
      children,
      drivers,
      vehicles,
      routes,
      journeys,
      recurringRides,
      directRides,
      incidents,
      supportTickets,
      referrals,
    ] = await Promise.all([
      this.prisma.child.findMany({
        where: orgWhere,
        select: {
          id: true,
          isActive: true,
          guardianLinks: {
            where: { status: GuardianLinkStatus.VERIFIED, revokedAt: null },
            select: { id: true },
          },
        },
      }),
      this.prisma.driver.findMany({
        where: orgWhere,
        select: { id: true, verificationStatus: true, isActive: true },
      }),
      this.prisma.vehicle.findMany({
        where: orgWhere,
        select: { id: true, status: true },
      }),
      this.prisma.route.findMany({
        where: orgWhere,
        select: { id: true, isActive: true },
      }),
      this.prisma.journey.findMany({
        where: orgWhere,
        select: { id: true, status: true, serviceDate: true, createdAt: true },
      }),
      this.prisma.recurringRide.findMany({
        where: orgWhere,
        select: { id: true, status: true, startedAt: true },
      }),
      this.prisma.directRide.findMany({
        where: orgWhere,
        select: { id: true, status: true, createdAt: true },
      }),
      this.prisma.incident.findMany({
        where: orgWhere,
        select: { id: true, status: true, createdAt: true },
      }),
      this.prisma.supportTicket.findMany({
        where: orgWhere,
        select: { id: true, status: true, priority: true, createdAt: true },
      }),
      this.prisma.referral.findMany({
        where: orgWhere,
        select: { id: true, status: true },
      }),
    ]);

    const dayBuckets = new Map<
      string,
      { date: string; label: string; totalRides: number; completedRides: number; incidentCount: number }
    >();
    for (let i = 0; i < days; i += 1) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label =
        days <= 7
          ? d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
          : d.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            });
      dayBuckets.set(iso, {
        date: iso,
        label,
        totalRides: 0,
        completedRides: 0,
        incidentCount: 0,
      });
    }

    const addRideToBucket = (dateVal: Date, isCompleted: boolean) => {
      const key = dateVal.toISOString().slice(0, 10);
      const b = dayBuckets.get(key);
      if (b) {
        b.totalRides += 1;
        if (isCompleted) b.completedRides += 1;
      }
    };

    for (const j of journeys) {
      addRideToBucket(j.serviceDate, j.status === JourneyStatus.COMPLETED);
    }
    for (const rr of recurringRides) {
      addRideToBucket(rr.startedAt, rr.status === 'COMPLETED');
    }
    for (const dr of directRides) {
      addRideToBucket(dr.createdAt, dr.status === 'COMPLETED');
    }
    for (const inc of incidents) {
      const key = inc.createdAt.toISOString().slice(0, 10);
      const b = dayBuckets.get(key);
      if (b) b.incidentCount += 1;
    }

    const totalRidesAll =
      journeys.length + recurringRides.length + directRides.length;
    const completedRidesAll =
      journeys.filter((j) => j.status === JourneyStatus.COMPLETED).length +
      recurringRides.filter((r) => r.status === 'COMPLETED').length +
      directRides.filter((d) => d.status === 'COMPLETED').length;

    const completionRatePercent =
      totalRidesAll > 0
        ? Number(((completedRidesAll / totalRidesAll) * 100).toFixed(1))
        : null;

    return {
      range,
      generatedAt: now.toISOString(),
      summary: {
        totalChildren: children.length,
        activeChildren: children.filter((c) => c.isActive).length,
        verifiedChildLinks: children.filter((c) => c.guardianLinks.length > 0)
          .length,
        totalDrivers: drivers.length,
        approvedDrivers: drivers.filter(
          (d) => d.verificationStatus === DriverVerificationStatus.APPROVED,
        ).length,
        pendingDrivers: drivers.filter(
          (d) => d.verificationStatus === DriverVerificationStatus.PENDING,
        ).length,
        totalVehicles: vehicles.length,
        approvedVehicles: vehicles.filter(
          (v) => v.status === VehicleStatus.APPROVED,
        ).length,
        pendingVehicles: vehicles.filter(
          (v) => v.status === VehicleStatus.PENDING,
        ).length,
        totalRoutes: routes.length,
        activeRoutes: routes.filter((r) => r.isActive).length,
        totalJourneys: journeys.length,
        activeJourneys: journeys.filter((j) => j.status === JourneyStatus.ACTIVE)
          .length,
        completedJourneys: journeys.filter(
          (j) => j.status === JourneyStatus.COMPLETED,
        ).length,
        plannedJourneys: journeys.filter(
          (j) => j.status === JourneyStatus.PLANNED,
        ).length,
        totalRecurringRides: recurringRides.length,
        activeRecurringRides: recurringRides.filter(
          (r) => r.status === 'ACTIVE',
        ).length,
        totalDirectRides: directRides.length,
        activeDirectRides: directRides.filter(
          (r) => !['COMPLETED', 'CANCELLED'].includes(r.status),
        ).length,
        openIncidents: incidents.filter((i) => i.status === IncidentStatus.OPEN)
          .length,
        acknowledgedIncidents: incidents.filter(
          (i) => i.status === IncidentStatus.ACKNOWLEDGED,
        ).length,
        resolvedIncidents: incidents.filter(
          (i) => i.status === IncidentStatus.RESOLVED,
        ).length,
        openSupportTickets: supportTickets.filter(
          (t) => t.status === SupportTicketStatus.OPEN,
        ).length,
        inProgressSupportTickets: supportTickets.filter(
          (t) =>
            t.status === SupportTicketStatus.IN_PROGRESS ||
            t.status === SupportTicketStatus.WAITING_ON_USER,
        ).length,
        resolvedSupportTickets: supportTickets.filter(
          (t) =>
            t.status === SupportTicketStatus.RESOLVED ||
            t.status === SupportTicketStatus.CLOSED,
        ).length,
        totalReferrals: referrals.length,
        subscribedReferrals: referrals.filter((r) => r.status === 'SUBSCRIBED')
          .length,
        totalRidesAll,
        completedRidesAll,
        completionRatePercent,
      },
      dailySeries: Array.from(dayBuckets.values()),
    };
  }
}
