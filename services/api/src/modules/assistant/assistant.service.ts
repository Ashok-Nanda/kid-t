import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  DriverVerificationStatus,
  GuardianLinkStatus,
  hasPermission,
  IncidentStatus,
  IntegrationCategory,
  JourneyStatus,
  Permission,
  SupportTicketPriority,
  SupportTicketStatus,
  VehicleStatus,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

export type FlowSeverity = 'CRITICAL' | 'ACTION_REQUIRED' | 'WARNING' | 'HEALTHY';

export interface FlowCheckItem {
  id: string;
  stage: string;
  title: string;
  severity: FlowSeverity;
  count: number;
  summary: string;
  actionLabel: string;
  targetNav: string;
  panel: 'admin' | 'support';
  details: string[];
}

@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  async getCommandCenter(
    principal: AuthenticatedPrincipal,
    panelContext: 'admin' | 'support' = 'admin',
  ) {
    const canOrgRead = hasPermission(principal.role, Permission.ORG_READ);
    const canSupportRead = hasPermission(principal.role, Permission.SUPPORT_READ);
    if (!canOrgRead && !canSupportRead) {
      throw new ForbiddenException('Command center access requires staff permissions.');
    }

    const canChildRead = hasPermission(principal.role, Permission.CHILD_READ);
    const canAuditRead = hasPermission(principal.role, Permission.AUDIT_READ);
    const canDeveloperRead = hasPermission(principal.role, Permission.DEVELOPER_READ);
    const orgWhere = { organizationId: principal.organizationId };
    const now = new Date();

    const [
      children,
      drivers,
      vehicles,
      routes,
      journeys,
      recurringRides,
      directRides,
      incidents,
      tickets,
      pendingConfirmations,
      failedDeliveries,
      integrations,
      auditEvents,
    ] = await Promise.all([
      canChildRead
        ? this.prisma.child.findMany({
            where: { ...orgWhere, isActive: true },
            include: {
              guardianLinks: {
                where: { status: GuardianLinkStatus.VERIFIED, revokedAt: null },
              },
            },
          })
        : Promise.resolve([]),
      this.prisma.driver.findMany({
        where: orgWhere,
        include: {
          user: { select: { displayName: true } },
          verifications: { orderBy: { createdAt: 'desc' }, take: 3 },
        },
      }),
      this.prisma.vehicle.findMany({ where: orgWhere }),
      this.prisma.route.findMany({
        where: { ...orgWhere, isActive: true },
        include: { stops: { select: { id: true, name: true } } },
      }),
      this.prisma.journey.findMany({
        where: orgWhere,
        orderBy: { serviceDate: 'desc' },
        take: 40,
        include: {
          route: { select: { code: true, name: true } },
          driver: { select: { user: { select: { displayName: true } } } },
          vehicle: { select: { registrationNumber: true } },
          locationSamples: { orderBy: { recordedAt: 'desc' }, take: 1 },
        },
      }),
      this.prisma.recurringRide.findMany({
        where: { ...orgWhere, status: 'ACTIVE' },
        include: {
          route: { select: { code: true, name: true } },
          driver: { select: { displayName: true, user: { select: { displayName: true } } } },
        },
      }),
      this.prisma.directRide.findMany({
        where: { ...orgWhere, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
      }),
      this.prisma.incident.findMany({
        where: orgWhere,
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      canSupportRead
        ? this.prisma.supportTicket.findMany({
            where: orgWhere,
            orderBy: { createdAt: 'desc' },
            take: 30,
          })
        : Promise.resolve([]),
      this.prisma.manualConfirmationRequest.count({
        where: { ...orgWhere, status: 'PENDING' },
      }),
      this.prisma.notificationDelivery.count({
        where: { status: 'FAILED', notification: orgWhere },
      }),
      canDeveloperRead
        ? this.prisma.organizationIntegration.findMany({ where: orgWhere })
        : Promise.resolve([]),
      canAuditRead
        ? this.audit.listForOrganization(principal.organizationId, 10)
        : Promise.resolve([]),
    ]);

    const flowChecks: FlowCheckItem[] = [];
    const preferSupport =
      panelContext === 'support' || !hasPermission(principal.role, Permission.JOURNEY_MANAGE);

    // 1. Open / Acknowledged Incidents
    const openIncidents = incidents.filter((i) => i.status === IncidentStatus.OPEN);
    const ackIncidents = incidents.filter(
      (i) => i.status === IncidentStatus.ACKNOWLEDGED,
    );
    if (openIncidents.length > 0 || ackIncidents.length > 0) {
      flowChecks.push({
        id: 'incidents-open',
        stage: 'Safety & Escalations',
        title: `${openIncidents.length} Open / ${ackIncidents.length} Acknowledged Incidents`,
        severity: openIncidents.length > 0 ? 'CRITICAL' : 'ACTION_REQUIRED',
        count: openIncidents.length + ackIncidents.length,
        summary:
          openIncidents.length > 0
            ? 'Unresolved safety or operational incidents require immediate triage and resolution.'
            : 'Acknowledged incidents still await final resolution notes.',
        actionLabel: 'Triage Incidents',
        targetNav: preferSupport ? 'support-incidents' : 'tracking',
        panel: preferSupport ? 'support' : 'admin',
        details: [...openIncidents, ...ackIncidents]
          .slice(0, 4)
          .map((i) => `[${i.category}] ${i.summary}`),
      });
    }

    // 2. Support Tickets
    if (canSupportRead) {
      const openTickets = tickets.filter(
        (t) =>
          t.status === SupportTicketStatus.OPEN ||
          t.status === SupportTicketStatus.IN_PROGRESS ||
          t.status === SupportTicketStatus.WAITING_ON_USER,
      );
      const urgentOrUnassigned = openTickets.filter(
        (t) =>
          t.priority === SupportTicketPriority.URGENT ||
          t.priority === SupportTicketPriority.HIGH ||
          !t.assignedToUserId,
      );
      if (openTickets.length > 0) {
        flowChecks.push({
          id: 'support-tickets',
          stage: 'Support Desk',
          title: `${openTickets.length} Active Support Ticket(s)`,
          severity: urgentOrUnassigned.length > 0 ? 'ACTION_REQUIRED' : 'WARNING',
          count: openTickets.length,
          summary: `${urgentOrUnassigned.length} high-priority or unassigned ticket(s) waiting in the queue.`,
          actionLabel: 'Open Ticket Desk',
          targetNav: 'support-tickets',
          panel: 'support',
          details: openTickets
            .slice(0, 4)
            .map((t) => `[${t.priority}] ${t.subject} (${t.status})`),
        });
      }
    }

    // 3. Driver Verifications (Admin / Safety Reviewer)
    if (
      hasPermission(principal.role, Permission.DRIVER_VERIFY) ||
      hasPermission(principal.role, Permission.DRIVER_MANAGE)
    ) {
      const pendingDrivers = drivers.filter(
        (d) =>
          d.verificationStatus === DriverVerificationStatus.PENDING ||
          (d.verifications ?? []).some((v: any) => v.status === 'PENDING'),
      );
      if (pendingDrivers.length > 0) {
        flowChecks.push({
          id: 'driver-verifications',
          stage: 'Fleet & Driver KYC',
          title: `${pendingDrivers.length} Driver Verification(s) Pending`,
          severity: 'ACTION_REQUIRED',
          count: pendingDrivers.length,
          summary:
            'Auto drivers cannot be assigned to rides until license verification is approved.',
          actionLabel: 'Review Drivers',
          targetNav: 'drivers',
          panel: preferSupport && !hasPermission(principal.role, Permission.DRIVER_MANAGE) ? 'support' : 'admin',
          details: pendingDrivers
            .slice(0, 4)
            .map((d) => `${d.user?.displayName ?? 'Driver'} (${d.verificationStatus})`),
        });
      }
    }

    // 4. Vehicle Approvals (Admin)
    if (hasPermission(principal.role, Permission.VEHICLE_MANAGE)) {
      const pendingVehicles = vehicles.filter(
        (v) => v.status === VehicleStatus.PENDING,
      );
      if (pendingVehicles.length > 0) {
        flowChecks.push({
          id: 'vehicle-approvals',
          stage: 'Fleet & Autos',
          title: `${pendingVehicles.length} Auto(s) Awaiting Approval`,
          severity: 'ACTION_REQUIRED',
          count: pendingVehicles.length,
          summary:
            'Registered auto-rickshaws must be approved before dispatch.',
          actionLabel: 'Approve Autos',
          targetNav: 'autos',
          panel: 'admin',
          details: pendingVehicles
            .slice(0, 4)
            .map((v) => `${v.registrationNumber} (${v.capacity} seats)`),
        });
      }
    }

    // 5. Unlinked Children
    if (hasPermission(principal.role, Permission.GUARDIAN_MANAGE)) {
      const unlinked = children.filter((c: any) => (c.guardianLinks ?? []).length === 0);
      if (unlinked.length > 0) {
        flowChecks.push({
          id: 'unlinked-children',
          stage: 'Parent-Child Linking',
          title: `${unlinked.length} Child Profile(s) Without Verified Parent`,
          severity: 'ACTION_REQUIRED',
          count: unlinked.length,
          summary:
            'Children without a verified guardian link are blocked from ride assignment.',
          actionLabel: 'Link Parents',
          targetNav: 'children',
          panel: 'admin',
          details: unlinked.slice(0, 4).map((c: any) => {
            let name = c.displayCode;
            try {
              name = `${c.displayCode} (${this.crypto.decryptField(c.fullNameEncrypted)})`;
            } catch {
              // fallback to code
            }
            return name;
          }),
        });
      }
    }

    // 6. Routes & Planned Journeys
    if (hasPermission(principal.role, Permission.JOURNEY_MANAGE)) {
      const incompleteRoutes = routes.filter((r: any) => (r.stops ?? []).length < 2);
      if (incompleteRoutes.length > 0) {
        flowChecks.push({
          id: 'routes-incomplete',
          stage: 'Route Setup',
          title: `${incompleteRoutes.length} Route(s) Missing Pickup/Drop Stops`,
          severity: 'WARNING',
          count: incompleteRoutes.length,
          summary: 'A route needs at least 2 stops (pickup and drop) to operate.',
          actionLabel: 'Inspect Routes',
          targetNav: 'routes',
          panel: 'admin',
          details: incompleteRoutes
            .slice(0, 4)
            .map((r: any) => `${r.code} — ${r.name} (${(r.stops ?? []).length} stops)`),
        });
      }

      const plannedJourneys = journeys.filter(
        (j) => j.status === JourneyStatus.PLANNED,
      );
      if (plannedJourneys.length > 0) {
        flowChecks.push({
          id: 'journeys-unpublished',
          stage: 'Ride Dispatch',
          title: `${plannedJourneys.length} Planned Journey(s) Not Published`,
          severity: 'ACTION_REQUIRED',
          count: plannedJourneys.length,
          summary:
            'Planned journeys are not visible to drivers until published.',
          actionLabel: 'Publish Journeys',
          targetNav: 'tracking',
          panel: 'admin',
          details: plannedJourneys
            .slice(0, 4)
            .map(
              (j: any) =>
                `${j.route?.code ?? 'Route'} · ${j.driver?.user?.displayName ?? 'Driver'}`,
            ),
        });
      }
    }

    // 7. Live GPS Telemetry Gaps & Pending Confirmations
    const activeJourneys = journeys.filter((j) => j.status === JourneyStatus.ACTIVE);
    const staleJourneys = activeJourneys.filter((j: any) => {
      const latest = j.locationSamples?.[0]?.recordedAt;
      if (!latest) return true;
      return now.getTime() - new Date(latest).getTime() > 45_000;
    });
    const staleRecurring = recurringRides.filter((r: any) => {
      if (!r.latestLocationAt) return true;
      return now.getTime() - new Date(r.latestLocationAt).getTime() > 45_000;
    });
    const staleDirect = directRides.filter(
      (d) =>
        d.status === 'REQUESTED' &&
        now.getTime() - new Date(d.createdAt).getTime() > 10 * 60_000,
    );

    if (staleJourneys.length > 0 || staleRecurring.length > 0 || staleDirect.length > 0) {
      const totalGpsOrWait =
        staleJourneys.length + staleRecurring.length + staleDirect.length;
      flowChecks.push({
        id: 'telemetry-gaps',
        stage: 'Live Ride Telemetry',
        title: `${totalGpsOrWait} Active/Requested Ride(s) Need Monitoring`,
        severity: 'WARNING',
        count: totalGpsOrWait,
        summary:
          'Active rides have stale/missing GPS pings (>45s) or direct ride requests waiting >10 min.',
        actionLabel: 'Monitor Live Rides',
        targetNav: preferSupport ? 'support-live-monitor' : 'tracking',
        panel: preferSupport ? 'support' : 'admin',
        details: [
          ...staleJourneys.map((j: any) => `Journey ${j.route?.code ?? j.id}: stale/no GPS`),
          ...staleRecurring.map((r: any) => `Recurring ${r.route?.code ?? r.id}: stale/no GPS`),
          ...staleDirect.map((d) => `Direct ${d.childDisplayCode}: waiting in REQUESTED`),
        ].slice(0, 4),
      });
    }

    if (pendingConfirmations > 0 || failedDeliveries > 0) {
      flowChecks.push({
        id: 'notifications-confirmations',
        stage: 'Confirmations & Push Alerts',
        title: `${pendingConfirmations} Pending Manual Confirmation(s) · ${failedDeliveries} Failed Push`,
        severity: failedDeliveries > 0 ? 'WARNING' : 'ACTION_REQUIRED',
        count: pendingConfirmations + failedDeliveries,
        summary:
          'Parents have pending manual pickup/drop confirmation requests or push delivery failures occurred.',
        actionLabel: 'Open Support Desk',
        targetNav: 'support-overview',
        panel: 'support',
        details: [
          `${pendingConfirmations} manual parent confirmation(s) pending`,
          `${failedDeliveries} notification delivery failure(s)`,
        ],
      });
    }

    // 8. Developer Integrations Check (Admin Only)
    if (canDeveloperRead) {
      const criticalCats: IntegrationCategory[] = [
        IntegrationCategory.PAYMENT,
        IntegrationCategory.SMS,
        IntegrationCategory.EMAIL,
        IntegrationCategory.FIREBASE,
        IntegrationCategory.MAPS,
      ];
      const byCat = new Map(integrations.map((i) => [i.category, i]));
      const unconfiguredOrFailed = criticalCats.filter((cat) => {
        const row = byCat.get(cat);
        return !row || !row.isEnabled || row.lastTestStatus === 'FAILED';
      });
      const platformRow = byCat.get(IntegrationCategory.PLATFORM);
      const maintenanceOn = Boolean(
        (platformRow?.config as Record<string, unknown> | undefined)?.maintenanceMode,
      );

      if (unconfiguredOrFailed.length > 0 || maintenanceOn) {
        flowChecks.push({
          id: 'developer-integrations',
          stage: 'Developer & Integrations',
          title: maintenanceOn
            ? 'Maintenance Mode Enabled'
            : `${unconfiguredOrFailed.length} Core Integration(s) Not Enabled/Verified`,
          severity: maintenanceOn ? 'CRITICAL' : 'WARNING',
          count: unconfiguredOrFailed.length + (maintenanceOn ? 1 : 0),
          summary:
            'Configure, enable, and test Payment, SMS, Mail, Firebase, and Maps integrations for production readiness.',
          actionLabel: 'Open Developer Controls',
          targetNav: 'developer',
          panel: 'admin',
          details: [
            ...(maintenanceOn ? ['Platform Maintenance Mode is currently ON'] : []),
            ...unconfiguredOrFailed.map((cat) => {
              const row = byCat.get(cat);
              return row?.lastTestStatus === 'FAILED'
                ? `${cat}: Last verification test FAILED`
                : `${cat}: Disabled or not yet configured`;
            }),
          ],
        });
      }
    }

    if (flowChecks.length === 0) {
      flowChecks.push({
        id: 'all-healthy',
        stage: 'System Flow',
        title: 'All Monitored Transport Flows Healthy',
        severity: 'HEALTHY',
        count: 0,
        summary:
          'No pending approvals, unlinked children, unresolved incidents, or telemetry gaps detected.',
        actionLabel: 'View Dashboard',
        targetNav: preferSupport ? 'support-overview' : 'dashboard',
        panel: preferSupport ? 'support' : 'admin',
        details: [
          `${children.length} active child(ren)`,
          `${drivers.length} driver(s)`,
          `${vehicles.length} auto(s)`,
          `${routes.length} active route(s)`,
        ],
      });
    }

    const criticalCount = flowChecks.filter((f) => f.severity === 'CRITICAL').length;
    const actionRequiredCount = flowChecks.filter(
      (f) => f.severity === 'CRITICAL' || f.severity === 'ACTION_REQUIRED',
    ).length;
    const warningCount = flowChecks.filter((f) => f.severity === 'WARNING').length;

    const overallHealth: 'HEALTHY' | 'ATTENTION_REQUIRED' | 'CRITICAL' =
      criticalCount > 0
        ? 'CRITICAL'
        : actionRequiredCount > 0 || warningCount > 0
          ? 'ATTENTION_REQUIRED'
          : 'HEALTHY';

    return {
      generatedAt: now.toISOString(),
      overallHealth,
      criticalCount,
      actionRequiredCount,
      warningCount,
      flowChecks,
      latestSnapshot: {
        activeRidesCount:
          activeJourneys.length + recurringRides.length + directRides.length,
        totalChildren: canChildRead ? children.length : null,
        totalDrivers: drivers.length,
        totalVehicles: vehicles.length,
        openIncidentsCount: openIncidents.length,
        openTicketsCount: canSupportRead
          ? tickets.filter(
              (t) =>
                t.status !== SupportTicketStatus.RESOLVED &&
                t.status !== SupportTicketStatus.CLOSED,
            ).length
          : null,
        recentIncidents: incidents.slice(0, 4).map((i) => ({
          id: i.id,
          category: i.category,
          status: i.status,
          summary: i.summary,
          createdAt: i.createdAt,
        })),
        recentAuditEvents: auditEvents.slice(0, 6).map((e) => ({
          id: e.id,
          action: e.action,
          resourceType: e.resourceType,
          actorRole: e.actorRole,
          outcome: e.outcome,
          createdAt: e.createdAt,
        })),
      },
    };
  }

  async askAssistant(
    principal: AuthenticatedPrincipal,
    question: string,
    panelContext: 'admin' | 'support' = 'admin',
    ipAddress?: string,
  ) {
    const commandData = await this.getCommandCenter(principal, panelContext);
    const q = question.trim().toLowerCase();
    const canDeveloperRead = hasPermission(principal.role, Permission.DEVELOPER_READ);
    const canAuditRead = hasPermission(principal.role, Permission.AUDIT_READ);
    const canSupportRead = hasPermission(principal.role, Permission.SUPPORT_READ);

    const actionable = commandData.flowChecks.filter((f) => f.severity !== 'HEALTHY');
    const snap = commandData.latestSnapshot;

    const highlights: Array<{
      label: string;
      value: string;
      tone: 'good' | 'warn' | 'critical' | 'neutral';
    }> = [
      {
        label: 'Flow Health',
        value: commandData.overallHealth.replace(/_/g, ' '),
        tone:
          commandData.overallHealth === 'CRITICAL'
            ? 'critical'
            : commandData.overallHealth === 'ATTENTION_REQUIRED'
              ? 'warn'
              : 'good',
      },
      {
        label: 'Actions Required',
        value: String(commandData.actionRequiredCount),
        tone: commandData.actionRequiredCount > 0 ? 'warn' : 'good',
      },
      {
        label: 'Active Rides',
        value: String(snap.activeRidesCount),
        tone: 'neutral',
      },
      {
        label: 'Open Incidents',
        value: String(snap.openIncidentsCount),
        tone: snap.openIncidentsCount > 0 ? 'critical' : 'good',
      },
    ];

    const recommendedActions = actionable.slice(0, 3).map((item) => ({
      label: item.actionLabel,
      targetNav: item.targetNav,
      panel: item.panel,
    }));

    const parts: string[] = [];

    if (
      q.includes('integrat') ||
      q.includes('payment') ||
      q.includes('sms') ||
      q.includes('mail') ||
      q.includes('email') ||
      q.includes('firebase') ||
      q.includes('map') ||
      q.includes('developer')
    ) {
      if (!canDeveloperRead) {
        parts.push(
          `Your current role (${principal.role}) does not have access to Developer integrations. Contact an Organization Admin for Payment, SMS, Mail, Firebase, or Maps settings.`,
        );
      } else {
        const integrations = await this.prisma.organizationIntegration.findMany({
          where: { organizationId: principal.organizationId },
        });
        const enabled = integrations.filter((i) => i.isEnabled).map((i) => `${i.category} (${i.provider})`);
        const failed = integrations.filter((i) => i.lastTestStatus === 'FAILED').map((i) => i.category);
        parts.push(
          `Developer Integration Status: ${integrations.length} of 8 categories saved in PostgreSQL, ${enabled.length} currently enabled (${enabled.length ? enabled.join(', ') : 'none yet'}).`,
        );
        if (failed.length > 0) {
          parts.push(`Failed checks detected for: ${failed.join(', ')}.`);
        }
        recommendedActions.unshift({
          label: 'Open Developer & Integrations',
          targetNav: 'developer',
          panel: 'admin',
        });
      }
    } else if (
      q.includes('incident') ||
      q.includes('sos') ||
      q.includes('ticket') ||
      q.includes('support') ||
      q.includes('alert')
    ) {
      parts.push(
        `Safety & Support Snapshot: ${snap.openIncidentsCount} open incident(s)${canSupportRead ? ` and ${snap.openTicketsCount ?? 0} open/in-progress support ticket(s)` : ''}.`,
      );
      if (snap.recentIncidents.length > 0) {
        parts.push(
          `Latest incidents: ${snap.recentIncidents
            .slice(0, 3)
            .map((i) => `[${i.status}] ${i.category}: ${i.summary}`)
            .join(' | ')}.`,
        );
      } else {
        parts.push('No safety incidents are currently logged in this organization.');
      }
    } else if (
      q.includes('gps') ||
      q.includes('ride') ||
      q.includes('track') ||
      q.includes('driver') ||
      q.includes('auto') ||
      q.includes('child')
    ) {
      parts.push(
        `Live Fleet & Riders Snapshot: ${snap.activeRidesCount} active ride(s), ${snap.totalDrivers} driver(s), ${snap.totalVehicles} auto(s)${snap.totalChildren !== null ? `, and ${snap.totalChildren} active child profile(s)` : ''}.`,
      );
      const rideIssues = actionable.filter((f) =>
        ['driver-verifications', 'vehicle-approvals', 'unlinked-children', 'journeys-unpublished', 'telemetry-gaps'].includes(f.id),
      );
      if (rideIssues.length > 0) {
        parts.push(
          `Flow items needing attention: ${rideIssues.map((r) => r.title).join('; ')}.`,
        );
      } else {
        parts.push('All fleet, verification, and ride tracking checks are currently clear.');
      }
    } else if (q.includes('audit') || q.includes('security') || q.includes('2fa')) {
      if (!canAuditRead) {
        parts.push(
          `Audit logs require AUDIT_READ permission (not assigned to ${principal.role}). You can manage your own 2FA and active sessions in Profile & Security.`,
        );
      } else {
        parts.push(
          `Latest Audit Trail (${snap.recentAuditEvents.length} recent events): ${
            snap.recentAuditEvents.length > 0
              ? snap.recentAuditEvents
                  .slice(0, 4)
                  .map((e) => `${e.action} (${e.outcome})`)
                  .join(' → ')
              : 'No recent events logged.'
          }`,
        );
      }
    } else {
      // Default latest operational briefing ("What happened latest?" / "What needs my action?")
      parts.push(
        `Latest Kid T Briefing (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}): Overall flow health is ${commandData.overallHealth}. There are ${snap.activeRidesCount} active ride(s), ${snap.openIncidentsCount} open incident(s)${canSupportRead ? `, and ${snap.openTicketsCount ?? 0} open support ticket(s)` : ''}.`,
      );
      if (actionable.length > 0) {
        parts.push(
          `Action Required (${actionable.length} item(s)): ${actionable
            .slice(0, 4)
            .map((a) => `${a.title} — ${a.summary}`)
            .join(' • ')}`,
        );
      } else {
        parts.push('No blockers or pending admin actions detected across the transport flow.');
      }
      if (canAuditRead && snap.recentAuditEvents.length > 0) {
        parts.push(
          `Most recent system activity: ${snap.recentAuditEvents
            .slice(0, 3)
            .map((e) => `${e.action} by ${e.actorRole ?? 'SYSTEM'}`)
            .join(', ')}.`,
        );
      }
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.ASSISTANT_QUERY_EXECUTED,
      resourceType: 'operations_assistant',
      outcome: 'SUCCESS',
      metadata: { questionLength: question.trim().length, panelContext },
      ipAddress,
    });

    return {
      answer: parts.join('\n\n'),
      highlights,
      recommendedActions: recommendedActions.slice(0, 3),
      generatedAt: new Date().toISOString(),
    };
  }
}
