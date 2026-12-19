import { Injectable } from '@nestjs/common';
import { AuthenticatedPrincipal } from '@kid-t/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RegisterDeviceTokenDto } from './dto/notification.dto';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async registerDevice(
    principal: AuthenticatedPrincipal,
    dto: RegisterDeviceTokenDto,
  ) {
    return this.prisma.deviceToken.upsert({
      where: { token: dto.token.trim() },
      update: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        platform: dto.platform,
        isActive: true,
      },
      create: {
        organizationId: principal.organizationId,
        userId: principal.userId,
        platform: dto.platform,
        token: dto.token.trim(),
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
   * Emits a lock-screen-safe milestone notification (strictly omits child full
   * names and precise GPS coordinates per docs/engineering/security-and-privacy.md).
   */
  async createSafeMilestoneNotification(input: {
    organizationId: string;
    userId: string;
    journeyId: string;
    eventType: 'JOURNEY_STARTED' | 'PICKUP' | 'DROP' | 'JOURNEY_COMPLETED';
  }) {
    const copy: Record<
      typeof input.eventType,
      { title: string; body: string }
    > = {
      JOURNEY_STARTED: {
        title: 'Transport journey started',
        body: 'An authorized transport journey is now active. Open Kid T to view status.',
      },
      PICKUP: {
        title: 'Pickup update recorded',
        body: 'A pickup milestone has been recorded. Open Kid T for details.',
      },
      DROP: {
        title: 'Drop-off update recorded',
        body: 'A drop-off milestone has been recorded. Open Kid T for details.',
      },
      JOURNEY_COMPLETED: {
        title: 'Transport journey completed',
        body: 'The transport journey has ended and live location sharing has stopped.',
      },
    };

    const template = copy[input.eventType];
    return this.prisma.notification.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        journeyId: input.journeyId,
        eventType: input.eventType,
        title: template.title,
        body: template.body,
      },
    });
  }
}
