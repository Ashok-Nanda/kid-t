import fs from 'node:fs';
import { Injectable, Logger, Optional } from '@nestjs/common';
import {
  cert,
  getApps,
  initializeApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import {
  getMessaging,
  type Messaging,
  type SendResponse,
} from 'firebase-admin/messaging';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface FcmDispatchResult {
  configured: boolean;
  attempted: number;
  successCount: number;
  failureCount: number;
}

@Injectable()
export class FcmPushService {
  private readonly logger = new Logger(FcmPushService.name);
  private messaging: Messaging | null = null;
  private initialized = false;

  constructor(@Optional() private readonly prisma?: PrismaService) {}

  private ensureInitialized(): Messaging | null {
    if (this.initialized) return this.messaging;
    this.initialized = true;

    try {
      const existingApps = getApps();
      if (existingApps.length > 0) {
        this.messaging = getMessaging(existingApps[0]);
        return this.messaging;
      }

      const serviceAccountJson = (
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? ''
      ).trim();
      const serviceAccountPath = (
        process.env.FIREBASE_SERVICE_ACCOUNT_PATH ??
        process.env.GOOGLE_APPLICATION_CREDENTIALS ??
        ''
      ).trim();
      const projectId = (process.env.FIREBASE_PROJECT_ID ?? '').trim();
      const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL ?? '').trim();
      const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY ?? '').trim();

      if (serviceAccountJson) {
        const parsed = JSON.parse(serviceAccountJson) as ServiceAccount;
        const app = initializeApp({
          credential: cert(parsed),
        });
        this.messaging = getMessaging(app);
        this.logger.log(
          'Firebase Admin FCM initialized from FIREBASE_SERVICE_ACCOUNT_JSON.',
        );
        return this.messaging;
      }

      if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
        const rawJson = fs.readFileSync(serviceAccountPath, 'utf8');
        const parsed = JSON.parse(rawJson) as ServiceAccount;
        const app = initializeApp({
          credential: cert(parsed),
        });
        this.messaging = getMessaging(app);
        this.logger.log(
          'Firebase Admin FCM initialized from service account JSON file.',
        );
        return this.messaging;
      }

      if (projectId && clientEmail && rawPrivateKey) {
        const app = initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
          }),
        });
        this.messaging = getMessaging(app);
        this.logger.log(
          `Firebase Admin FCM initialized for project ${projectId}.`,
        );
        return this.messaging;
      }

      this.logger.warn(
        'Firebase Admin FCM credentials not configured (set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY). Push notifications will be stored in DB only.',
      );
      return null;
    } catch (err) {
      this.logger.error(
        `Failed to initialize Firebase Admin FCM: ${err instanceof Error ? err.message : String(err)}`,
      );
      return null;
    }
  }

  async sendToTokens(input: {
    tokens: string[];
    title: string;
    body: string;
    data?: Record<string, string>;
    priority?: 'NORMAL' | 'HIGH';
  }): Promise<FcmDispatchResult> {
    const uniqueTokens = Array.from(
      new Set(input.tokens.map((t) => t.trim()).filter(Boolean)),
    );
    if (uniqueTokens.length === 0) {
      return {
        configured: this.ensureInitialized() !== null,
        attempted: 0,
        successCount: 0,
        failureCount: 0,
      };
    }

    const messaging = this.ensureInitialized();
    if (!messaging) {
      return {
        configured: false,
        attempted: uniqueTokens.length,
        successCount: 0,
        failureCount: 0,
      };
    }

    let successCount = 0;
    let failureCount = 0;
    const deadTokens: string[] = [];

    // FCM multicast limit is 500 tokens per batch
    for (let i = 0; i < uniqueTokens.length; i += 500) {
      const batch = uniqueTokens.slice(i, i + 500);
      try {
        const res = await messaging.sendEachForMulticast({
          tokens: batch,
          notification: {
            title: input.title,
            body: input.body,
          },
          data: input.data,
          android: {
            priority: input.priority === 'HIGH' ? 'high' : 'normal',
            notification: {
              channelId:
                input.priority === 'HIGH' ? 'kidt_urgent' : 'kidt_default',
            },
          },
          apns: {
            headers: {
              'apns-priority': input.priority === 'HIGH' ? '10' : '5',
            },
          },
        });
        successCount += res.successCount;
        failureCount += res.failureCount;
        res.responses.forEach((r: SendResponse, idx: number) => {
          const code = r.error?.code;
          if (
            code === 'messaging/registration-token-not-registered' ||
            code === 'messaging/invalid-registration-token'
          ) {
            deadTokens.push(batch[idx]);
          }
        });
      } catch (err) {
        failureCount += batch.length;
        this.logger.warn(
          `FCM batch dispatch failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    if (deadTokens.length > 0 && this.prisma?.deviceToken?.updateMany) {
      await this.prisma.deviceToken
        .updateMany({
          where: { token: { in: deadTokens } },
          data: { isActive: false },
        })
        .catch(() => {});
    }

    return {
      configured: true,
      attempted: uniqueTokens.length,
      successCount,
      failureCount,
    };
  }

  async sendToUsers(input: {
    organizationId: string;
    userIds: string[];
    title: string;
    body: string;
    data?: Record<string, string>;
    priority?: 'NORMAL' | 'HIGH';
  }): Promise<FcmDispatchResult> {
    if (
      input.userIds.length === 0 ||
      !this.prisma?.deviceToken?.findMany
    ) {
      return {
        configured: this.ensureInitialized() !== null,
        attempted: 0,
        successCount: 0,
        failureCount: 0,
      };
    }

    const rows = await this.prisma.deviceToken.findMany({
      where: {
        organizationId: input.organizationId,
        userId: { in: input.userIds },
        isActive: true,
      },
      select: { token: true },
    });

    return this.sendToTokens({
      tokens: rows.map((r: { token: string }) => r.token),
      title: input.title,
      body: input.body,
      data: input.data,
      priority: input.priority,
    });
  }
}
