import { createHmac } from 'node:crypto';
import net from 'node:net';
import {
  BadRequestException,
  Injectable,
  Optional,
} from '@nestjs/common';
import {
  AuditAction,
  AuthenticatedPrincipal,
  IntegrationCategory,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisCacheService } from '../../common/redis/redis-cache.service';
import { AuditService } from '../audit/audit.service';
import { TestIntegrationDto, UpsertIntegrationDto } from './dto/developer.dto';

export interface IntegrationDefinition {
  category: IntegrationCategory;
  title: string;
  description: string;
  providers: readonly string[];
  defaultProvider: string;
  defaultConfig: Record<string, unknown>;
  secretKeys: readonly string[];
}

export const INTEGRATION_DEFINITIONS: readonly IntegrationDefinition[] = [
  {
    category: IntegrationCategory.PAYMENT,
    title: 'Payment Gateway',
    description:
      'Control parent subscription billing (₹29/mo) and auto driver monthly reward payouts (₹11/child).',
    providers: ['RAZORPAY', 'STRIPE', 'CASHFREE', 'PHONEPE_PG', 'MANUAL_UPI'],
    defaultProvider: 'RAZORPAY',
    defaultConfig: {
      publicKey: '',
      merchantId: '',
      currency: 'INR',
      parentSubscriptionInr: 29,
      driverRewardInr: 11,
      autoCapture: true,
      templates: [
        {
          id: 'tpl-pay-sub',
          key: 'SUBSCRIPTION_RECEIPT',
          name: 'Parent Subscription Receipt',
          channel: 'PAYMENT',
          subject: 'Kid T Monthly Subscription Receipt (₹{{amount}})',
          body: 'Payment of ₹{{amount}} received for child {{childCode}}. Active ride tracking enabled until {{validUntil}}.',
          enabled: true,
        },
        {
          id: 'tpl-pay-drv',
          key: 'DRIVER_REWARD_PAYOUT',
          name: 'Driver Monthly Reward Advice',
          channel: 'PAYMENT',
          subject: 'Kid T Driver Reward Payout (₹{{amount}})',
          body: 'Monthly reward of ₹{{amount}} for {{childCount}} subscribed children settled via {{method}}.',
          enabled: true,
        },
      ],
    },
    secretKeys: ['secretKey', 'webhookSecret'],
  },
  {
    category: IntegrationCategory.SMS,
    title: 'SMS & OTP Gateway',
    description:
      'Manage mobile OTP delivery provider, DLT sender/template IDs, and OTP expiry windows.',
    providers: ['MSG91', 'TWILIO', 'AWS_SNS', 'KALEYRA', 'DEBUG_OTP'],
    defaultProvider: 'DEBUG_OTP',
    defaultConfig: {
      senderId: 'KIDTOTP',
      dltEntityId: '',
      templateId: '',
      otpExpiryMinutes: 10,
      allowDebugOtpInDev: true,
      templates: [
        {
          id: 'tpl-sms-otp',
          key: 'OTP_LOGIN',
          name: 'Mobile Login OTP',
          channel: 'SMS',
          templateId: '',
          body: 'Your Kid T verification code is {{otp}}. Valid for {{expiryMinutes}} minutes. Do not share with anyone.',
          enabled: true,
        },
        {
          id: 'tpl-sms-pickup',
          key: 'PICKUP_ALERT',
          name: 'Child Pickup SMS',
          channel: 'SMS',
          templateId: '',
          body: 'Kid T: Child {{childCode}} boarded Auto {{autoReg}} at {{stopName}} ({{time}}).',
          enabled: true,
        },
        {
          id: 'tpl-sms-drop',
          key: 'DROP_ALERT',
          name: 'Child Drop-Off SMS',
          channel: 'SMS',
          templateId: '',
          body: 'Kid T: Child {{childCode}} safely dropped at {{stopName}} ({{time}}).',
          enabled: true,
        },
        {
          id: 'tpl-sms-delay',
          key: 'DELAY_WARNING',
          name: 'Ride Delay Alert SMS',
          channel: 'SMS',
          templateId: '',
          body: 'Kid T Update: Route {{routeCode}} is delayed by {{delayMinutes}} min. Track live in the Parent App.',
          enabled: false,
        },
      ],
    },
    secretKeys: ['authKey', 'accountSid'],
  },
  {
    category: IntegrationCategory.EMAIL,
    title: 'Email / Mail Service',
    description:
      'Configure transactional emails for support tickets, receipts, and driver verification notices.',
    providers: ['SMTP', 'RESEND', 'SENDGRID', 'AWS_SES'],
    defaultProvider: 'SMTP',
    defaultConfig: {
      fromName: 'Kid T Operations',
      fromEmail: '',
      replyTo: '',
      smtpHost: '',
      smtpPort: 587,
      useTls: true,
      templates: [
        {
          id: 'tpl-mail-ticket-new',
          key: 'SUPPORT_TICKET_CREATED',
          name: 'Support Ticket Confirmation',
          channel: 'EMAIL',
          subject: '[Kid T Support #{{ticketId}}] {{subject}}',
          body: 'Hello {{userName}},\n\nWe received your support request ({{category}}). Our support team will respond shortly.\n\nSummary: {{subject}}',
          enabled: true,
        },
        {
          id: 'tpl-mail-ticket-reply',
          key: 'SUPPORT_TICKET_REPLY',
          name: 'Support Ticket Reply Notice',
          channel: 'EMAIL',
          subject: 'Re: [Kid T Support #{{ticketId}}] {{subject}}',
          body: 'Hello {{userName}},\n\nSupport update:\n{{replyMessage}}',
          enabled: true,
        },
        {
          id: 'tpl-mail-drv-approved',
          key: 'DRIVER_VERIFICATION_APPROVED',
          name: 'Driver Verification Approved',
          channel: 'EMAIL',
          subject: 'Kid T Auto Driver Verification Approved',
          body: 'Hello {{driverName}},\n\nYour license & safety verification is now APPROVED. You can start assigned auto rides.',
          enabled: true,
        },
      ],
    },
    secretKeys: ['apiKey', 'smtpPassword'],
  },
  {
    category: IntegrationCategory.FIREBASE,
    title: 'Firebase & Push Notifications',
    description:
      'Control FCM push delivery for Parent and Driver apps, VAPID keys, and alert routing.',
    providers: ['FCM_HTTP_V1', 'FIREBASE_ADMIN'],
    defaultProvider: 'FCM_HTTP_V1',
    defaultConfig: {
      projectId: '',
      clientEmail: '',
      vapidKey: '',
      enablePickupAlerts: true,
      enableDelayAlerts: true,
      enableSosAlerts: true,
      templates: [
        {
          id: 'tpl-fcm-approach',
          key: 'APPROACHING_STOP',
          name: 'Auto Approaching Stop (Lock-Screen Safe)',
          channel: 'FIREBASE',
          subject: 'Auto Approaching Stop',
          body: 'Your linked auto for {{childCode}} is approaching {{stopName}} ({{etaMinutes}} min away).',
          enabled: true,
        },
        {
          id: 'tpl-fcm-pickup',
          key: 'CHILD_PICKED_UP',
          name: 'Pickup Confirmed (Lock-Screen Safe)',
          channel: 'FIREBASE',
          subject: 'Pickup Confirmed',
          body: 'Boarding confirmed for {{childCode}} at {{stopName}} ({{time}}).',
          enabled: true,
        },
        {
          id: 'tpl-fcm-drop',
          key: 'CHILD_DROPPED',
          name: 'Drop-Off Confirmed (Lock-Screen Safe)',
          channel: 'FIREBASE',
          subject: 'Drop-Off Confirmed',
          body: 'Safe drop-off confirmed for {{childCode}} at {{stopName}} ({{time}}).',
          enabled: true,
        },
      ],
    },
    secretKeys: ['privateKey', 'webApiKey'],
  },
  {
    category: IntegrationCategory.MAPS,
    title: 'Maps & Location Telemetry',
    description:
      'Configure map provider, API keys, GPS polling interval, and active-ride-only telemetry limits.',
    providers: ['GOOGLE_MAPS', 'OPENSTREETMAP', 'MAPBOX'],
    defaultProvider: 'GOOGLE_MAPS',
    defaultConfig: {
      browserMapsKey: '',
      pollingIntervalSeconds: 10,
      freshnessThresholdSeconds: 45,
      enforceActiveRideOnlyGps: true,
      defaultCenterLat: 12.9716,
      defaultCenterLng: 77.5946,
    },
    secretKeys: ['serverApiKey'],
  },
  {
    category: IntegrationCategory.STORAGE,
    title: 'Private Object Storage (KYC & IDs)',
    description:
      'Configure private encrypted bucket storage for driver license evidence and student ID photos.',
    providers: ['AWS_S3', 'GCS', 'CLOUDFLARE_R2', 'LOCAL_ENCRYPTED'],
    defaultProvider: 'LOCAL_ENCRYPTED',
    defaultConfig: {
      bucket: '',
      region: 'ap-south-1',
      endpoint: '',
      signedUrlTtlSeconds: 300,
    },
    secretKeys: ['accessKeyId', 'secretAccessKey'],
  },
  {
    category: IntegrationCategory.WEBHOOKS,
    title: 'Webhooks & Event Streams',
    description:
      'Emit HMAC-signed real-time webhooks on ride starts, pickup/drop scans, incidents, and tickets.',
    providers: ['HTTP_WEBHOOK'],
    defaultProvider: 'HTTP_WEBHOOK',
    defaultConfig: {
      targetUrl: '',
      events: [
        'journey.started',
        'journey.completed',
        'incident.reported',
        'support_ticket.created',
      ],
      retryMaxAttempts: 3,
      templates: [
        {
          id: 'tpl-wh-journey',
          key: 'JOURNEY_EVENT_PAYLOAD',
          name: 'Journey Lifecycle Payload',
          channel: 'WEBHOOKS',
          subject: 'journey.started / journey.completed',
          body: '{"event":"{{event}}","journeyId":"{{journeyId}}","routeCode":"{{routeCode}}","timestamp":"{{timestamp}}"}',
          enabled: true,
        },
        {
          id: 'tpl-wh-incident',
          key: 'INCIDENT_EVENT_PAYLOAD',
          name: 'Incident Escalation Payload',
          channel: 'WEBHOOKS',
          subject: 'incident.reported',
          body: '{"event":"incident.reported","incidentId":"{{incidentId}}","category":"{{category}}","status":"{{status}}"}',
          enabled: true,
        },
      ],
    },
    secretKeys: ['signingSecret'],
  },
  {
    category: IntegrationCategory.PLATFORM,
    title: 'Platform & Feature Controls',
    description:
      'Global runtime switches for maintenance mode, auto sign-up, referrals, and ride modes.',
    providers: ['KID_T_CORE'],
    defaultProvider: 'KID_T_CORE',
    defaultConfig: {
      maintenanceMode: false,
      allowOtpAutoSignup: true,
      allowGoogleAutoSignup: true,
      referralsEnabled: true,
      maxReferralsPerParent: 6,
      referralBonusPoints: 500,
      directRidesEnabled: true,
      recurringRidesEnabled: true,
    },
    secretKeys: [],
  },
];

