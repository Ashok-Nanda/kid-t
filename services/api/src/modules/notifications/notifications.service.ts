import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  type CampaignAudience,
  type CampaignSegment,
  CreatePushCampaignDto,
  EstimateCampaignAudienceDto,
  RegisterDeviceTokenDto,
} from './dto/notification.dto';
import { FcmPushService } from './fcm-push.service';

export interface PushCampaignRecord {
  id: string;
  organizationId: string;
  name: string;
  audience: CampaignAudience;
  segment: CampaignSegment;
  zone: string | null;
  routeId: string | null;
  title: string;
  body: string;
  priority: 'NORMAL' | 'HIGH';
  deepLink: string;
  status: 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED';
  scheduledAt: string | null;
  sentAt: string | null;
  recipientCount: number;
  deliveredCount: number;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class NotificationsService {
  private readonly campaignsStore = new Map<string, PushCampaignRecord[]>();

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly audit?: AuditService,
    @Optional() private readonly fcmPush?: FcmPushService,
  ) {}

  private getOrgCampaigns(organizationId: string): PushCampaignRecord[] {
    let list = this.campaignsStore.get(organizationId);
    if (!list) {
      list = [];
      this.campaignsStore.set(organizationId, list);
    }
    return list;
  }

  async registerDevice(
    principal: AuthenticatedPrincipal,
    dto: RegisterDeviceTokenDto,
  ) {
    const cleanToken = dto.token.trim();
    const existing = await this.prisma.deviceToken.findUnique({
      where: { token: cleanToken },
    });
    if (
      existing &&
      (existing.organizationId !== principal.organizationId ||
        existing.userId !== principal.userId)
    ) {
      throw new ForbiddenException(
        'Device token is already bound to another account or organization.',
      );
    }

    return this.prisma.deviceToken.upsert({
      where: { token: cleanToken },
      update: {
        platform: dto.platform,
        isActive: true,
      },
      create: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        platform: dto.platform,
        token: cleanToken,
      },
    });
  }

  async listForUser(principal: AuthenticatedPrincipal, limit = 30) {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    return this.prisma.notification.findMany({
      where: {
        organizationId: principal.organizationId,
        userId: principal.userId,
      },
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
    });
  }

  /**
   * Persists a privacy-safe notification record and dispatches an FCM push
   * to all active device tokens registered for the user.
   */
  async notifyUser(input: {
    organizationId: string;
    userId: string;
    eventType: string;
    title: string;
    body: string;
    journeyId?: string | null;
    priority?: 'NORMAL' | 'HIGH';
    deepLink?: string;
    data?: Record<string, string>;
  }) {
    const created = this.prisma?.notification?.create
      ? await this.prisma.notification.create({
          data: {
            organizationId: input.organizationId,
            userId: input.userId,
            journeyId: input.journeyId ?? null,
            eventType: input.eventType,
            title: input.title,
            body: input.body,
          },
        })
      : (null as any);

    let pushResult: {
      configured: boolean;
      attempted: number;
      successCount: number;
      failureCount: number;
    } | null = null;

    if (this.fcmPush) {
      pushResult = await this.fcmPush
        .sendToUsers({
          organizationId: input.organizationId,
          userIds: [input.userId],
          title: input.title,
          body: input.body,
          priority: input.priority ?? 'NORMAL',
          data: {
            eventType: input.eventType,
            ...(input.journeyId ? { journeyId: input.journeyId } : {}),
            ...(input.deepLink ? { deepLink: input.deepLink } : {}),
            ...(input.data ?? {}),
          },
        })
        .catch(() => null);
    }

    if (
      created?.id &&
      pushResult &&
      pushResult.attempted > 0 &&
      this.prisma?.notificationDelivery?.create
    ) {
      const deliveryStatus = !pushResult.configured
        ? 'PENDING'
        : pushResult.successCount > 0
          ? 'SENT'
          : 'FAILED';
      await this.prisma.notificationDelivery
        .create({
          data: {
            notificationId: created.id,
            channel: 'FCM',
            status: deliveryStatus,
            attemptCount: 1,
            sentAt: deliveryStatus === 'SENT' ? new Date() : null,
            lastErrorCode:
              deliveryStatus === 'FAILED' ? 'FCM_DELIVERY_FAILED' : null,
          },
        })
        .catch(() => {});
    }

    return created;
  }

  /**
   * Dispatches a privacy-safe notification + FCM push to multiple unique users.
   */
  async notifyUsers(input: {
    organizationId: string;
    userIds: string[];
    eventType: string;
    title: string;
    body: string;
    journeyId?: string | null;
    priority?: 'NORMAL' | 'HIGH';
    deepLink?: string;
    data?: Record<string, string>;
  }) {
    const uniqueIds = Array.from(
      new Set(input.userIds.map((id) => id.trim()).filter(Boolean)),
    );
    if (uniqueIds.length === 0) return [];

    return Promise.all(
      uniqueIds.map((userId) =>
        this.notifyUser({
          organizationId: input.organizationId,
          userId,
          eventType: input.eventType,
          title: input.title,
          body: input.body,
          journeyId: input.journeyId,
          priority: input.priority,
          deepLink: input.deepLink,
          data: input.data,
        }),
      ),
    );
  }

  /**
   * Emits a lock-screen-safe milestone notification (strictly omits child full
   * names and precise GPS coordinates per docs/engineering/security-and-privacy.md).
   */
  async createSafeMilestoneNotification(input: {
    organizationId: string;
    userId: string;
    journeyId: string;
    eventType:
      | 'JOURNEY_STARTED'
      | 'ARRIVING_SOON'
      | 'PICKUP'
      | 'DROP'
      | 'JOURNEY_COMPLETED';
  }) {
    const copy: Record<
      typeof input.eventType,
      { title: string; body: string; deepLink: string; priority: 'NORMAL' | 'HIGH' }
    > = {
      JOURNEY_STARTED: {
        title: 'Transport journey started',
        body: 'An authorized transport journey is now active. Open Kid T to view status.',
        deepLink: 'track',
        priority: 'NORMAL',
      },
      ARRIVING_SOON: {
        title: 'Auto arriving in ~2 minutes',
        body: 'Your fixed daily auto driver is approaching your stop. Please be ready!',
        deepLink: 'track',
        priority: 'HIGH',
      },
      PICKUP: {
        title: 'Pickup update recorded',
        body: 'A pickup milestone has been recorded. Open Kid T for details.',
        deepLink: 'timeline',
        priority: 'HIGH',
      },
      DROP: {
        title: 'Drop-off update recorded',
        body: 'A drop-off milestone has been recorded. Open Kid T for details.',
        deepLink: 'timeline',
        priority: 'HIGH',
      },
      JOURNEY_COMPLETED: {
        title: 'Transport journey completed',
        body: 'The transport journey has ended and live location sharing has stopped.',
        deepLink: 'timeline',
        priority: 'NORMAL',
      },
    };

    const template = copy[input.eventType];
    return this.notifyUser({
      organizationId: input.organizationId,
      userId: input.userId,
      journeyId: input.journeyId,
      eventType: input.eventType,
      title: template.title,
      body: template.body,
      priority: template.priority,
      deepLink: template.deepLink,
    });
  }

  /**
   * Resolves target user IDs matching the campaign audience and segment filters.
   */
  private async resolveCampaignRecipients(
    organizationId: string,
    filter: EstimateCampaignAudienceDto,
  ): Promise<{
    userIds: string[];
    deviceCount: number;
    sampleNames: string[];
  }> {
    const segment = filter.segment ?? 'ALL';
    const userNameMap = new Map<string, string>();
    const targetIds = new Set<string>();

    const includeParents =
      filter.audience === 'PARENTS' || filter.audience === 'BOTH';
    const includeDrivers =
      filter.audience === 'DRIVERS' || filter.audience === 'BOTH';

    if (includeParents && this.prisma.organizationMembership?.findMany) {
      const parentMembers = await this.prisma.organizationMembership.findMany({
        where: {
          organizationId,
          role: 'GUARDIAN',
          status: 'ACTIVE',
        },
        include: { user: true },
      });

      const allParentIds = new Set<string>();
      for (const m of parentMembers as any[]) {
        if (!m.user?.id) continue;
        allParentIds.add(m.user.id);
        userNameMap.set(m.user.id, m.user.displayName ?? 'Parent');
      }

      if (segment === 'ALL') {
        allParentIds.forEach((id) => targetIds.add(id));
      } else if (
        segment === 'ACTIVE_SUBSCRIPTION' ||
        segment === 'PAYMENT_REQUIRED'
      ) {
        const subs = this.prisma.parentSubscription?.findMany
          ? await this.prisma.parentSubscription.findMany({
              where: { organizationId },
            })
          : [];
        const nowMs = Date.now();
        const activeParentIds = new Set<string>();
        for (const s of subs as any[]) {
          if (
            s.status === 'ACTIVE' &&
            s.expiresAt &&
            new Date(s.expiresAt).getTime() > nowMs
          ) {
            activeParentIds.add(s.parentUserId);
          }
        }
        for (const pid of allParentIds) {
          if (segment === 'ACTIVE_SUBSCRIPTION' && activeParentIds.has(pid)) {
            targetIds.add(pid);
          } else if (
            segment === 'PAYMENT_REQUIRED' &&
            !activeParentIds.has(pid)
          ) {
            targetIds.add(pid);
          }
        }
      } else if (segment === 'BY_ZONE') {
        const zoneNeedle = (filter.zone ?? '').trim().toLowerCase();
        const children = this.prisma.child?.findMany
          ? await this.prisma.child.findMany({
              where: { organizationId, isActive: true },
              include: { guardianLinks: { where: { status: 'VERIFIED' } } },
            })
          : [];
        for (const c of children as any[]) {
          const z = (c.gradeOrGroup ?? 'Unassigned').toLowerCase();
          if (zoneNeedle && z !== zoneNeedle) continue;
          for (const link of c.guardianLinks ?? []) {
            if (allParentIds.has(link.guardianUserId)) {
              targetIds.add(link.guardianUserId);
            }
          }
        }
      } else {
        allParentIds.forEach((id) => targetIds.add(id));
      }
    }

    if (includeDrivers && this.prisma.driver?.findMany) {
      const driverProfiles = await this.prisma.driver.findMany({
        where: { organizationId, isActive: true },
        include: { user: true },
      });

      const activeJourneyDriverIds = new Set<string>();
      if (segment === 'ACTIVE_ON_ROUTE' && this.prisma.journey?.findMany) {
        const activeJourneys = await this.prisma.journey.findMany({
          where: { organizationId, status: 'ACTIVE' },
        });
        for (const j of activeJourneys as any[]) {
          if (j.driverId) activeJourneyDriverIds.add(j.driverId);
        }
      }

      for (const d of driverProfiles as any[]) {
        if (!d.userId) continue;
        userNameMap.set(d.userId, d.user?.displayName ?? 'Auto Driver');
        if (segment === 'APPROVED_ONLY' && d.verificationStatus !== 'APPROVED') {
          continue;
        }
        if (
          segment === 'PENDING_VERIFICATION' &&
          d.verificationStatus !== 'PENDING'
        ) {
          continue;
        }
        if (
          segment === 'ACTIVE_ON_ROUTE' &&
          !activeJourneyDriverIds.has(d.id)
        ) {
          continue;
        }
        targetIds.add(d.userId);
      }
    }

    // Optional route filter narrows to drivers/parents associated with that route's journeys
    if (filter.routeId && this.prisma.journey?.findMany) {
      const routeJourneys = await this.prisma.journey.findMany({
        where: { organizationId, routeId: filter.routeId },
        include: { driver: true, passengers: true },
      });
      const routeUserIds = new Set<string>();
      const childIdsOnRoute = new Set<string>();
      for (const j of routeJourneys as any[]) {
        if (j.driver?.userId) routeUserIds.add(j.driver.userId);
        for (const p of j.passengers ?? []) {
          childIdsOnRoute.add(p.childId);
        }
      }
      if (childIdsOnRoute.size > 0 && this.prisma.guardianChild?.findMany) {
        const links = await this.prisma.guardianChild.findMany({
          where: {
            organizationId,
            childId: { in: Array.from(childIdsOnRoute) },
            status: 'VERIFIED',
          },
        });
        for (const l of links as any[]) {
          routeUserIds.add(l.guardianUserId);
        }
      }
      for (const uid of Array.from(targetIds)) {
        if (!routeUserIds.has(uid)) {
          targetIds.delete(uid);
        }
      }
    }

    const userIds = Array.from(targetIds);
    let deviceCount = 0;
    if (userIds.length > 0 && this.prisma.deviceToken?.findMany) {
      const tokens = await this.prisma.deviceToken.findMany({
        where: {
          organizationId,
          userId: { in: userIds },
          isActive: true,
        },
      });
      deviceCount = tokens.length;
    }

    return {
      userIds,
      deviceCount,
      sampleNames: userIds
        .slice(0, 5)
        .map((id) => userNameMap.get(id) ?? 'User'),
    };
  }

  private async dispatchCampaignToRecipients(
    principal: AuthenticatedPrincipal,
    campaign: PushCampaignRecord,
    ipAddress?: string,
  ): Promise<PushCampaignRecord> {
    const resolved = await this.resolveCampaignRecipients(
      principal.organizationId,
      {
        audience: campaign.audience,
        segment: campaign.segment,
        zone: campaign.zone ?? undefined,
        routeId: campaign.routeId ?? undefined,
      },
    );

    let delivered = 0;
    for (const userId of resolved.userIds) {
      await this.prisma.notification.create({
        data: {
          organizationId: principal.organizationId,
          userId,
          eventType: `CAMPAIGN_${campaign.audience}`,
          title: campaign.title,
          body: campaign.body,
        },
      });
      delivered += 1;
    }

    if (this.fcmPush && resolved.userIds.length > 0) {
      await this.fcmPush
        .sendToUsers({
          organizationId: principal.organizationId,
          userIds: resolved.userIds,
          title: campaign.title,
          body: campaign.body,
          priority: campaign.priority,
          data: {
            campaignId: campaign.id,
            deepLink: campaign.deepLink,
            audience: campaign.audience,
          },
        })
        .catch(() => {});
    }

    const nowIso = new Date().toISOString();
    campaign.status = 'SENT';
    campaign.sentAt = nowIso;
    campaign.recipientCount = resolved.userIds.length;
    campaign.deliveredCount = delivered;
    campaign.updatedAt = nowIso;

    if (this.audit) {
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action: 'admin.campaign.sent',
        resourceType: 'PushCampaign',
        resourceId: campaign.id,
        outcome: 'SUCCESS',
        ipAddress,
        metadata: {
          name: campaign.name,
          audience: campaign.audience,
          segment: campaign.segment,
          recipientCount: campaign.recipientCount,
          deliveredCount: campaign.deliveredCount,
        },
      });
    }

    return campaign;
  }

  async estimateAdminCampaignAudience(
    principal: AuthenticatedPrincipal,
    dto: EstimateCampaignAudienceDto,
  ) {
    const resolved = await this.resolveCampaignRecipients(
      principal.organizationId,
      dto,
    );
    return {
      recipientCount: resolved.userIds.length,
      registeredDeviceCount: resolved.deviceCount,
      sampleRecipients: resolved.sampleNames,
    };
  }

  async listAdminCampaigns(principal: AuthenticatedPrincipal) {
    const list = this.getOrgCampaigns(principal.organizationId);
    const nowMs = Date.now();

    // Auto-dispatch any due scheduled campaigns
    for (const c of list) {
      if (
        c.status === 'SCHEDULED' &&
        c.scheduledAt &&
        new Date(c.scheduledAt).getTime() <= nowMs
      ) {
        await this.dispatchCampaignToRecipients(principal, c);
      }
    }

    const [parentCount, driverCount, devices, children, routes] =
      await Promise.all([
        this.prisma.organizationMembership?.findMany
          ? this.prisma.organizationMembership
              .findMany({
                where: {
                  organizationId: principal.organizationId,
                  role: 'GUARDIAN',
                  status: 'ACTIVE',
                },
              })
              .then((r: any[]) => r.length)
          : Promise.resolve(0),
        this.prisma.driver?.findMany
          ? this.prisma.driver
              .findMany({
                where: {
                  organizationId: principal.organizationId,
                  isActive: true,
                },
              })
              .then((r: any[]) => r.length)
          : Promise.resolve(0),
        this.prisma.deviceToken?.findMany
          ? this.prisma.deviceToken.findMany({
              where: {
                organizationId: principal.organizationId,
                isActive: true,
              },
            })
          : Promise.resolve([]),
        this.prisma.child?.findMany
          ? this.prisma.child.findMany({
              where: {
                organizationId: principal.organizationId,
                isActive: true,
              },
            })
          : Promise.resolve([]),
        this.prisma.route?.findMany
          ? this.prisma.route.findMany({
              where: {
                organizationId: principal.organizationId,
                isActive: true,
              },
            })
          : Promise.resolve([]),
      ]);

    const zones = Array.from(
      new Set(
        (children as any[])
          .map((c) => c.gradeOrGroup)
          .filter((z): z is string => Boolean(z && z.trim())),
      ),
    ).sort();

    const sorted = list
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      summary: {
        totalCampaigns: sorted.length,
        sentCount: sorted.filter((c) => c.status === 'SENT').length,
        scheduledCount: sorted.filter((c) => c.status === 'SCHEDULED').length,
        draftCount: sorted.filter((c) => c.status === 'DRAFT').length,
        totalNotificationsDelivered: sorted.reduce(
          (sum, c) => sum + c.deliveredCount,
          0,
        ),
        registeredDevicesCount: (devices as any[]).length,
        parentAudienceCount: parentCount,
        driverAudienceCount: driverCount,
      },
      filterOptions: {
        zones,
        routes: (routes as any[]).map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
        })),
      },
      campaigns: sorted,
    };
  }

  async createAdminCampaign(
    principal: AuthenticatedPrincipal,
    dto: CreatePushCampaignDto,
    ipAddress?: string,
  ) {
    const mode = dto.deliveryMode ?? 'SEND_NOW';
    if (mode === 'SCHEDULE') {
      if (!dto.scheduledAt) {
        throw new BadRequestException(
          'scheduledAt is required when deliveryMode is SCHEDULE.',
        );
      }
      if (new Date(dto.scheduledAt).getTime() <= Date.now()) {
        throw new BadRequestException(
          'scheduledAt must be a future date and time.',
        );
      }
    }

    const estimate = await this.resolveCampaignRecipients(
      principal.organizationId,
      dto,
    );

    const nowIso = new Date().toISOString();
    const record: PushCampaignRecord = {
      id: randomUUID(),
      organizationId: principal.organizationId,
      name: dto.name.trim(),
      audience: dto.audience,
      segment: dto.segment ?? 'ALL',
      zone: dto.zone?.trim() || null,
      routeId: dto.routeId?.trim() || null,
      title: dto.title.trim(),
      body: dto.body.trim(),
      priority: dto.priority ?? 'NORMAL',
      deepLink: dto.deepLink?.trim() || 'home',
      status: mode === 'SCHEDULE' ? 'SCHEDULED' : 'DRAFT',
      scheduledAt: mode === 'SCHEDULE' ? (dto.scheduledAt ?? null) : null,
      sentAt: null,
      recipientCount: estimate.userIds.length,
      deliveredCount: 0,
      createdByUserId: principal.userId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.getOrgCampaigns(principal.organizationId).unshift(record);

    if (mode === 'SEND_NOW') {
      return this.dispatchCampaignToRecipients(principal, record, ipAddress);
    }

    if (this.audit) {
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action:
          mode === 'SCHEDULE'
            ? 'admin.campaign.scheduled'
            : 'admin.campaign.draft_created',
        resourceType: 'PushCampaign',
        resourceId: record.id,
        outcome: 'SUCCESS',
        ipAddress,
        metadata: {
          name: record.name,
          audience: record.audience,
          scheduledAt: record.scheduledAt,
          estimatedRecipients: record.recipientCount,
        },
      });
    }

    return record;
  }

  async sendAdminCampaignNow(
    principal: AuthenticatedPrincipal,
    campaignId: string,
    ipAddress?: string,
  ) {
    const campaign = this.getOrgCampaigns(principal.organizationId).find(
      (c) => c.id === campaignId,
    );
    if (!campaign) {
      throw new NotFoundException('Push campaign not found.');
    }
    if (campaign.status === 'SENT') {
      throw new BadRequestException('Campaign has already been sent.');
    }
    if (campaign.status === 'CANCELLED') {
      throw new BadRequestException('Cancelled campaign cannot be sent.');
    }
    return this.dispatchCampaignToRecipients(principal, campaign, ipAddress);
  }

  async cancelAdminCampaign(
    principal: AuthenticatedPrincipal,
    campaignId: string,
    ipAddress?: string,
  ) {
    const campaign = this.getOrgCampaigns(principal.organizationId).find(
      (c) => c.id === campaignId,
    );
    if (!campaign) {
      throw new NotFoundException('Push campaign not found.');
    }
    if (campaign.status === 'SENT') {
      throw new BadRequestException('Sent campaign cannot be cancelled.');
    }
    campaign.status = 'CANCELLED';
    campaign.updatedAt = new Date().toISOString();

    if (this.audit) {
      await this.audit.record({
        organizationId: principal.organizationId,
        actorUserId: principal.userId,
        actorRole: principal.role,
        action: 'admin.campaign.cancelled',
        resourceType: 'PushCampaign',
        resourceId: campaign.id,
        outcome: 'SUCCESS',
        ipAddress,
      });
    }

    return campaign;
  }
}
