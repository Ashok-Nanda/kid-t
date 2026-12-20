import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  IncidentStatus,
} from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateIncidentDto, UpdateIncidentDto } from './dto/incident.dto';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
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

    return updated;
  }
}
