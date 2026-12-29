import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  hasPermission,
  IncidentStatus,
  JourneyStatus,
  LocationFreshness,
  Permission,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CreateSupportTicketDto,
  ReplySupportTicketDto,
  UpdateSupportTicketDto,
} from './dto/support.dto';

function maskPhone(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length <= 4) return '••••';
  return `${trimmed.slice(0, 3)}•••••${trimmed.slice(-4)}`;
}

function maskEmail(raw?: string | null): string | null {
  if (!raw) return null;
  const [local, domain] = raw.split('@');
  if (!domain) return '***';
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

function maskChildName(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => (part.length <= 1 ? part : `${part[0]}${'*'.repeat(Math.min(part.length - 1, 4))}`))
    .join(' ');
}

function computeFreshness(recordedAt?: Date | null): LocationFreshness {
  if (!recordedAt) return LocationFreshness.UNAVAILABLE;
  const ageMs = Date.now() - recordedAt.getTime();
  if (ageMs <= 45_000) return LocationFreshness.LIVE;
  if (ageMs <= 5 * 60_000) return LocationFreshness.STALE;
  return LocationFreshness.UNAVAILABLE;
}

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  async getOverview(principal: AuthenticatedPrincipal) {
    const orgWhere = { organizationId: principal.organizationId };
    const [
      tickets,
      incidents,
      activeJourneys,
      activeRecurringRides,
      activeDirectRides,
      pendingManualConfirmations,
      failedDeliveries,
    ] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where: orgWhere,
        select: { id: true, status: true, priority: true, assignedToUserId: true },
      }),
      this.prisma.incident.findMany({
        where: orgWhere,
        select: { id: true, status: true },
      }),
      this.prisma.journey.count({
        where: { ...orgWhere, status: JourneyStatus.ACTIVE },
      }),
      this.prisma.recurringRide.count({
        where: { ...orgWhere, status: 'ACTIVE' },
      }),
      this.prisma.directRide.count({
        where: { ...orgWhere, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
      }),
      this.prisma.manualConfirmationRequest.count({
        where: { ...orgWhere, status: 'PENDING' },
      }),
      this.prisma.notificationDelivery.count({
        where: {
          status: 'FAILED',
          notification: orgWhere,
        },
      }),
    ]);

    return {
      openTickets: tickets.filter((t) => t.status === SupportTicketStatus.OPEN).length,
      inProgressTickets: tickets.filter(
        (t) =>
          t.status === SupportTicketStatus.IN_PROGRESS ||
          t.status === SupportTicketStatus.WAITING_ON_USER,
      ).length,
      resolvedTickets: tickets.filter(
        (t) =>
          t.status === SupportTicketStatus.RESOLVED ||
          t.status === SupportTicketStatus.CLOSED,
      ).length,
      urgentTickets: tickets.filter(
        (t) =>
          (t.priority === SupportTicketPriority.URGENT ||
            t.priority === SupportTicketPriority.HIGH) &&
          t.status !== SupportTicketStatus.RESOLVED &&
          t.status !== SupportTicketStatus.CLOSED,
      ).length,
      unassignedTickets: tickets.filter(
        (t) =>
          !t.assignedToUserId &&
          t.status !== SupportTicketStatus.RESOLVED &&
          t.status !== SupportTicketStatus.CLOSED,
      ).length,
      openIncidents: incidents.filter((i) => i.status === IncidentStatus.OPEN).length,
      acknowledgedIncidents: incidents.filter(
        (i) => i.status === IncidentStatus.ACKNOWLEDGED,
      ).length,
      activeJourneys,
      activeRecurringRides,
      activeDirectRides,
      pendingManualConfirmations,
      failedDeliveries,
    };
  }

  async listTickets(
    principal: AuthenticatedPrincipal,
    filters?: {
      status?: string;
      priority?: string;
      category?: string;
      assignedToMe?: boolean;
      search?: string;
    },
  ) {
    const canReadAll = hasPermission(principal.role, Permission.SUPPORT_READ);
    const where: any = {
      organizationId: principal.organizationId,
      ...(canReadAll ? {} : { createdByUserId: principal.userId }),
      ...(filters?.status && filters.status !== 'ALL' ? { status: filters.status } : {}),
      ...(filters?.priority && filters.priority !== 'ALL'
        ? { priority: filters.priority }
        : {}),
      ...(filters?.category && filters.category !== 'ALL'
        ? { category: filters.category }
        : {}),
      ...(filters?.assignedToMe ? { assignedToUserId: principal.userId } : {}),
    };

    const rows = await this.prisma.supportTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: {
          select: {
            id: true,
            displayName: true,
            memberships: {
              where: { organizationId: principal.organizationId },
              select: { role: true },
            },
          },
        },
        assignedTo: {
          select: { id: true, displayName: true },
        },
        journey: {
          select: {
            id: true,
            status: true,
            route: { select: { code: true, name: true } },
          },
        },
        _count: { select: { messages: true } },
      },
    });

    const q = filters?.search?.trim().toLowerCase();
    return rows
      .map((t) => ({
        id: t.id,
        category: t.category,
        priority: t.priority,
        status: t.status,
        subject: t.subject,
        description: this.crypto.decryptField(t.descriptionEncrypted),
        journeyId: t.journeyId,
        journey: t.journey,
        createdBy: {
          id: t.createdBy.id,
          displayName: t.createdBy.displayName,
          role: t.createdBy.memberships[0]?.role ?? null,
        },
        assignedTo: t.assignedTo,
        messageCount: t._count.messages,
        resolvedAt: t.resolvedAt,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      }))
      .filter((t) => {
        if (!q) return true;
        return (
          t.subject.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.createdBy.displayName.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      });
  }

  async getTicketDetail(principal: AuthenticatedPrincipal, ticketId: string) {
    const canReadAll = hasPermission(principal.role, Permission.SUPPORT_READ);
    const ticket = await this.prisma.supportTicket.findFirst({
      where: {
        id: ticketId,
        organizationId: principal.organizationId,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            displayName: true,
            memberships: {
              where: { organizationId: principal.organizationId },
              select: { role: true },
            },
          },
        },
        assignedTo: { select: { id: true, displayName: true } },
        journey: {
          select: {
            id: true,
            status: true,
            route: { select: { code: true, name: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: {
              select: {
                id: true,
                displayName: true,
                memberships: {
                  where: { organizationId: principal.organizationId },
                  select: { role: true },
                },
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (!canReadAll && ticket.createdByUserId !== principal.userId) {
      throw new ForbiddenException('You can only view your own support tickets.');
    }

    return {
      id: ticket.id,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      subject: ticket.subject,
      description: this.crypto.decryptField(ticket.descriptionEncrypted),
      journeyId: ticket.journeyId,
      journey: ticket.journey,
      createdBy: {
        id: ticket.createdBy.id,
        displayName: ticket.createdBy.displayName,
        role: ticket.createdBy.memberships[0]?.role ?? null,
      },
      assignedTo: ticket.assignedTo,
      resolvedAt: ticket.resolvedAt,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      messages: ticket.messages.map((m) => ({
        id: m.id,
        senderUserId: m.senderUserId,
        senderName: m.sender.displayName,
        senderRole: m.sender.memberships[0]?.role ?? null,
        message: this.crypto.decryptField(m.messageEncrypted),
        createdAt: m.createdAt,
      })),
    };
  }

  async createTicket(
    principal: AuthenticatedPrincipal,
    dto: CreateSupportTicketDto,
    ipAddress?: string,
  ) {
    if (dto.journeyId) {
      const journey = await this.prisma.journey.findFirst({
        where: { id: dto.journeyId, organizationId: principal.organizationId },
      });
      if (!journey) {
        throw new NotFoundException('Journey not found in organization.');
      }
    }

    let creatorId = principal.userId;
    if (dto.onBehalfOfUserId && dto.onBehalfOfUserId !== principal.userId) {
      if (!hasPermission(principal.role, Permission.SUPPORT_MANAGE)) {
        throw new ForbiddenException(
          'Only support or admin staff can file tickets on behalf of another user.',
        );
      }
      const member = await this.prisma.organizationMembership.findFirst({
        where: {
          organizationId: principal.organizationId,
          userId: dto.onBehalfOfUserId,
          status: 'ACTIVE',
        },
      });
      if (!member) {
        throw new BadRequestException('Target user does not belong to this organization.');
      }
      creatorId = dto.onBehalfOfUserId;
    }

    const created = await this.prisma.supportTicket.create({
      data: {
        organizationId: principal.organizationId,
        createdByUserId: creatorId,
        assignedToUserId: hasPermission(principal.role, Permission.SUPPORT_MANAGE)
          ? principal.userId
          : null,
        journeyId: dto.journeyId ?? null,
        category: dto.category,
        priority: dto.priority ?? SupportTicketPriority.NORMAL,
        status: SupportTicketStatus.OPEN,
        subject: dto.subject.trim(),
        descriptionEncrypted: this.crypto.encryptField(dto.description.trim()),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.SUPPORT_TICKET_CREATED,
      resourceType: 'support_ticket',
      resourceId: created.id,
      outcome: 'SUCCESS',
      metadata: {
        category: dto.category,
        priority: created.priority,
        onBehalfOfUserId: creatorId !== principal.userId ? creatorId : undefined,
      },
      ipAddress,
    });

    if (this.notifications) {
      if (creatorId !== principal.userId) {
        await this.notifications.notifyUser({
          organizationId: principal.organizationId,
          userId: creatorId,
          journeyId: dto.journeyId ?? null,
          eventType: 'SUPPORT_TICKET_CREATED',
          title: 'Support Ticket Opened for You',
          body: `Kid T Support opened ticket "${created.subject}". Check updates anytime in the app.`,
          priority: 'NORMAL',
          deepLink: 'notifications',
        });
      } else if (this.prisma.organizationMembership?.findMany) {
        const staffMembers = await this.prisma.organizationMembership.findMany({
          where: {
            organizationId: principal.organizationId,
            status: 'ACTIVE',
            role: { in: ['ORG_ADMIN', 'PLATFORM_ADMIN', 'SUPPORT_AGENT'] },
          },
          select: { userId: true },
        });
        const staffIds = staffMembers
          .map((m: { userId: string }) => m.userId)
          .filter((uid: string) => uid !== principal.userId);
        if (staffIds.length > 0) {
          await this.notifications.notifyUsers({
            organizationId: principal.organizationId,
            userIds: staffIds,
            journeyId: dto.journeyId ?? null,
            eventType: 'SUPPORT_TICKET_CREATED',
            title: `New Support Ticket (${created.priority})`,
            body: `Ticket "${created.subject}" requires Support review.`,
            priority:
              created.priority === SupportTicketPriority.URGENT ||
              created.priority === SupportTicketPriority.HIGH
                ? 'HIGH'
                : 'NORMAL',
            deepLink: 'support-tickets',
          });
        }
      }
    }

    return this.getTicketDetail(principal, created.id);
  }

  async replyToTicket(
    principal: AuthenticatedPrincipal,
    ticketId: string,
    dto: ReplySupportTicketDto,
    ipAddress?: string,
  ) {
    const canManage = hasPermission(principal.role, Permission.SUPPORT_MANAGE);
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, organizationId: principal.organizationId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (!canManage && ticket.createdByUserId !== principal.userId) {
      throw new ForbiddenException('You can only reply to your own support tickets.');
    }

    await this.prisma.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        senderUserId: principal.userId,
        messageEncrypted: this.crypto.encryptField(dto.message.trim()),
      },
    });

    if (canManage && ticket.status === SupportTicketStatus.OPEN) {
      await this.prisma.supportTicket.update({
        where: { id: ticket.id },
        data: {
          status: SupportTicketStatus.IN_PROGRESS,
          assignedToUserId: ticket.assignedToUserId ?? principal.userId,
        },
      });
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.SUPPORT_TICKET_REPLIED,
      resourceType: 'support_ticket',
      resourceId: ticket.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    if (this.notifications) {
      if (canManage && ticket.createdByUserId !== principal.userId) {
        await this.notifications.notifyUser({
          organizationId: principal.organizationId,
          userId: ticket.createdByUserId,
          journeyId: ticket.journeyId ?? null,
          eventType: 'SUPPORT_TICKET_REPLY',
          title: 'New Reply from Kid T Support',
          body: `Support replied on your ticket "${ticket.subject}". Open Kid T to view the response.`,
          priority: 'HIGH',
          deepLink: 'notifications',
        });
      } else if (
        !canManage &&
        ticket.assignedToUserId &&
        ticket.assignedToUserId !== principal.userId
      ) {
        await this.notifications.notifyUser({
          organizationId: principal.organizationId,
          userId: ticket.assignedToUserId,
          journeyId: ticket.journeyId ?? null,
          eventType: 'SUPPORT_TICKET_REPLY',
          title: 'User Replied on Assigned Ticket',
          body: `New reply received on "${ticket.subject}".`,
          priority: 'NORMAL',
          deepLink: 'support-tickets',
        });
      }
    }

    return this.getTicketDetail(principal, ticket.id);
  }

  async updateTicket(
    principal: AuthenticatedPrincipal,
    ticketId: string,
    dto: UpdateSupportTicketDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, organizationId: principal.organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Support ticket not found.');
    }

    if (dto.assignedToUserId) {
      const assignee = await this.prisma.organizationMembership.findFirst({
        where: {
          organizationId: principal.organizationId,
          userId: dto.assignedToUserId,
          status: 'ACTIVE',
        },
      });
      if (!assignee) {
        throw new BadRequestException('Assigned staff member not found in organization.');
      }
    }

    const nextStatus = dto.status ?? existing.status;
    const isResolved =
      nextStatus === SupportTicketStatus.RESOLVED ||
      nextStatus === SupportTicketStatus.CLOSED;

    await this.prisma.supportTicket.update({
      where: { id: existing.id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
        ...(dto.assignedToUserId !== undefined
          ? { assignedToUserId: dto.assignedToUserId }
          : {}),
        resolvedAt: isResolved ? existing.resolvedAt ?? new Date() : null,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.SUPPORT_TICKET_UPDATED,
      resourceType: 'support_ticket',
      resourceId: existing.id,
      outcome: 'SUCCESS',
      metadata: {
        status: nextStatus,
        priority: dto.priority ?? existing.priority,
        assignedToUserId: dto.assignedToUserId,
      },
      ipAddress,
    });

    if (
      this.notifications &&
      dto.status &&
      dto.status !== existing.status &&
      existing.createdByUserId !== principal.userId
    ) {
      await this.notifications.notifyUser({
        organizationId: principal.organizationId,
        userId: existing.createdByUserId,
        journeyId: existing.journeyId ?? null,
        eventType: 'SUPPORT_TICKET_UPDATED',
        title: isResolved
          ? 'Support Ticket Resolved'
          : 'Support Ticket Status Updated',
        body: `Your ticket "${existing.subject}" is now ${String(nextStatus).replace(/_/g, ' ')}.`,
        priority:
          isResolved || nextStatus === SupportTicketStatus.WAITING_ON_USER
            ? 'HIGH'
            : 'NORMAL',
        deepLink: 'notifications',
      });
    }

    return this.getTicketDetail(principal, existing.id);
  }

  async lookup(
    principal: AuthenticatedPrincipal,
    rawQuery: string,
    ipAddress?: string,
  ) {
    const q = rawQuery.trim().toLowerCase();
    const orgWhere = { organizationId: principal.organizationId };

    const [members, children, drivers, journeys, directRides] = await Promise.all([
      this.prisma.organizationMembership.findMany({
        where: { ...orgWhere, role: 'GUARDIAN' },
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              emailEncrypted: true,
              phoneEncrypted: true,
              guardianLinks: {
                where: { ...orgWhere, status: 'VERIFIED', revokedAt: null },
                select: { id: true },
              },
            },
          },
        },
      }),
      this.prisma.child.findMany({
        where: orgWhere,
        include: {
          guardianLinks: {
            where: { status: 'VERIFIED', revokedAt: null },
            select: { id: true },
          },
        },
      }),
      this.prisma.driver.findMany({
        where: orgWhere,
        include: {
          user: { select: { id: true, displayName: true, phoneEncrypted: true } },
        },
      }),
      this.prisma.journey.findMany({
        where: orgWhere,
        orderBy: { serviceDate: 'desc' },
        take: 25,
        include: {
          route: { select: { code: true, name: true } },
          driver: { select: { user: { select: { displayName: true } } } },
          vehicle: { select: { registrationNumber: true } },
          passengers: { select: { childId: true } },
        },
      }),
      this.prisma.directRide.findMany({
        where: orgWhere,
        orderBy: { createdAt: 'desc' },
        take: 25,
        select: {
          id: true,
          childDisplayCode: true,
          status: true,
          driverName: true,
          autoRegistration: true,
          createdAt: true,
        },
      }),
    ]);

    const parentResults = members
      .filter((m) => {
        if (!q) return true;
        return m.user.displayName.toLowerCase().includes(q);
      })
      .slice(0, 15)
      .map((m) => {
        const phone = m.user.phoneEncrypted
          ? this.crypto.decryptField(m.user.phoneEncrypted)
          : null;
        const email = m.user.emailEncrypted
          ? this.crypto.decryptField(m.user.emailEncrypted)
          : null;
        return {
          userId: m.user.id,
          displayName: m.user.displayName,
          status: m.status,
          maskedPhone: maskPhone(phone),
          maskedEmail: maskEmail(email),
          verifiedChildrenCount: m.user.guardianLinks.length,
        };
      });

    const childResults = children
      .map((c) => {
        const decryptedName = this.crypto.decryptField(c.fullNameEncrypted);
        return { row: c, decryptedName };
      })
      .filter(({ row, decryptedName }) => {
        if (!q) return true;
        return (
          row.displayCode.toLowerCase().includes(q) ||
          decryptedName.toLowerCase().includes(q) ||
          (row.gradeOrGroup ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 15)
      .map(({ row, decryptedName }) => ({
        id: row.id,
        displayCode: row.displayCode,
        maskedName: maskChildName(decryptedName),
        pickupZone: row.gradeOrGroup ?? 'Unassigned',
        verifiedGuardiansCount: row.guardianLinks.length,
        isActive: row.isActive,
      }));

    const driverResults = drivers
      .filter((d) => {
        if (!q) return true;
        return (d.displayName ?? d.user.displayName).toLowerCase().includes(q);
      })
      .slice(0, 15)
      .map((d) => {
        const phone = d.phoneEncrypted
          ? this.crypto.decryptField(d.phoneEncrypted)
          : d.user.phoneEncrypted
            ? this.crypto.decryptField(d.user.phoneEncrypted)
            : null;
        return {
          id: d.id,
          userId: d.userId,
          displayName: d.displayName ?? d.user.displayName,
          verificationStatus: d.verificationStatus,
          availabilityStatus: d.availabilityStatus,
          maskedPhone: maskPhone(phone),
        };
      });

    const rideResults = [
      ...journeys
        .filter((j) => {
          if (!q) return true;
          return (
            j.route.code.toLowerCase().includes(q) ||
            j.route.name.toLowerCase().includes(q) ||
            j.driver.user.displayName.toLowerCase().includes(q) ||
            j.vehicle.registrationNumber.toLowerCase().includes(q)
          );
        })
        .map((j) => ({
          id: j.id,
          kind: 'JOURNEY' as const,
          reference: j.route.code,
          title: j.route.name,
          status: j.status,
          driverName: j.driver.user.displayName,
          autoRegistration: j.vehicle.registrationNumber,
          timestamp: j.serviceDate,
        })),
      ...directRides
        .filter((dr) => {
          if (!q) return true;
          return (
            dr.childDisplayCode.toLowerCase().includes(q) ||
            (dr.driverName ?? '').toLowerCase().includes(q) ||
            (dr.autoRegistration ?? '').toLowerCase().includes(q)
          );
        })
        .map((dr) => ({
          id: dr.id,
          kind: 'DIRECT_RIDE' as const,
          reference: dr.childDisplayCode,
          title: `Direct Auto Ride (${dr.childDisplayCode})`,
          status: dr.status,
          driverName: dr.driverName ?? 'Unassigned',
          autoRegistration: dr.autoRegistration ?? 'Pending',
          timestamp: dr.createdAt,
        })),
    ].slice(0, 15);

    const totalResults =
      parentResults.length +
      childResults.length +
      driverResults.length +
      rideResults.length;

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.SUPPORT_LOOKUP_PERFORMED,
      resourceType: 'support_lookup',
      outcome: 'SUCCESS',
      metadata: { queryLength: q.length, totalResults },
      ipAddress,
    });

    return {
      query: rawQuery.trim(),
      parents: parentResults,
      children: childResults,
      drivers: driverResults,
      rides: rideResults,
    };
  }

  async listLiveRides(principal: AuthenticatedPrincipal) {
    const [journeys, recurringRides, directRides] = await Promise.all([
      this.prisma.journey.findMany({
        where: {
          organizationId: principal.organizationId,
          status: { in: [JourneyStatus.PUBLISHED, JourneyStatus.ACTIVE] },
        },
        orderBy: { serviceDate: 'desc' },
        include: {
          route: {
            select: {
              code: true,
              name: true,
              stops: {
                orderBy: { sequence: 'asc' },
                take: 1,
                select: { latitude: true, longitude: true, name: true },
              },
            },
          },
          driver: { select: { user: { select: { displayName: true } } } },
          vehicle: { select: { registrationNumber: true } },
          passengers: { select: { childId: true } },
          locationSamples: {
            orderBy: { recordedAt: 'desc' },
            take: 1,
            select: { latitude: true, longitude: true, speedKmh: true, recordedAt: true },
          },
        },
      }),
      this.prisma.recurringRide.findMany({
        where: { organizationId: principal.organizationId, status: 'ACTIVE' },
        orderBy: { startedAt: 'desc' },
        include: {
          route: { select: { code: true, name: true } },
          driver: { select: { displayName: true, user: { select: { displayName: true } } } },
        },
      }),
      this.prisma.directRide.findMany({
        where: {
          organizationId: principal.organizationId,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          childDisplayCode: true,
          status: true,
          driverName: true,
          autoRegistration: true,
          latestLatitude: true,
          latestLongitude: true,
          latestLocationAt: true,
        },
      }),
    ]);

    return {
      journeys: journeys.map((j) => {
        const sample = j.locationSamples[0] ?? null;
        return {
          id: j.id,
          routeCode: j.route.code,
          routeName: j.route.name,
          status: j.status,
          driverName: j.driver.user.displayName,
          autoRegistration: j.vehicle.registrationNumber,
          passengerCount: j.passengers.length,
          freshness: computeFreshness(sample?.recordedAt ?? null),
          latestLocation: sample
            ? {
                latitude: sample.latitude,
                longitude: sample.longitude,
                speedKmh: sample.speedKmh,
                recordedAt: sample.recordedAt,
              }
            : j.route.stops[0]
              ? {
                  latitude: j.route.stops[0].latitude,
                  longitude: j.route.stops[0].longitude,
                  speedKmh: null,
                  recordedAt: null,
                }
              : null,
        };
      }),
      recurringRides: recurringRides.map((r) => ({
        id: r.id,
        routeCode: r.route.code,
        routeName: r.route.name,
        direction: r.direction,
        status: r.status,
        driverName: r.driver.displayName ?? r.driver.user.displayName,
        freshness: computeFreshness(r.latestLocationAt),
        latitude: r.latestLatitude,
        longitude: r.latestLongitude,
        speedKmh: r.latestSpeedKmh,
        etaSecondsToNextStop: r.etaSecondsToNextStop,
        recordedAt: r.latestLocationAt,
      })),
      directRides: directRides.map((d) => ({
        id: d.id,
        childDisplayCode: d.childDisplayCode,
        status: d.status,
        driverName: d.driverName,
        autoRegistration: d.autoRegistration,
        freshness: computeFreshness(d.latestLocationAt),
        latitude: d.latestLatitude,
        longitude: d.latestLongitude,
        recordedAt: d.latestLocationAt,
      })),
    };
  }

  async listDriverTripHistory(
    principal: AuthenticatedPrincipal,
    filters?: { driverId?: string; date?: string },
  ) {
    let dateFilter: { gte: Date; lt: Date } | undefined;
    if (filters?.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date.trim())) {
      const [y, m, d] = filters.date
        .trim()
        .split('-')
        .map((p) => parseInt(p, 10));
      const dayStart = new Date(y, m - 1, d, 0, 0, 0, 0);
      const dayEnd = new Date(y, m - 1, d + 1, 0, 0, 0, 0);
      dateFilter = { gte: dayStart, lt: dayEnd };
    }

    const [drivers, rows] = await Promise.all([
      this.prisma.driver.findMany({
        where: { organizationId: principal.organizationId, isActive: true },
        include: { user: { select: { displayName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.driverTripSummary.findMany({
        where: {
          organizationId: principal.organizationId,
          ...(filters?.driverId && filters.driverId !== 'ALL'
            ? { driverId: filters.driverId }
            : {}),
          ...(dateFilter ? { startedAt: dateFilter } : {}),
        },
        include: {
          driver: {
            select: {
              id: true,
              displayName: true,
              user: { select: { displayName: true } },
            },
          },
        },
        orderBy: { completedAt: 'desc' },
        take: 100,
      }),
    ]);

    return {
      drivers: drivers.map((d: any) => ({
        id: d.id,
        displayName: d.displayName ?? d.user?.displayName ?? 'Auto Driver',
      })),
      trips: rows.map((row: any, idx: number) => {
        const startedAtDate =
          row.startedAt instanceof Date
            ? row.startedAt
            : new Date(row.startedAt);
        const yyyy = startedAtDate.getFullYear();
        const mm = String(startedAtDate.getMonth() + 1).padStart(2, '0');
        const dd = String(startedAtDate.getDate()).padStart(2, '0');
        const rawStudents = Array.isArray(row.studentSummaries)
          ? row.studentSummaries
          : [];
        const studentSummaries = rawStudents.map((s: any) => {
          const evType = (s.eventType ?? 'PICKUP').toString().toUpperCase();
          return {
            childId: s.childId ?? null,
            childName: s.childName ?? 'Child',
            childCode: s.childCode ?? null,
            pickupLocation:
              s.pickupLocation ?? (evType === 'PICKUP' ? s.stopName : 'Start Stop'),
            dropLocation:
              s.dropLocation ?? (evType === 'DROP' ? s.stopName : 'Destination Gate'),
            pickupTime:
              s.pickupTime ??
              (evType === 'PICKUP' && s.status === 'COMPLETED'
                ? s.timeLabel
                : null),
            dropTime:
              s.dropTime ??
              (evType === 'DROP' && s.status === 'COMPLETED'
                ? s.timeLabel
                : null),
            pickupRecordedLat: s.pickupRecordedLat ?? null,
            pickupRecordedLng: s.pickupRecordedLng ?? null,
            dropRecordedLat: s.dropRecordedLat ?? null,
            dropRecordedLng: s.dropRecordedLng ?? null,
            onboardType: s.onboardType ?? 'PENDING',
            status: s.status ?? 'PENDING',
          };
        });

        return {
          id: row.id,
          tripNumber: rows.length - idx,
          tripDate: `${yyyy}-${mm}-${dd}`,
          driverId: row.driverId,
          driverName:
            row.driver?.displayName ??
            row.driver?.user?.displayName ??
            'Auto Driver',
          routeId: row.routeId,
          routeName: row.routeName,
          direction: row.direction === 'TO_HOME' ? 'Drop' : 'Pickup',
          startedAt:
            row.startedAt instanceof Date
              ? row.startedAt.toISOString()
              : String(row.startedAt),
          completedAt:
            row.completedAt instanceof Date
              ? row.completedAt.toISOString()
              : String(row.completedAt),
          durationSeconds: row.durationSeconds ?? 0,
          totalKids: row.totalKids ?? 0,
          handledKids: row.handledKids ?? 0,
          totalStops: row.totalStops ?? 0,
          completedStops: row.completedStops ?? 0,
          studentSummaries,
        };
      }),
    };
  }
}
