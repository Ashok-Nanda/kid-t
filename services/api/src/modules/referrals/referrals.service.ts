import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { AuditService } from '../audit/audit.service';
import { InviteReferralDto } from './dto/referral.dto';

export type ReferralStatus = 'WAITING_FOR_SUBSCRIPTION' | 'SUBSCRIBED';

export interface ReferralRecord {
  id: string;
  organizationId: string;
  referrerUserId: string;
  referredName: string;
  referredContactMasked: string;
  status: ReferralStatus;
  pointsAwarded: number;
  createdAt: string;
  subscribedAt: string | null;
}

export const SUBSCRIPTION_REWARD_POINTS = 500;

@Injectable()
export class ReferralsService {
  private readonly records = new Map<string, ReferralRecord>();

  constructor(private readonly audit: AuditService) {}

  private referralCodeForUser(userId: string): string {
    const suffix = userId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
    return `KIDT-${suffix || 'PARENT'}`;
  }

  private maskContact(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed.length <= 4) return '****';
    return `${trimmed.slice(0, 2)}****${trimmed.slice(-2)}`;
  }

  async getSummary(principal: AuthenticatedPrincipal) {
    const mine = Array.from(this.records.values())
      .filter(
        (r) =>
          r.organizationId === principal.organizationId &&
          r.referrerUserId === principal.userId,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const pointsBalance = mine.reduce((sum, r) => sum + r.pointsAwarded, 0);
    const pendingCount = mine.filter(
      (r) => r.status === 'WAITING_FOR_SUBSCRIPTION',
    ).length;
    const subscribedCount = mine.filter((r) => r.status === 'SUBSCRIBED').length;

    return {
      referralCode: this.referralCodeForUser(principal.userId),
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
  ) {
    const record: ReferralRecord = {
      id: randomUUID(),
      organizationId: principal.organizationId,
      referrerUserId: principal.userId,
      referredName: dto.referredName.trim(),
      referredContactMasked: this.maskContact(dto.referredContact),
      status: 'WAITING_FOR_SUBSCRIPTION',
      pointsAwarded: 0, // Zero points until referred parent completes subscription
      createdAt: new Date().toISOString(),
      subscribedAt: null,
    };
    this.records.set(record.id, record);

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
   * Credits SUBSCRIPTION_REWARD_POINTS once the referred parent subscribes.
   * Idempotent: calling twice never double-credits points.
   */
  async activateSubscription(
    principal: AuthenticatedPrincipal,
    referralId: string,
    ipAddress?: string,
  ) {
    const record = this.records.get(referralId);
    if (
      !record ||
      record.organizationId !== principal.organizationId ||
      record.referrerUserId !== principal.userId
    ) {
      throw new NotFoundException('Referral record not found.');
    }

    if (record.status === 'SUBSCRIBED') {
      return { referral: record, alreadyCredited: true };
    }

    record.status = 'SUBSCRIBED';
    record.pointsAwarded = SUBSCRIPTION_REWARD_POINTS;
    record.subscribedAt = new Date().toISOString();

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'referral.subscription_points_credited',
      resourceType: 'referral',
      resourceId: record.id,
      outcome: 'SUCCESS',
      metadata: { pointsAwarded: SUBSCRIPTION_REWARD_POINTS },
      ipAddress,
    });

    return { referral: record, alreadyCredited: false };
  }
}
