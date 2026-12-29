import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  IncidentStatus,
} from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateIncidentDto, UpdateIncidentDto } from './dto/incident.dto';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  async reportIncident(
    principal: AuthenticatedPrincipal,
    dto: CreateIncidentDto,
    ipAddress?: string,
  ) {
    if (dto.journeyId) {
      const journey = await this.prisma.journey.findFirst({
        where: {
          id: dto.journeyId,
          organizationId: principal.organizationId,
        },
      });
      if (!journey) {
        throw new NotFoundException('Journey not found in organization.');
      }
    }

    const incident = await this.prisma.incident.create({
      data: {
        organizationId: principal.organizationId,
        journeyId: dto.journeyId ?? null,
        reportedByUserId: principal.userId,
        category: dto.category,
        status: IncidentStatus.OPEN,
        summary: dto.summary.trim(),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.INCIDENT_REPORTED,
      resourceType: 'incident',
      resourceId: incident.id,
      outcome: 'SUCCESS',
      metadata: { category: dto.category, journeyId: dto.journeyId ?? null },
      ipAddress,
    });

    if (this.notifications && this.prisma.organizationMembership?.findMany) {
      const staffMembers = await this.prisma.organizationMembership.findMany({
        where: {
          organizationId: principal.organizationId,
          status: 'ACTIVE',
          role: {
            in: [
              'ORG_ADMIN',
              'PLATFORM_ADMIN',
              'SUPPORT_AGENT',
              'SAFETY_REVIEWER',
            ],
          },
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
          eventType: 'INCIDENT_REPORTED',
          title: `Safety Alert: ${String(dto.category).replace(/_/g, ' ')}`,
          body: 'A new safety or route exception was reported. Open Operations Incident Triage immediately.',
          priority: 'HIGH',
          deepLink: 'incidents',
        });
      }
    }

    return incident;
  }

  async listIncidents(principal: AuthenticatedPrincipal) {
    return this.prisma.incident.findMany({
      where: { organizationId: principal.organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateIncident(
    principal: AuthenticatedPrincipal,
    incidentId: string,
    dto: UpdateIncidentDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.incident.findFirst({
      where: { id: incidentId, organizationId: principal.organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Incident not found in organization.');
    }

    const updated = await this.prisma.incident.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        resolutionNotes: dto.resolutionNotes?.trim() ?? existing.resolutionNotes,
        resolvedByUserId:
          dto.status === IncidentStatus.RESOLVED
            ? principal.userId
            : existing.resolvedByUserId,
        resolvedAt:
          dto.status === IncidentStatus.RESOLVED
            ? new Date()
            : existing.resolvedAt,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.INCIDENT_UPDATED,
      resourceType: 'incident',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      metadata: { status: dto.status },
      ipAddress,
    });

    if (
      this.notifications &&
      existing.reportedByUserId &&
      existing.reportedByUserId !== principal.userId
    ) {
      await this.notifications.notifyUser({
        organizationId: principal.organizationId,
        userId: existing.reportedByUserId,
        journeyId: existing.journeyId ?? null,
        eventType: 'INCIDENT_UPDATED',
        title:
          dto.status === IncidentStatus.RESOLVED
            ? 'Safety Report Resolved'
            : 'Safety Report Acknowledged',
        body:
          dto.resolutionNotes?.trim() ||
          `Your ${String(existing.category).replace(/_/g, ' ').toLowerCase()} report status is now ${dto.status}.`,
        priority: dto.status === IncidentStatus.RESOLVED ? 'HIGH' : 'NORMAL',
        deepLink: 'notifications',
      });
    }

    return updated;
  }
}
