import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { InviteReferralDto } from './dto/referral.dto';

export type ReferralStatus = 'WAITING_FOR_SUBSCRIPTION' | 'SUBSCRIBED';

export interface ReferralRecord {
  id: string;
  organizationId: string;
  referrerUserId: string;
  referralCodeId: string | null;
  referredName: string;
  referredContactMasked: string;
  status: ReferralStatus;
  pointsAwarded: number;
  createdAt: string;
  qualifiedAt: string | null;
  subscribedAt: string | null;
}

export const SUBSCRIPTION_REWARD_POINTS = 500;

@Injectable()
export class ReferralsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  private buildReferralCode(userId: string): string {
    const suffix = userId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
    return `KIDT-${suffix || 'PARENT'}`;
  }

  private async ensureReferralCode(userId: string) {
    const code = this.buildReferralCode(userId);
    return this.prisma.referralCode.upsert({
      where: { ownerUserId: userId },
      update: {},
      create: {
        ownerUserId: userId,
        code,
        status: 'ACTIVE',
      },
    });
  }

  private maskContact(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed.length <= 4) return '****';
    return `${trimmed.slice(0, 2)}****${trimmed.slice(-2)}`;
  }

  private toRecord(row: any): ReferralRecord {
    return {
      id: row.id,
      organizationId: row.organizationId,
      referrerUserId: row.referrerUserId,
      referralCodeId: row.referralCodeId ?? null,
      referredName: row.referredName,
      referredContactMasked: row.referredContactMasked,
      status: row.status as ReferralStatus,
      pointsAwarded: row.pointsAwarded,
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
      qualifiedAt:
        row.qualifiedAt instanceof Date
          ? row.qualifiedAt.toISOString()
          : row.qualifiedAt
            ? String(row.qualifiedAt)
            : null,
      subscribedAt:
        row.subscribedAt instanceof Date
          ? row.subscribedAt.toISOString()
          : row.subscribedAt
            ? String(row.subscribedAt)
            : null,
    };
  }

  async getSummary(principal: AuthenticatedPrincipal) {
    const [refCodeRow, rows, ledgerEntries] = await Promise.all([
      this.ensureReferralCode(principal.userId),
      this.prisma.referral.findMany({
        where: {
          organizationId: principal.organizationId,
          referrerUserId: principal.userId,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.rewardPointsLedger.findMany({
        where: { userId: principal.userId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const mine = rows.map((r: any) => this.toRecord(r));

    // Balance is derived strictly from the immutable reward_points_ledger entries
    const pointsBalance = ledgerEntries.reduce((sum: number, e: any) => {
      if (e.entryType === 'CREDIT') return sum + e.points;
      return sum - e.points;
    }, 0);

    const pendingCount = mine.filter(
      (r) => r.status === 'WAITING_FOR_SUBSCRIPTION',
    ).length;
    const subscribedCount = mine.filter((r) => r.status === 'SUBSCRIBED').length;

    return {
      referralCode: refCodeRow.code,
      pointsBalance,
      pointsPerSubscription: SUBSCRIPTION_REWARD_POINTS,
      pendingCount,
      subscribedCount,
      referrals: mine,
    };
  }

  async createInvite(
    principal: AuthenticatedPrincipal,
    dto: InviteReferralDto,
    ipAddress?: string,
  ): Promise<ReferralRecord> {
    const refCodeRow = await this.ensureReferralCode(principal.userId);
    const row = await this.prisma.referral.create({
      data: {
        organizationId: principal.organizationId,
        referrerUserId: principal.userId,
        referralCodeId: refCodeRow.id,
        referredName: dto.referredName.trim(),
        referredContactMasked: this.maskContact(dto.referredContact),
        status: 'WAITING_FOR_SUBSCRIPTION',
        pointsAwarded: 0, // Zero points until referred parent completes subscription
      },
    });
    const record = this.toRecord(row);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'referral.invited',
      resourceType: 'referral',
      resourceId: record.id,
      outcome: 'SUCCESS',
      ipAddress,
    });

    return record;
  }

  /**
   * Credits SUBSCRIPTION_REWARD_POINTS into immutable reward_points_ledger once the
   * referred parent subscribes. Idempotent: calling twice never double-credits.
   */
  async activateSubscription(
    principal: AuthenticatedPrincipal,
    referralId: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.referral.findFirst({
      where: {
        id: referralId,
        organizationId: principal.organizationId,
        referrerUserId: principal.userId,
      },
    });
    if (!existing) {
      throw new NotFoundException('Referral record not found.');
    }

    if (existing.status === 'SUBSCRIBED') {
      return { referral: this.toRecord(existing), alreadyCredited: true };
    }

    const now = new Date();
    const updated = await this.prisma.referral.update({
      where: { id: existing.id },
      data: {
        status: 'SUBSCRIBED',
        pointsAwarded: SUBSCRIPTION_REWARD_POINTS,
        qualifiedAt: now,
        subscribedAt: now,
      },
    });

    await this.prisma.rewardPointsLedger.upsert({
      where: { idempotencyKey: `referral-sub-${existing.id}` },
      update: {},
      create: {
        userId: principal.userId,
        referralId: existing.id,
        entryType: 'CREDIT',
        points: SUBSCRIPTION_REWARD_POINTS,
        reason: 'Referred parent activated subscription',
        idempotencyKey: `referral-sub-${existing.id}`,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'referral.subscription_points_credited',
      resourceType: 'referral',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      metadata: { pointsAwarded: SUBSCRIPTION_REWARD_POINTS },
      ipAddress,
    });

    if (this.notifications) {
      await this.notifications.notifyUser({
        organizationId: principal.organizationId,
        userId: principal.userId,
        eventType: 'REFERRAL_REWARD_UNLOCKED',
        title: '500 Referral Points Earned!',
        body: 'Your invited friend activated a subscription. You unlocked 1 free month — redeem anytime in Payments.',
        priority: 'HIGH',
        deepLink: 'referrals',
      });
    }

    return { referral: this.toRecord(updated), alreadyCredited: false };
  }
}