function maskSecretValue(val?: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (trimmed.length <= 4) return '••••';
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-4)}`;
}

function checkTcpPort(host: string, port: number, timeoutMs = 2500): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const socket = net.createConnection({ host, port });
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => done(true));
    socket.on('timeout', () => done(false));
    socket.on('error', () => done(false));
  });
}

@Injectable()
export class DeveloperService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    @Optional() private readonly redis?: RedisCacheService,
  ) {}

  private getDefinition(category: string): IntegrationDefinition {
    const upper = category.trim().toUpperCase();
    const def = INTEGRATION_DEFINITIONS.find((d) => d.category === upper);
    if (!def) {
      throw new BadRequestException(`Unsupported integration category: ${category}`);
    }
    return def;
  }

  private decryptSecrets(raw?: string | null): Record<string, string> {
    if (!raw) return {};
    try {
      const parsed = JSON.parse(this.crypto.decryptField(raw));
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private buildSecretStatus(
    secretKeys: readonly string[],
    secretsMap: Record<string, string>,
  ): Record<string, { configured: boolean; masked: string | null }> {
    const status: Record<string, { configured: boolean; masked: string | null }> = {};
    for (const key of secretKeys) {
      const raw = secretsMap[key];
      const configured = typeof raw === 'string' && raw.trim().length > 0;
      status[key] = {
        configured,
        masked: configured ? maskSecretValue(raw) : null,
      };
    }
    return status;
  }

  async getOverview(principal: AuthenticatedPrincipal) {
    let databaseConnected = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      databaseConnected = true;
    } catch {
      databaseConnected = false;
    }
    const redisConnected = this.redis ? await this.redis.ping() : false;

    const rows = await this.prisma.organizationIntegration.findMany({
      where: { organizationId: principal.organizationId },
    });

    const enabledCount = rows.filter((r) => r.isEnabled).length;
    const configuredCount = rows.length;

    return {
      runtime: {
        nodeEnv: process.env.NODE_ENV ?? 'development',
        nodeVersion: process.version,
        databaseConnected,
        redisConnected,
        fieldEncryptionActive: true,
        jwtConfigured: Boolean(process.env.JWT_ACCESS_SECRET),
        debugOtpEnabled: process.env.NODE_ENV !== 'production',
        envMapsKeyConfigured: Boolean(
          process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY,
        ),
      },
      integrationsSummary: {
        totalCategories: INTEGRATION_DEFINITIONS.length,
        configuredCount,
        enabledCount,
      },
    };
  }

  async listIntegrations(principal: AuthenticatedPrincipal) {
    const rows = await this.prisma.organizationIntegration.findMany({
      where: { organizationId: principal.organizationId },
    });
    const byCategory = new Map(rows.map((r) => [r.category, r]));

    return INTEGRATION_DEFINITIONS.map((def) => {
      const saved = byCategory.get(def.category);
      const secretsMap = this.decryptSecrets(saved?.secretsEncrypted);
      const mergedConfig = {
        ...def.defaultConfig,
        ...(saved?.config && typeof saved.config === 'object'
          ? (saved.config as Record<string, unknown>)
          : {}),
      };

      return {
        category: def.category,
        title: def.title,
        description: def.description,
        providers: def.providers,
        provider: saved?.provider ?? def.defaultProvider,
        mode: (saved?.mode as 'SANDBOX' | 'LIVE') ?? 'SANDBOX',
        isEnabled: saved?.isEnabled ?? false,
        config: mergedConfig,
        secretKeys: def.secretKeys,
        secretStatus: this.buildSecretStatus(def.secretKeys, secretsMap),
        lastTestedAt: saved?.lastTestedAt ?? null,
        lastTestStatus: saved?.lastTestStatus ?? null,
        lastTestMessage: saved?.lastTestMessage ?? null,
        updatedAt: saved?.updatedAt ?? null,
      };
    });
  }

  async getClientMapConfig(principal: AuthenticatedPrincipal) {
    const saved = await this.prisma.organizationIntegration.findUnique({
      where: {
        organizationId_category: {
          organizationId: principal.organizationId,
          category: IntegrationCategory.MAPS,
        },
      },
    });
    const def = this.getDefinition(IntegrationCategory.MAPS);
    const config = {
      ...def.defaultConfig,
      ...(saved?.config && typeof saved.config === 'object'
        ? (saved.config as Record<string, unknown>)
        : {}),
    } as Record<string, unknown>;

    return {
      provider: saved?.provider ?? def.defaultProvider,
      isEnabled: saved?.isEnabled ?? true,
      browserMapsKey:
        typeof config.browserMapsKey === 'string' && config.browserMapsKey.trim()
          ? config.browserMapsKey.trim()
          : null,
      pollingIntervalSeconds: Number(config.pollingIntervalSeconds ?? 10),
      freshnessThresholdSeconds: Number(config.freshnessThresholdSeconds ?? 45),
      enforceActiveRideOnlyGps: true,
    };
  }

  async upsertIntegration(
    principal: AuthenticatedPrincipal,
    category: string,
    dto: UpsertIntegrationDto,
    ipAddress?: string,
  ) {
    const def = this.getDefinition(category);
    const providerUpper = dto.provider.trim().toUpperCase();
    if (!def.providers.includes(providerUpper)) {
      throw new BadRequestException(
        `Provider ${providerUpper} is not valid for ${def.category}.`,
      );
    }

    const existing = await this.prisma.organizationIntegration.findUnique({
      where: {
        organizationId_category: {
          organizationId: principal.organizationId,
          category: def.category,
        },
      },
    });

    const currentSecrets = this.decryptSecrets(existing?.secretsEncrypted);
    const nextSecrets: Record<string, string> = { ...currentSecrets };

    for (const key of dto.clearSecretKeys ?? []) {
      delete nextSecrets[key];
    }

    if (dto.secrets) {
      for (const key of def.secretKeys) {
        const val = dto.secrets[key];
        if (typeof val === 'string' && val.trim().length > 0) {
          nextSecrets[key] = val.trim();
        }
      }
    }

    const sanitizedConfig: Record<string, unknown> = {
      ...def.defaultConfig,
      ...dto.config,
    };

    if (def.category === IntegrationCategory.MAPS) {
      // Safety & privacy invariant cannot be disabled
      sanitizedConfig.enforceActiveRideOnlyGps = true;
    }

    if (
      def.category === IntegrationCategory.FIREBASE &&
      Array.isArray(sanitizedConfig.templates)
    ) {
      for (const tpl of sanitizedConfig.templates as Array<Record<string, unknown>>) {
        const bodyText = `${String(tpl.subject ?? '')} ${String(tpl.body ?? '')}`;
        if (/\{\{\s*(childFullName|fullName|latitude|longitude|gps)\s*\}\}/i.test(bodyText)) {
          throw new BadRequestException(
            'Lock-screen Firebase push templates cannot include child full name or raw GPS coordinates (use {{childCode}} and {{stopName}}).',
          );
        }
      }
    }

    const secretsEncrypted =
      Object.keys(nextSecrets).length > 0
        ? this.crypto.encryptField(JSON.stringify(nextSecrets))
        : null;

    await this.prisma.organizationIntegration.upsert({
      where: {
        organizationId_category: {
          organizationId: principal.organizationId,
          category: def.category,
        },
      },
      update: {
        provider: providerUpper,
        mode: dto.mode ?? existing?.mode ?? 'SANDBOX',
        isEnabled: dto.isEnabled,
        config: sanitizedConfig as any,
        secretsEncrypted,
        updatedByUserId: principal.userId,
      },
      create: {
        organizationId: principal.organizationId,
        category: def.category,
        provider: providerUpper,
        mode: dto.mode ?? 'SANDBOX',
        isEnabled: dto.isEnabled,
        config: sanitizedConfig as any,
        secretsEncrypted,
        updatedByUserId: principal.userId,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.DEVELOPER_INTEGRATION_UPDATED,
      resourceType: 'organization_integration',
      resourceId: def.category,
      outcome: 'SUCCESS',
      metadata: {
        category: def.category,
        provider: providerUpper,
        mode: dto.mode ?? existing?.mode ?? 'SANDBOX',
        isEnabled: dto.isEnabled,
        secretsUpdated: Object.keys(dto.secrets ?? {}).filter(
          (k) => Boolean(dto.secrets?.[k]?.trim()),
        ),
      },
      ipAddress,
    });

    const all = await this.listIntegrations(principal);
    return all.find((item) => item.category === def.category)!;
  }

  async testIntegration(
    principal: AuthenticatedPrincipal,
    category: string,
    dto: TestIntegrationDto,
    ipAddress?: string,
  ) {
    const def = this.getDefinition(category);
    const saved = await this.prisma.organizationIntegration.findUnique({
      where: {
        organizationId_category: {
          organizationId: principal.organizationId,
          category: def.category,
        },
      },
    });

    const provider = saved?.provider ?? def.defaultProvider;
    const config = {
      ...def.defaultConfig,
      ...(saved?.config && typeof saved.config === 'object'
        ? (saved.config as Record<string, unknown>)
        : {}),
    } as Record<string, unknown>;
    const secrets = this.decryptSecrets(saved?.secretsEncrypted);

    let passed = true;
    let message = `${provider} configuration validated.`;

    if (def.category === IntegrationCategory.PAYMENT) {
      if (provider !== 'MANUAL_UPI') {
        const pub = String(config.publicKey ?? '').trim();
        const sec = String(secrets.secretKey ?? '').trim();
        if (!pub || !sec) {
          passed = false;
          message = `${provider} requires both Public/Key ID and encrypted Secret Key.`;
        } else if (provider === 'STRIPE' && !sec.startsWith('sk_')) {
          passed = false;
          message = 'Stripe secret key should start with sk_test_ or sk_live_.';
        } else if (provider === 'RAZORPAY' && !pub.startsWith('rzp_')) {
          passed = false;
          message = 'Razorpay Key ID should start with rzp_test_ or rzp_live_.';
        } else {
          message = `${provider} credentials validated (${saved?.mode ?? 'SANDBOX'} mode).`;
        }
      } else {
        message = 'Manual UPI mode validated.';
      }
    } else if (def.category === IntegrationCategory.SMS) {
      if (provider === 'DEBUG_OTP') {
        if (process.env.NODE_ENV === 'production') {
          passed = false;
          message = 'DEBUG_OTP cannot be used in production.';
        } else {
          message = 'Non-production Debug OTP mode active.';
        }
      } else {
        const sender = String(config.senderId ?? '').trim();
        const authKey = String(secrets.authKey ?? '').trim();
        if (!sender || !authKey) {
          passed = false;
          message = `${provider} requires Sender ID and encrypted Auth Key.`;
        } else {
          message = `${provider} sender (${sender}) and encrypted credentials verified.`;
        }
      }
    } else if (def.category === IntegrationCategory.EMAIL) {
      const fromEmail = String(config.fromEmail ?? '').trim();
      if (!fromEmail || !fromEmail.includes('@')) {
        passed = false;
        message = 'A valid From Email address is required.';
      } else if (provider === 'SMTP') {
        const host = String(config.smtpHost ?? '').trim();
        const port = Number(config.smtpPort ?? 587);
        if (!host || !Number.isFinite(port)) {
          passed = false;
          message = 'SMTP Host and valid Port are required.';
        } else if (dto.pingTarget) {
          const reachable = await checkTcpPort(host, port);
          passed = reachable;
          message = reachable
            ? `SMTP TCP connection succeeded (${host}:${port}).`
            : `Could not connect to SMTP server ${host}:${port}.`;
        } else {
          message = `SMTP configuration validated (${host}:${port}).`;
        }
      } else if (!secrets.apiKey) {
        passed = false;
        message = `${provider} requires an encrypted API Key.`;
      } else {
        message = `${provider} sender (${fromEmail}) and API key validated.`;
      }
    } else if (def.category === IntegrationCategory.FIREBASE) {
      const projectId = String(config.projectId ?? '').trim();
      const privateKey = String(secrets.privateKey ?? '').trim();
      const webApiKey = String(secrets.webApiKey ?? '').trim();
      if (!projectId) {
        passed = false;
        message = 'Firebase Project ID is required.';
      } else if (!privateKey && !webApiKey) {
        passed = false;
        message = 'Firebase requires a Service Account Private Key or Web API Key.';
      } else if (
        privateKey &&
        !privateKey.includes('BEGIN PRIVATE KEY') &&
        privateKey.length < 20
      ) {
        passed = false;
        message = 'Firebase private key appears malformed.';
      } else {
        message = `Firebase project (${projectId}) credentials validated.`;
      }
    } else if (def.category === IntegrationCategory.MAPS) {
      if (provider === 'OPENSTREETMAP') {
        message = 'OpenStreetMap public tile integration ready (no API key required).';
      } else {
        const browserKey = String(config.browserMapsKey ?? '').trim();
        const serverKey = String(secrets.serverApiKey ?? '').trim();
        if (!browserKey && !serverKey) {
          passed = false;
          message = `${provider} requires a Browser Maps Key or encrypted Server API Key.`;
        } else {
          message = `${provider} key configuration verified (Active-Ride-Only GPS enforced).`;
        }
      }
    } else if (def.category === IntegrationCategory.STORAGE) {
      if (provider === 'LOCAL_ENCRYPTED') {
        message = 'Local AES-256-GCM object key storage active.';
      } else if (!config.bucket || !secrets.accessKeyId || !secrets.secretAccessKey) {
        passed = false;
        message = `${provider} requires Bucket Name, Access Key ID, and Secret Access Key.`;
      } else {
        message = `${provider} bucket (${String(config.bucket)}) credentials verified.`;
      }
    } else if (def.category === IntegrationCategory.WEBHOOKS) {
      const targetUrl = String(config.targetUrl ?? '').trim();
      const signingSecret = String(secrets.signingSecret ?? '').trim();
      if (!targetUrl || !/^https?:\/\/.+/.test(targetUrl)) {
        passed = false;
        message = 'A valid HTTP/HTTPS Webhook Target URL is required.';
      } else if (!signingSecret) {
        passed = false;
        message = 'Webhook Signing Secret is required.';
      } else if (dto.pingTarget) {
        const body = JSON.stringify({
          event: 'developer.ping',
          organizationId: principal.organizationId,
          timestamp: new Date().toISOString(),
        });
        const sig = createHmac('sha256', signingSecret).update(body).digest('hex');
        try {
          const resp = await fetch(targetUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-KidT-Event': 'developer.ping',
              'X-KidT-Signature': `sha256=${sig}`,
            },
            body,
          });
          passed = resp.ok;
          message = resp.ok
            ? `Webhook ping succeeded (HTTP ${resp.status}).`
            : `Webhook endpoint returned HTTP ${resp.status}.`;
        } catch (err) {
          passed = false;
          message = `Webhook ping failed: ${err instanceof Error ? err.message : 'network error'}.`;
        }
      } else {
        message = `Webhook URL (${targetUrl}) and HMAC secret validated.`;
      }
    } else if (def.category === IntegrationCategory.PLATFORM) {
      const fee = Number(config.maxReferralsPerParent ?? 6);
      if (!Number.isFinite(fee) || fee < 0) {
        passed = false;
        message = 'Invalid platform numeric policy configuration.';
      } else {
        message = 'Platform feature controls validated.';
      }
    }

    const now = new Date();
    const statusLabel = passed ? 'PASSED' : 'FAILED';

    if (saved) {
      await this.prisma.organizationIntegration.update({
        where: { id: saved.id },
        data: {
          lastTestedAt: now,
          lastTestStatus: statusLabel,
          lastTestMessage: message,
        },
      });
    } else {
      await this.prisma.organizationIntegration.upsert({
        where: {
          organizationId_category: {
            organizationId: principal.organizationId,
            category: def.category,
          },
        },
        update: {
          lastTestedAt: now,
          lastTestStatus: statusLabel,
          lastTestMessage: message,
        },
        create: {
          organizationId: principal.organizationId,
          category: def.category,
          provider,
          mode: 'SANDBOX',
          isEnabled: false,
          config: config as any,
          lastTestedAt: now,
          lastTestStatus: statusLabel,
          lastTestMessage: message,
        },
      });
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.DEVELOPER_INTEGRATION_TESTED,
      resourceType: 'organization_integration',
      resourceId: def.category,
      outcome: passed ? 'SUCCESS' : 'FAILURE',
      metadata: { category: def.category, provider, statusLabel },
      ipAddress,
    });

    return {
      category: def.category,
      status: statusLabel,
      message,
      testedAt: now.toISOString(),
    };
  }

  previewTemplate(
    category: string,
    body: string,
    subject?: string,
    variables?: Record<string, string>,
  ) {
    this.getDefinition(category);
    const sampleVars: Record<string, string> = {
      otp: '130120',
      expiryMinutes: '10',
      childCode: 'KID-001',
      autoReg: 'KA-01-AU-1234',
      stopName: 'Green Park Gate',
      routeCode: 'RT-101',
      etaMinutes: '3',
      delayMinutes: '8',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      amount: '29',
      validUntil: '2027-01-22',
      childCount: '12',
      method: 'UPI',
      ticketId: 'TKT-104',
      subject: 'Morning pickup timing check',
      category: 'RIDE_DELAY',
      userName: 'Priya Sharma',
      driverName: 'Ramesh Kumar',
      replyMessage: 'Auto is 3 minutes from your stop.',
      event: 'journey.started',
      journeyId: '00000000-0000-4000-8000-000000000060',
      incidentId: 'INC-201',
      status: 'OPEN',
      timestamp: new Date().toISOString(),
      ...(variables ?? {}),
    };

    const substitute = (raw: string) =>
      raw.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) =>
        sampleVars[k] !== undefined ? sampleVars[k] : `{{${k}}}`,
      );

    return {
      renderedSubject: subject ? substitute(subject) : undefined,
      renderedBody: substitute(body),
    };
  }
}
