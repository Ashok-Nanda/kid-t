import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticatedPrincipal, IntegrationCategory } from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  AdminManualSubscriptionDto,
  AdminRefundPaymentDto,
  AdminSendPaymentReminderDto,
  AdminUpdateSubscriptionStatusDto,
  CreateRazorpayOrderDto,
  RedeemReferralSubscriptionDto,
  VerifyRazorpayPaymentDto,
} from './dto/subscription.dto';

export const MONTHLY_SUBSCRIPTION_INR = 29;
export const POINTS_PER_FREE_MONTH = 500;
export const EXPIRING_SOON_DAYS = 7;
export const SUBSCRIPTION_PERIOD_DAYS = 30;

interface ResolvedRazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  monthlyPriceInr: number;
  isLiveConfigured: boolean;
  mode: string;
}

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  private async emitNotification(input: {
    organizationId: string;
    userId: string;
    eventType: string;
    title: string;
    body: string;
    priority?: 'NORMAL' | 'HIGH';
    deepLink?: string;
  }) {
    if (this.notifications) {
      await this.notifications.notifyUser(input);
      return;
    }
    if (this.prisma.notification?.create) {
      await this.prisma.notification
        .create({
          data: {
            organizationId: input.organizationId,
            userId: input.userId,
            eventType: input.eventType,
            title: input.title,
            body: input.body,
          },
        })
        .catch(() => {});
    }
  }

  private decryptChildName(
    child?: { fullNameEncrypted?: string | null; displayCode?: string | null } | null,
  ): string {
    if (child?.fullNameEncrypted) {
      try {
        return this.crypto.decryptField(child.fullNameEncrypted);
      } catch {
        // fallback to displayCode
      }
    }
    return child?.displayCode ?? 'Child';
  }

  private computeExpiryInfo(expiresAt: Date | null | undefined, now = new Date()) {
    if (!expiresAt) {
      return {
        status: 'NONE' as const,
        daysRemaining: 0,
        isActive: false,
        isExpiringSoon: false,
        isExpired: false,
      };
    }
    const diffMs = expiresAt.getTime() - now.getTime();
    if (diffMs <= 0) {
      return {
        status: 'EXPIRED' as const,
        daysRemaining: 0,
        isActive: false,
        isExpiringSoon: false,
        isExpired: true,
      };
    }
    const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
    const isExpiringSoon = daysRemaining <= EXPIRING_SOON_DAYS;
    return {
      status: isExpiringSoon ? ('EXPIRING_SOON' as const) : ('ACTIVE' as const),
      daysRemaining,
      isActive: true,
      isExpiringSoon,
      isExpired: false,
    };
  }

  private async resolveRazorpayConfig(
    organizationId: string,
  ): Promise<ResolvedRazorpayConfig> {
    let keyId = (process.env.RAZORPAY_KEY_ID ?? '').trim();
    let keySecret = (process.env.RAZORPAY_KEY_SECRET ?? '').trim();
    let webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET ?? '').trim();
    let monthlyPriceInr = MONTHLY_SUBSCRIPTION_INR;
    let mode = 'SANDBOX';

    try {
      const saved = await this.prisma.organizationIntegration.findUnique({
        where: {
          organizationId_category: {
            organizationId,
            category: IntegrationCategory.PAYMENT,
          },
        },
      });
      if (saved && saved.provider === 'RAZORPAY') {
        mode = saved.mode ?? 'SANDBOX';
        const cfg =
          saved.config && typeof saved.config === 'object'
            ? (saved.config as Record<string, unknown>)
            : {};
        const dbPub = String(cfg.publicKey ?? '').trim();
        if (dbPub) keyId = dbPub;
        const dbPrice = Number(cfg.parentSubscriptionInr ?? 0);
        if (Number.isFinite(dbPrice) && dbPrice > 0) {
          monthlyPriceInr = Math.round(dbPrice);
        }
        if (saved.secretsEncrypted) {
          try {
            const decrypted = JSON.parse(
              this.crypto.decryptField(saved.secretsEncrypted),
            ) as Record<string, string>;
            if (decrypted.secretKey?.trim()) {
              keySecret = decrypted.secretKey.trim();
            }
            if (decrypted.webhookSecret?.trim()) {
              webhookSecret = decrypted.webhookSecret.trim();
            }
          } catch {
            // ignore corrupted secrets
          }
        }
      }
    } catch {
      // fallback to env vars
    }

    const isPlaceholder = (v: string) =>
      !v || v.includes('replace_me') || v.includes('replace_with');
    const isLiveConfigured =
      !isPlaceholder(keyId) &&
      keyId.startsWith('rzp_') &&
      !isPlaceholder(keySecret);

    return {
      keyId: isLiveConfigured ? keyId : 'rzp_test_kidt_sandbox',
      keySecret: isLiveConfigured ? keySecret : 'kidt_dev_sandbox_secret',
      webhookSecret: !isPlaceholder(webhookSecret)
        ? webhookSecret
        : 'kidt_dev_webhook_secret',
      monthlyPriceInr,
      isLiveConfigured,
      mode,
    };
  }

  private verifyHmacSha256(payload: string, secret: string, signature: string): boolean {
    const expected = createHmac('sha256', secret).update(payload).digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  private async assertParentChild(
    principal: AuthenticatedPrincipal,
    childId: string,
  ) {
    const link = await this.prisma.guardianChild.findFirst({
      where: {
        organizationId: principal.organizationId,
        guardianUserId: principal.userId,
        childId,
        status: 'VERIFIED',
        revokedAt: null,
      },
      include: { child: true },
    });
    if (!link) {
      throw new ForbiddenException(
        'Guardian does not have verified access to this child.',
      );
    }
    return link;
  }

  private async assertDriverAcceptedChild(
    principal: AuthenticatedPrincipal,
    childId: string,
  ) {
    const roster = await this.prisma.driverRosterLink.findFirst({
      where: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId,
        status: 'ACCEPTED',
      },
    });
    if (!roster) {
      throw new BadRequestException(
        'Auto driver must accept this child link request before subscribing.',
      );
    }
    return roster;
  }

  private async getReferralPointsBalance(userId: string): Promise<number> {
    const ledger = await this.prisma.rewardPointsLedger.findMany({
      where: { userId },
    });
    return ledger.reduce((sum: number, e: any) => {
      if (e.entryType === 'CREDIT') return sum + e.points;
      return sum - e.points;
    }, 0);
  }

  private async activateOrExtendSubscription(input: {
    organizationId: string;
    parentUserId: string;
    childId: string;
    months: number;
    amountInr: number;
    source:
      | 'RAZORPAY'
      | 'REFERRAL_FREE'
      | 'ADMIN_MANUAL'
      | 'CASH'
      | 'UPI_MANUAL'
      | 'COMPLIMENTARY';
    paymentId: string;
  }) {
    const now = new Date();
    const existing = await this.prisma.parentSubscription.findUnique({
      where: {
        organizationId_childId: {
          organizationId: input.organizationId,
          childId: input.childId,
        },
      },
    });

    const baseDate =
      existing && existing.expiresAt.getTime() > now.getTime()
        ? existing.expiresAt
        : now;
    const nextExpiresAt = new Date(
      baseDate.getTime() +
        input.months * SUBSCRIPTION_PERIOD_DAYS * 24 * 60 * 60 * 1000,
    );

    return this.prisma.parentSubscription.upsert({
      where: {
        organizationId_childId: {
          organizationId: input.organizationId,
          childId: input.childId,
        },
      },
      update: {
        parentUserId: input.parentUserId,
        amountInr: input.amountInr,
        status: 'ACTIVE',
        source: input.source,
        expiresAt: nextExpiresAt,
        lastPaymentId: input.paymentId,
      },
      create: {
        organizationId: input.organizationId,
        parentUserId: input.parentUserId,
        childId: input.childId,
        planCode: 'MONTHLY_29',
        amountInr: input.amountInr,
        status: 'ACTIVE',
        source: input.source,
        startedAt: now,
        expiresAt: nextExpiresAt,
        lastPaymentId: input.paymentId,
      },
    });
  }

  /**
   * Parent overview: all children with live subscription status & expiry countdown,
   * referral points & free months available, and payment transaction history.
   */
  async getParentOverview(principal: AuthenticatedPrincipal) {
    const [rzp, links, acceptedRosterLinks, subscriptions, payments, pointsBalance] =
      await Promise.all([
        this.resolveRazorpayConfig(principal.organizationId),
        this.prisma.guardianChild.findMany({
          where: {
            organizationId: principal.organizationId,
            guardianUserId: principal.userId,
            status: 'VERIFIED',
            revokedAt: null,
          },
          include: { child: true },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.driverRosterLink.findMany({
          where: {
            organizationId: principal.organizationId,
            parentUserId: principal.userId,
            status: 'ACCEPTED',
          },
        }),
        this.prisma.parentSubscription.findMany({
          where: {
            organizationId: principal.organizationId,
            parentUserId: principal.userId,
          },
          orderBy: { expiresAt: 'asc' },
        }),
        this.prisma.paymentTransaction.findMany({
          where: {
            organizationId: principal.organizationId,
            parentUserId: principal.userId,
          },
          include: { child: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        this.getReferralPointsBalance(principal.userId),
      ]);

    const acceptedChildIds = new Set<string>(
      acceptedRosterLinks.map((r: any) => String(r.childId)),
    );
    const eligibleLinks = links.filter((l: any) =>
      acceptedChildIds.has(String(l.childId)),
    );

    const now = new Date();
    const subByChild = new Map<string, any>();
    for (const s of subscriptions) {
      subByChild.set(s.childId, s);
    }

    const childSubscriptions = eligibleLinks.map((l: any) => {
      const sub = subByChild.get(l.childId);
      const expiry = this.computeExpiryInfo(sub?.expiresAt ?? null, now);
      return {
        childId: l.childId,
        childName: this.decryptChildName(l.child),
        childCode: l.child?.displayCode ?? 'KID',
        subscriptionId: sub?.id ?? null,
        planCode: sub?.planCode ?? 'MONTHLY_29',
        amountInr: sub?.amountInr ?? rzp.monthlyPriceInr,
        source: sub?.source ?? null,
        status: expiry.status,
        daysRemaining: expiry.daysRemaining,
        isActive: expiry.isActive,
        isExpiringSoon: expiry.isExpiringSoon,
        isExpired: expiry.isExpired,
        startedAt: sub?.startedAt ? sub.startedAt.toISOString() : null,
        expiresAt: sub?.expiresAt ? sub.expiresAt.toISOString() : null,
      };
    });

    const freeMonthsAvailable = Math.floor(
      Math.max(0, pointsBalance) / POINTS_PER_FREE_MONTH,
    );

    return {
      monthlyPriceInr: rzp.monthlyPriceInr,
      currency: 'INR',
      razorpayKeyId: rzp.keyId,
      razorpayConfigured: rzp.isLiveConfigured,
      gatewayMode: rzp.isLiveConfigured ? rzp.mode : 'SANDBOX',
      referralPointsBalance: Math.max(0, pointsBalance),
      pointsPerFreeMonth: POINTS_PER_FREE_MONTH,
      freeMonthsAvailable,
      expiringSoonCount: childSubscriptions.filter((c) => c.isExpiringSoon).length,
      expiredCount: childSubscriptions.filter((c) => c.isExpired).length,
      activeCount: childSubscriptions.filter((c) => c.isActive).length,
      subscriptions: childSubscriptions,
      payments: payments.map((p: any) => ({
        id: p.id,
        childId: p.childId,
        childName: this.decryptChildName(p.child),
        provider: p.provider,
        amountInr: p.amountInr,
        currency: p.currency,
        status: p.status,
        razorpayOrderId: p.razorpayOrderId ?? null,
        razorpayPaymentId: p.razorpayPaymentId ?? null,
        referralPointsUsed: p.referralPointsUsed ?? 0,
        receipt: p.receipt,
        paidAt: p.paidAt ? p.paidAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Step 1 of Razorpay checkout: create an order for ₹29 x months for a child.
   */
  async createRazorpayOrder(
    principal: AuthenticatedPrincipal,
    dto: CreateRazorpayOrderDto,
    ipAddress?: string,
  ) {
    const link = await this.assertParentChild(principal, dto.childId);
    await this.assertDriverAcceptedChild(principal, dto.childId);
    const months = dto.months ?? 1;
    const rzp = await this.resolveRazorpayConfig(principal.organizationId);
    const amountInr = rzp.monthlyPriceInr * months;
    const amountPaise = amountInr * 100;
    const receipt = `kidt_${dto.childId.slice(0, 8)}_${Date.now()}`;

    let razorpayOrderId = `order_rzp_sandbox_${randomUUID().replace(/-/g, '').slice(0, 14)}`;
    let isSandbox = !rzp.isLiveConfigured;

    if (rzp.isLiveConfigured) {
      const authHeader = Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString(
        'base64',
      );
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
          notes: {
            organizationId: principal.organizationId,
            parentUserId: principal.userId,
            childId: dto.childId,
            months: String(months),
          },
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new BadRequestException(
          `Razorpay order creation failed (${res.status}): ${errText || 'Check Razorpay credentials.'}`,
        );
      }
      const orderJson = (await res.json()) as { id?: string };
      if (!orderJson.id) {
        throw new BadRequestException('Razorpay did not return an order ID.');
      }
      razorpayOrderId = orderJson.id;
      isSandbox = false;
    }

    const tx = await this.prisma.paymentTransaction.create({
      data: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId: dto.childId,
        provider: 'RAZORPAY',
        amountInr,
        amountPaise,
        currency: 'INR',
        status: 'CREATED',
        razorpayOrderId,
        receipt,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'payment.razorpay_order_created',
      resourceType: 'payment_transaction',
      resourceId: tx.id,
      outcome: 'SUCCESS',
      metadata: {
        childId: dto.childId,
        months,
        amountInr,
        razorpayOrderId,
        isSandbox,
      },
      ipAddress,
    });

    return {
      transactionId: tx.id,
      orderId: razorpayOrderId,
      amountInr,
      amountPaise,
      currency: 'INR',
      keyId: rzp.keyId,
      isSandbox,
      months,
      childId: dto.childId,
      childName: this.decryptChildName(link.child),
      planName: `Kid T Safety Pass (₹${rzp.monthlyPriceInr}/mo)`,
      receipt,
    };
  }

  /**
   * Step 2 of Razorpay checkout: verify HMAC-SHA256 signature and activate/extend subscription.
   */
  async verifyRazorpayPayment(
    principal: AuthenticatedPrincipal,
    dto: VerifyRazorpayPaymentDto,
    ipAddress?: string,
  ) {
    const tx = await this.prisma.paymentTransaction.findUnique({
      where: { razorpayOrderId: dto.razorpayOrderId },
    });
    if (
      !tx ||
      tx.organizationId !== principal.organizationId ||
      tx.parentUserId !== principal.userId
    ) {
      throw new NotFoundException('Payment order not found.');
    }

    if (tx.status === 'PAID') {
      const existingSub = await this.prisma.parentSubscription.findUnique({
        where: {
          organizationId_childId: {
            organizationId: tx.organizationId,
            childId: tx.childId,
          },
        },
      });
      return {
        verified: true,
        alreadyProcessed: true,
        transactionId: tx.id,
        subscription: existingSub,
      };
    }

    const rzp = await this.resolveRazorpayConfig(principal.organizationId);
    const payload = `${dto.razorpayOrderId}|${dto.razorpayPaymentId}`;
    const isSandboxOrder =
      dto.razorpayOrderId.startsWith('order_rzp_sandbox_') &&
      process.env.NODE_ENV !== 'production';

    const validSignature =
      this.verifyHmacSha256(payload, rzp.keySecret, dto.razorpaySignature) ||
      (isSandboxOrder && dto.razorpaySignature === 'sandbox_verified_sig');

    if (!validSignature) {
      await this.prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: 'FAILED',
          failureReason: 'Invalid Razorpay signature.',
        },
      });
      throw new UnauthorizedException('Invalid Razorpay payment signature.');
    }

    const months = Math.max(
      1,
      Math.round(tx.amountInr / Math.max(1, rzp.monthlyPriceInr)),
    );
    const sub = await this.activateOrExtendSubscription({
      organizationId: tx.organizationId,
      parentUserId: tx.parentUserId,
      childId: tx.childId,
      months,
      amountInr: rzp.monthlyPriceInr,
      source: 'RAZORPAY',
      paymentId: dto.razorpayPaymentId,
    });

    await this.prisma.paymentTransaction.update({
      where: { id: tx.id },
      data: {
        status: 'PAID',
        subscriptionId: sub.id,
        razorpayPaymentId: dto.razorpayPaymentId,
        razorpaySignature: dto.razorpaySignature,
        paidAt: new Date(),
      },
    });

    await this.emitNotification({
      organizationId: tx.organizationId,
      userId: tx.parentUserId,
      eventType: 'SUBSCRIPTION_ACTIVATED',
      title: 'Kid T Safety Plan Activated',
      body: `Payment of ₹${tx.amountInr} confirmed. Your child’s live tracking & safety plan is active for ${months} month(s).`,
      priority: 'NORMAL',
      deepLink: 'subscriptions',
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'payment.razorpay_verified',
      resourceType: 'parent_subscription',
      resourceId: sub.id,
      outcome: 'SUCCESS',
      metadata: {
        transactionId: tx.id,
        razorpayOrderId: dto.razorpayOrderId,
        razorpayPaymentId: dto.razorpayPaymentId,
        amountInr: tx.amountInr,
        expiresAt: sub.expiresAt.toISOString(),
      },
      ipAddress,
    });

    return {
      verified: true,
      alreadyProcessed: false,
      transactionId: tx.id,
      subscription: {
        id: sub.id,
        childId: sub.childId,
        source: sub.source,
        expiresAt: sub.expiresAt.toISOString(),
        ...this.computeExpiryInfo(sub.expiresAt),
      },
    };
  }

  /**
   * Redeem 500 referral reward points for 1 free month (30 days) of ₹29 subscription.
   */
  async redeemReferralFreeSubscription(
    principal: AuthenticatedPrincipal,
    dto: RedeemReferralSubscriptionDto,
    ipAddress?: string,
  ) {
    await this.assertParentChild(principal, dto.childId);
    await this.assertDriverAcceptedChild(principal, dto.childId);
    const balance = await this.getReferralPointsBalance(principal.userId);
    if (balance < POINTS_PER_FREE_MONTH) {
      throw new BadRequestException(
        `You need ${POINTS_PER_FREE_MONTH} referral points for a free month (current balance: ${balance} pts).`,
      );
    }

    const rzp = await this.resolveRazorpayConfig(principal.organizationId);
    const receipt = `ref_free_${dto.childId.slice(0, 8)}_${Date.now()}`;

    await this.prisma.rewardPointsLedger.create({
      data: {
        userId: principal.userId,
        entryType: 'DEBIT',
        points: POINTS_PER_FREE_MONTH,
        reason: 'Redeemed 1 free month Kid T subscription',
        idempotencyKey: `redeem-sub-${principal.userId}-${receipt}`,
      },
    });

    const sub = await this.activateOrExtendSubscription({
      organizationId: principal.organizationId,
      parentUserId: principal.userId,
      childId: dto.childId,
      months: 1,
      amountInr: rzp.monthlyPriceInr,
      source: 'REFERRAL_FREE',
      paymentId: receipt,
    });

    const tx = await this.prisma.paymentTransaction.create({
      data: {
        organizationId: principal.organizationId,
        parentUserId: principal.userId,
        childId: dto.childId,
        subscriptionId: sub.id,
        provider: 'REFERRAL_POINTS',
        amountInr: 0,
        amountPaise: 0,
        currency: 'INR',
        status: 'REDEEMED_FREE',
        referralPointsUsed: POINTS_PER_FREE_MONTH,
        receipt,
        paidAt: new Date(),
      },
    });

    await this.emitNotification({
      organizationId: principal.organizationId,
      userId: principal.userId,
      eventType: 'SUBSCRIPTION_ACTIVATED',
      title: '1 Free Month Activated!',
      body: `500 referral points redeemed. Your child’s ₹${rzp.monthlyPriceInr}/mo safety plan is active for 30 days.`,
      priority: 'NORMAL',
      deepLink: 'subscriptions',
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'subscription.referral_free_redeemed',
      resourceType: 'parent_subscription',
      resourceId: sub.id,
      outcome: 'SUCCESS',
      metadata: {
        transactionId: tx.id,
        pointsUsed: POINTS_PER_FREE_MONTH,
        remainingPoints: balance - POINTS_PER_FREE_MONTH,
        expiresAt: sub.expiresAt.toISOString(),
      },
      ipAddress,
    });

    return {
      redeemed: true,
      pointsUsed: POINTS_PER_FREE_MONTH,
      remainingPoints: balance - POINTS_PER_FREE_MONTH,
      transactionId: tx.id,
      subscription: {
        id: sub.id,
        childId: sub.childId,
        source: sub.source,
        expiresAt: sub.expiresAt.toISOString(),
        ...this.computeExpiryInfo(sub.expiresAt),
      },
    };
  }

  /**
   * Razorpay server-to-server webhook handler (`payment.captured` / `payment.failed`).
   */
  async handleRazorpayWebhook(
    rawPayload: string,
    signatureHeader: string | undefined,
    body: any,
  ) {
    if (!signatureHeader) {
      throw new UnauthorizedException('Missing x-razorpay-signature header.');
    }

    const paymentEntity = body?.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id as string | undefined;
    const paymentId = paymentEntity?.id as string | undefined;
    const event = String(body?.event ?? '');

    const tx = orderId
      ? await this.prisma.paymentTransaction.findUnique({
          where: { razorpayOrderId: orderId },
        })
      : null;

    const orgId = tx?.organizationId ?? '';
    const rzp = orgId
      ? await this.resolveRazorpayConfig(orgId)
      : {
          keyId: '',
          keySecret: '',
          webhookSecret:
            process.env.RAZORPAY_WEBHOOK_SECRET ?? 'kidt_dev_webhook_secret',
          monthlyPriceInr: MONTHLY_SUBSCRIPTION_INR,
          isLiveConfigured: false,
          mode: 'SANDBOX',
        };

    const valid = this.verifyHmacSha256(
      rawPayload,
      rzp.webhookSecret,
      signatureHeader,
    );
    if (!valid) {
      throw new UnauthorizedException('Invalid Razorpay webhook signature.');
    }

    if (!tx) {
      return { received: true, matched: false };
    }

    if (event === 'payment.captured' && tx.status !== 'PAID') {
      const months = Math.max(
        1,
        Math.round(tx.amountInr / Math.max(1, rzp.monthlyPriceInr)),
      );
      const sub = await this.activateOrExtendSubscription({
        organizationId: tx.organizationId,
        parentUserId: tx.parentUserId,
        childId: tx.childId,
        months,
        amountInr: rzp.monthlyPriceInr,
        source: 'RAZORPAY',
        paymentId: paymentId ?? tx.receipt,
      });
      await this.prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: 'PAID',
          subscriptionId: sub.id,
          razorpayPaymentId: paymentId ?? tx.razorpayPaymentId,
          paidAt: new Date(),
        },
      });
      await this.emitNotification({
        organizationId: tx.organizationId,
        userId: tx.parentUserId,
        eventType: 'SUBSCRIPTION_ACTIVATED',
        title: 'Kid T Safety Plan Activated',
        body: `Razorpay payment of ₹${tx.amountInr} captured. Your child safety plan is active for ${months} month(s).`,
        priority: 'NORMAL',
        deepLink: 'subscriptions',
      });
      return { received: true, matched: true, status: 'PAID' };
    }

    if (event === 'payment.failed' && tx.status === 'CREATED') {
      await this.prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: {
          status: 'FAILED',
          failureReason:
            paymentEntity?.error_description ?? 'Payment failed at Razorpay.',
        },
      });
      await this.emitNotification({
        organizationId: tx.organizationId,
        userId: tx.parentUserId,
        eventType: 'PAYMENT_FAILED',
        title: 'Payment Failed — Action Needed',
        body: 'Your Kid T subscription payment did not go through. Open Payments to retry or pay.',
        priority: 'HIGH',
        deepLink: 'subscriptions',
      });
      return { received: true, matched: true, status: 'FAILED' };
    }

    return { received: true, matched: true, status: tx.status };
  }

  /**
   * Admin / Ops expiry, payment required queue, and customer 360° monitoring endpoint.
   */
  async getDriverCoinSettings(principal: AuthenticatedPrincipal) {
    const settings = await this.prisma.driverCoinSettings.findUnique({
      where: { organizationId: principal.organizationId },
    });
    return {
      isEnabled: settings?.isEnabled ?? false,
      coinsPer30DayCycle: settings?.coinsPer30DayCycle ?? 0,
      coinValuePaise: settings?.coinValuePaise ?? 1,
      version: settings?.version ?? 0,
      updatedAt: settings?.updatedAt?.toISOString() ?? null,
    };
  }

  async updateDriverCoinSettings(
    principal: AuthenticatedPrincipal,
    dto: { isEnabled: boolean; coinsPer30DayCycle: number },
    ipAddress?: string,
  ) {
    if (typeof dto.isEnabled !== 'boolean') {
      throw new BadRequestException('isEnabled must be true or false.');
    }
    if (
      !Number.isInteger(dto.coinsPer30DayCycle) ||
      dto.coinsPer30DayCycle < 0 ||
      dto.coinsPer30DayCycle > 100000000
    ) {
      throw new BadRequestException('Coins per 30-day cycle must be a non-negative whole number.');
    }
    if (dto.isEnabled && dto.coinsPer30DayCycle < 1) {
      throw new BadRequestException('Set a positive 30-day coin reward before enabling driver coin payments.');
    }

    const previous = await this.prisma.driverCoinSettings.findUnique({
      where: { organizationId: principal.organizationId },
    });
    const nextVersion = (previous?.version ?? 0) + 1;
    const updated = await this.prisma.driverCoinSettings.upsert({
      where: { organizationId: principal.organizationId },
      update: {
        isEnabled: dto.isEnabled,
        coinsPer30DayCycle: dto.coinsPer30DayCycle,
        coinValuePaise: 1,
        version: nextVersion,
        updatedByUserId: principal.userId,
      },
      create: {
        organizationId: principal.organizationId,
        isEnabled: dto.isEnabled,
        coinsPer30DayCycle: dto.coinsPer30DayCycle,
        coinValuePaise: 1,
        version: nextVersion,
        updatedByUserId: principal.userId,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'admin.driver_coin_settings.updated',
      resourceType: 'DriverCoinSettings',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      ipAddress,
      metadata: {
        previousEnabled: previous?.isEnabled ?? false,
        isEnabled: updated.isEnabled,
        previousCoinsPer30DayCycle: previous?.coinsPer30DayCycle ?? 0,
        coinsPer30DayCycle: updated.coinsPer30DayCycle,
        version: updated.version,
      },
    });

    return {
      isEnabled: updated.isEnabled,
      coinsPer30DayCycle: updated.coinsPer30DayCycle,
      coinValuePaise: updated.coinValuePaise,
      version: updated.version,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async getAdminExpiryMonitor(principal: AuthenticatedPrincipal) {
    const [subs, payments, children, guardianMembers] = await Promise.all([
      this.prisma.parentSubscription.findMany({
        where: { organizationId: principal.organizationId },
        include: { child: true, parent: true },
        orderBy: { expiresAt: 'asc' },
      }),
      this.prisma.paymentTransaction.findMany({
        where: { organizationId: principal.organizationId },
        include: { child: true, parent: true },
        orderBy: { createdAt: 'desc' },
        take: 150,
      }),
      this.prisma.child?.findMany
        ? this.prisma.child.findMany({
            where: { organizationId: principal.organizationId, isActive: true },
            include: {
              guardianLinks: {
                where: { status: 'VERIFIED' },
                include: { guardian: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
      this.prisma.organizationMembership?.findMany
        ? this.prisma.organizationMembership.findMany({
            where: {
              organizationId: principal.organizationId,
              role: 'GUARDIAN',
            },
            include: { user: true },
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
    ]);

    const guardianUserIds = (guardianMembers as any[])
      .map((m) => m.user?.id)
      .filter(Boolean);
    const pointsLedger =
      guardianUserIds.length > 0 && this.prisma.rewardPointsLedger?.findMany
        ? await this.prisma.rewardPointsLedger.findMany({
            where: { userId: { in: guardianUserIds } },
          })
        : [];

    const now = new Date();
    const subByChildId = new Map<string, any>();

    const mappedSubs = subs.map((s: any) => {
      const expiry = this.computeExpiryInfo(s.expiresAt, now);
      const effectiveStatus =
        s.status === 'SUSPENDED' || s.status === 'CANCELLED'
          ? s.status
          : expiry.status;
      const item = {
        id: s.id,
        childId: s.childId,
        childName: this.decryptChildName(s.child),
        childCode: s.child?.displayCode ?? 'KID',
        parentUserId: s.parentUserId,
        parentName: s.parent?.displayName ?? 'Parent',
        planCode: s.planCode,
        amountInr: s.amountInr,
        source: s.source,
        status: effectiveStatus,
        daysRemaining:
          effectiveStatus === 'SUSPENDED' || effectiveStatus === 'CANCELLED'
            ? 0
            : expiry.daysRemaining,
        startedAt: s.startedAt.toISOString(),
        expiresAt: s.expiresAt.toISOString(),
      };
      subByChildId.set(s.childId, item);
      return item;
    });

    // Payment Required Queue: Unsubscribed, Expired, Suspended/Cancelled, or Expiring Soon (<= 5d)
    const paymentRequired: Array<{
      childId: string;
      childName: string;
      childCode: string;
      pickupZone: string;
      parentUserId: string | null;
      parentName: string;
      subscriptionId: string | null;
      urgency: 'UNSUBSCRIBED' | 'EXPIRED' | 'EXPIRING_SOON' | 'SUSPENDED';
      daysRemaining: number;
      expiresAt: string | null;
      amountDueInr: number;
    }> = [];

    for (const c of children as any[]) {
      const sub = subByChildId.get(c.id);
      const primaryLink = c.guardianLinks?.[0] ?? null;
      const primaryGuardian = primaryLink?.guardian ?? null;
      const parentUserId =
        sub?.parentUserId ??
        primaryLink?.guardianUserId ??
        primaryGuardian?.id ??
        null;
      const parentName =
        sub?.parentName ?? primaryGuardian?.displayName ?? 'Unlinked Parent';

      if (!sub) {
        paymentRequired.push({
          childId: c.id,
          childName: this.decryptChildName(c),
          childCode: c.displayCode ?? 'KID',
          pickupZone: c.gradeOrGroup ?? 'Unassigned',
          parentUserId,
          parentName,
          subscriptionId: null,
          urgency: 'UNSUBSCRIBED',
          daysRemaining: 0,
          expiresAt: null,
          amountDueInr: MONTHLY_SUBSCRIPTION_INR,
        });
      } else if (
        sub.status === 'EXPIRED' ||
        sub.status === 'EXPIRING_SOON' ||
        sub.status === 'SUSPENDED' ||
        sub.status === 'CANCELLED'
      ) {
        paymentRequired.push({
          childId: c.id,
          childName: sub.childName,
          childCode: sub.childCode,
          pickupZone: c.gradeOrGroup ?? 'Unassigned',
          parentUserId,
          parentName,
          subscriptionId: sub.id,
          urgency:
            sub.status === 'EXPIRING_SOON'
              ? 'EXPIRING_SOON'
              : sub.status === 'SUSPENDED' || sub.status === 'CANCELLED'
                ? 'SUSPENDED'
                : 'EXPIRED',
          daysRemaining: sub.daysRemaining,
          expiresAt: sub.expiresAt,
          amountDueInr: MONTHLY_SUBSCRIPTION_INR,
        });
      }
    }

    const urgencyRank: Record<string, number> = {
      EXPIRED: 0,
      SUSPENDED: 1,
      UNSUBSCRIBED: 2,
      EXPIRING_SOON: 3,
    };
    paymentRequired.sort(
      (a, b) =>
        (urgencyRank[a.urgency] ?? 9) - (urgencyRank[b.urgency] ?? 9) ||
        a.daysRemaining - b.daysRemaining,
    );

    // Referral points per parent
    const pointsByUser = new Map<string, number>();
    for (const entry of pointsLedger as any[]) {
      const prev = pointsByUser.get(entry.userId) ?? 0;
      const delta = entry.entryType === 'CREDIT' ? entry.points : -entry.points;
      pointsByUser.set(entry.userId, prev + delta);
    }

    // Customer 360° directory aggregated per parent
    const customers = (guardianMembers as any[]).map((m) => {
      const uid = m.user.id;
      const linkedChildren = (children as any[]).filter((c) =>
        (c.guardianLinks ?? []).some((g: any) => g.guardianUserId === uid),
      );
      const childPlans = linkedChildren.map((c) => {
        const sub = subByChildId.get(c.id);
        return {
          childId: c.id,
          childName: this.decryptChildName(c),
          childCode: c.displayCode ?? 'KID',
          pickupZone: c.gradeOrGroup ?? 'Unassigned',
          subscriptionId: sub?.id ?? null,
          status: sub?.status ?? 'UNSUBSCRIBED',
          source: sub?.source ?? null,
          daysRemaining: sub?.daysRemaining ?? 0,
          expiresAt: sub?.expiresAt ?? null,
        };
      });

      const parentPayments = (payments as any[]).filter(
        (p) => p.parentUserId === uid,
      );
      const paidTxns = parentPayments.filter((p) => p.status === 'PAID');
      const totalPaidInr = paidTxns.reduce(
        (sum, p) => sum + (p.amountInr ?? 0),
        0,
      );
      const lastPaidAt = paidTxns[0]?.paidAt
        ? paidTxns[0].paidAt.toISOString()
        : null;

      const activeChildrenCount = childPlans.filter(
        (cp) => cp.status === 'ACTIVE' || cp.status === 'EXPIRING_SOON',
      ).length;
      const dueChildrenCount = childPlans.filter(
        (cp) => cp.status !== 'ACTIVE',
      ).length;

      let billingHealth:
        | 'GOOD_STANDING'
        | 'EXPIRING_SOON'
        | 'ACTION_REQUIRED'
        | 'NO_PLAN' = 'NO_PLAN';
      if (childPlans.length === 0) {
        billingHealth = 'NO_PLAN';
      } else if (
        childPlans.some(
          (cp) =>
            cp.status === 'EXPIRED' ||
            cp.status === 'UNSUBSCRIBED' ||
            cp.status === 'SUSPENDED' ||
            cp.status === 'CANCELLED',
        )
      ) {
        billingHealth = 'ACTION_REQUIRED';
      } else if (childPlans.some((cp) => cp.status === 'EXPIRING_SOON')) {
        billingHealth = 'EXPIRING_SOON';
      } else {
        billingHealth = 'GOOD_STANDING';
      }

      return {
        parentUserId: uid,
        membershipId: m.id,
        displayName: m.user.displayName ?? 'Parent',
        membershipStatus: m.status,
        joinedAt: m.createdAt.toISOString(),
        totalChildren: childPlans.length,
        activeSubscriptions: activeChildrenCount,
        paymentRequiredChildren: dueChildrenCount,
        totalPaidInr,
        paidTransactionsCount: paidTxns.length,
        referralPoints: Math.max(0, pointsByUser.get(uid) ?? 0),
        lastPaidAt,
        billingHealth,
        children: childPlans,
      };
    });

    const paidPayments = payments.filter((p: any) => p.status === 'PAID');
    const failedPayments = payments.filter((p: any) => p.status === 'FAILED');
    const refundedPayments = payments.filter(
      (p: any) => p.status === 'REFUNDED',
    );
    const totalRevenueInr = paidPayments.reduce(
      (sum: number, p: any) => sum + (p.amountInr ?? 0),
      0,
    );
    const activeCount = mappedSubs.filter((s: any) => s.status === 'ACTIVE').length;
    const expiringSoonCount = mappedSubs.filter(
      (s: any) => s.status === 'EXPIRING_SOON',
    ).length;

    return {
      summary: {
        totalSubscriptions: mappedSubs.length,
        activeCount,
        expiringSoonCount,
        expiredCount: mappedSubs.filter((s: any) => s.status === 'EXPIRED').length,
        unsubscribedCount: paymentRequired.filter(
          (r) => r.urgency === 'UNSUBSCRIBED',
        ).length,
        paymentRequiredCount: paymentRequired.length,
        referralFreeCount: mappedSubs.filter(
          (s: any) => s.source === 'REFERRAL_FREE',
        ).length,
        mrrInr: (activeCount + expiringSoonCount) * MONTHLY_SUBSCRIPTION_INR,
        totalRevenueInr,
        paidTransactionsCount: paidPayments.length,
        failedTransactionsCount: failedPayments.length,
        refundedTransactionsCount: refundedPayments.length,
        totalCustomersCount: customers.length,
        payingCustomersCount: customers.filter((c) => c.totalPaidInr > 0)
          .length,
      },
      paymentRequired,
      customers,
      subscriptions: mappedSubs,
      recentPayments: payments.map((p: any) => ({
        id: p.id,
        childId: p.childId,
        childName: this.decryptChildName(p.child),
        parentUserId: p.parentUserId,
        parentName: p.parent?.displayName ?? 'Parent',
        provider: p.provider,
        amountInr: p.amountInr,
        status: p.status,
        receipt: p.receipt,
        razorpayOrderId: p.razorpayOrderId ?? null,
        razorpayPaymentId: p.razorpayPaymentId ?? null,
        referralPointsUsed: p.referralPointsUsed ?? 0,
        failureReason: p.failureReason ?? null,
        paidAt: p.paidAt ? p.paidAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Admin action: record offline/UPI/cash/complimentary payment and activate or extend subscription.
   */
  async adminActivateManualSubscription(
    principal: AuthenticatedPrincipal,
    dto: AdminManualSubscriptionDto,
    ipAddress?: string,
  ) {
    const child = await this.prisma.child.findFirst({
      where: {
        id: dto.childId,
        organizationId: principal.organizationId,
      },
      include: {
        guardianLinks: {
          where: { status: 'VERIFIED' },
        },
      },
    });
    if (!child) {
      throw new NotFoundException('Child not found in your organization.');
    }

    let parentUserId: string | undefined =
      dto.parentUserId ?? child.guardianLinks?.[0]?.guardianUserId;
    if (!parentUserId) {
      const link = await this.prisma.guardianChild.findFirst({
        where: {
          organizationId: principal.organizationId,
          childId: child.id,
          status: 'VERIFIED',
        },
      });
      parentUserId = link?.guardianUserId;
    }
    if (!parentUserId) {
      throw new BadRequestException(
        'No verified parent is linked to this child. Link a parent first.',
      );
    }

    const months = dto.months ?? 1;
    const source = dto.source ?? 'UPI_MANUAL';
    const amountInr =
      source === 'COMPLIMENTARY' ? 0 : MONTHLY_SUBSCRIPTION_INR * months;
    const now = new Date();
    const receipt =
      dto.referenceNumber?.trim() ||
      `ADM-${Date.now().toString(36).toUpperCase()}`;

    const tx = await this.prisma.paymentTransaction.create({
      data: {
        organizationId: principal.organizationId,
        parentUserId,
        childId: child.id,
        provider: source,
        amountInr,
        amountPaise: amountInr * 100,
        currency: 'INR',
        status: 'PAID',
        receipt,
        paidAt: now,
      },
    });

    const sub = await this.activateOrExtendSubscription({
      organizationId: principal.organizationId,
      parentUserId,
      childId: child.id,
      months,
      amountInr,
      source,
      paymentId: tx.id,
    });

    await this.prisma.paymentTransaction.update({
      where: { id: tx.id },
      data: { subscriptionId: sub.id },
    });

    await this.emitNotification({
      organizationId: principal.organizationId,
      userId: parentUserId,
      eventType: 'SUBSCRIPTION_ACTIVATED',
      title: 'Kid T Safety Plan Activated',
      body: `Plan for ${child.displayCode} is active for ${months} month(s) via ${source.replace(/_/g, ' ')}.`,
      priority: 'NORMAL',
      deepLink: 'subscriptions',
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'admin.subscription.manual_activate',
      resourceType: 'ParentSubscription',
      resourceId: sub.id,
      outcome: 'SUCCESS',
      ipAddress,
      metadata: {
        childId: child.id,
        parentUserId,
        months,
        source,
        amountInr,
        receipt,
        note: dto.note ?? null,
      },
    });

    return {
      subscriptionId: sub.id,
      transactionId: tx.id,
      receipt,
      amountInr,
      expiresAt: sub.expiresAt.toISOString(),
      status: sub.status,
    };
  }

  /**
   * Admin action: send privacy-safe payment reminder notification to one parent or all due parents.
   */
  async adminSendPaymentReminder(
    principal: AuthenticatedPrincipal,
    dto: AdminSendPaymentReminderDto,
    ipAddress?: string,
  ) {
    const targets: Array<{ parentUserId: string; childCode?: string }> = [];

    if (dto.sendToAllDue) {
      const monitor = await this.getAdminExpiryMonitor(principal);
      const seen = new Set<string>();
      for (const item of monitor.paymentRequired) {
        if (item.parentUserId && !seen.has(item.parentUserId)) {
          seen.add(item.parentUserId);
          targets.push({
            parentUserId: item.parentUserId,
            childCode: item.childCode,
          });
        }
      }
    } else if (dto.parentUserId) {
      targets.push({
        parentUserId: dto.parentUserId,
        childCode: dto.childCode,
      });
    } else {
      throw new BadRequestException(
        'Provide parentUserId or set sendToAllDue to true.',
      );
    }

    for (const target of targets) {
      await this.emitNotification({
        organizationId: principal.organizationId,
        userId: target.parentUserId,
        eventType: 'PAYMENT_REMINDER',
        title: 'Kid T Safety Plan Renewal Due',
        body: target.childCode
          ? `Safety plan (₹${MONTHLY_SUBSCRIPTION_INR}/mo) for ${target.childCode} needs renewal to continue live GPS & pickup alerts.`
          : `Your Kid T child safety plan (₹${MONTHLY_SUBSCRIPTION_INR}/mo) requires renewal to keep live tracking active.`,
        priority: 'HIGH',
        deepLink: 'subscriptions',
      });
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'admin.payment.reminder_sent',
      resourceType: 'Notification',
      outcome: 'SUCCESS',
      ipAddress,
      metadata: {
        sentCount: targets.length,
        bulk: Boolean(dto.sendToAllDue),
      },
    });

    return { sentCount: targets.length };
  }

  /**
   * Admin action: update subscription status (ACTIVE / SUSPENDED / CANCELLED).
   */
  async adminUpdateSubscriptionStatus(
    principal: AuthenticatedPrincipal,
    subscriptionId: string,
    dto: AdminUpdateSubscriptionStatusDto,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.parentSubscription.findFirst({
      where: {
        id: subscriptionId,
        organizationId: principal.organizationId,
      },
    });
    if (!existing) {
      throw new NotFoundException('Subscription not found.');
    }

    const updated = await this.prisma.parentSubscription.update({
      where: { id: existing.id },
      data: { status: dto.status },
    });

    await this.emitNotification({
      organizationId: principal.organizationId,
      userId: existing.parentUserId,
      eventType: 'SUBSCRIPTION_STATUS_UPDATED',
      title: `Kid T Plan ${dto.status === 'ACTIVE' ? 'Reactivated' : 'Status Updated'}`,
      body: `Your child’s safety plan status is now ${dto.status}.${dto.reason ? ` Reason: ${dto.reason.trim()}` : ''}`,
      priority: dto.status === 'ACTIVE' ? 'NORMAL' : 'HIGH',
      deepLink: 'subscriptions',
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'admin.subscription.status_updated',
      resourceType: 'ParentSubscription',
      resourceId: updated.id,
      outcome: 'SUCCESS',
      ipAddress,
      metadata: {
        previousStatus: existing.status,
        nextStatus: dto.status,
        reason: dto.reason ?? null,
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      expiresAt: updated.expiresAt.toISOString(),
    };
  }

  /**
   * Admin action: mark a PAID transaction as REFUNDED with audit trail and optional plan cancellation.
   */
  async adminRefundPayment(
    principal: AuthenticatedPrincipal,
    paymentId: string,
    dto: AdminRefundPaymentDto,
    ipAddress?: string,
  ) {
    const tx = await this.prisma.paymentTransaction.findFirst({
      where: {
        id: paymentId,
        organizationId: principal.organizationId,
      },
    });
    if (!tx) {
      throw new NotFoundException('Payment transaction not found.');
    }
    if (tx.status !== 'PAID') {
      throw new BadRequestException(
        `Only PAID transactions can be refunded (current status: ${tx.status}).`,
      );
    }

    const updated = await this.prisma.paymentTransaction.update({
      where: { id: tx.id },
      data: {
        status: 'REFUNDED',
        failureReason: `REFUNDED: ${dto.reason.trim()}`,
      },
    });

    if (dto.revokeSubscription && tx.subscriptionId) {
      await this.prisma.parentSubscription.update({
        where: { id: tx.subscriptionId },
        data: { status: 'CANCELLED' },
      });
    }

    await this.emitNotification({
      organizationId: principal.organizationId,
      userId: tx.parentUserId,
      eventType: 'PAYMENT_REFUNDED',
      title: 'Kid T Payment Refund Processed',
      body: `Your payment of ₹${tx.amountInr} (ref ${tx.receipt}) has been marked refunded.`,
      priority: 'NORMAL',
      deepLink: 'subscriptions',
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: 'admin.payment.refunded',
      resourceType: 'PaymentTransaction',
      resourceId: tx.id,
      outcome: 'SUCCESS',
      ipAddress,
      metadata: {
        amountInr: tx.amountInr,
        receipt: tx.receipt,
        reason: dto.reason.trim(),
        revokeSubscription: Boolean(dto.revokeSubscription),
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      failureReason: updated.failureReason,
    };
  }
}
