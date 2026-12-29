import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import {
  AuditAction,
  AuthenticatedPrincipal,
  AuthTokenResponse,
  OrganizationRole,
  ROLE_PERMISSIONS,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisCacheService } from '../../common/redis/redis-cache.service';
import { AuditService } from '../audit/audit.service';
import { UpdateProfileDto } from './dto/profile-2fa.dto';
import {
  buildOtpAuthUri,
  generateBackupCodes,
  generateBase32Secret,
  verifyTotpCode,
} from './utils/totp.util';

interface AccessTokenPayload {
  sub: string;
  org: string;
  role: OrganizationRole;
  sid: string;
}

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuthService {
  private readonly jwtSecret: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlDays: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    @Optional() private readonly redis?: RedisCacheService,
  ) {
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_ACCESS_SECRET) {
      throw new Error('JWT_ACCESS_SECRET must be set in production.');
    }
    this.jwtSecret =
      process.env.JWT_ACCESS_SECRET ?? 'dev-only-insecure-secret-change-in-env';
    this.accessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900);
    const configuredRefreshDays = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 365);
    this.refreshTtlDays =
      process.env.NODE_ENV === 'production'
        ? configuredRefreshDays
        : Math.max(configuredRefreshDays, 365);
  }

  private getSessionExpiresAt(): Date {
    return new Date(Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000);
  }

  private isLoopbackIp(ip?: string | null): boolean {
    if (!ip) return false;
    const normalized = ip.trim().toLowerCase();
    return (
      normalized === '127.0.0.1' ||
      normalized === '::1' ||
      normalized === '::ffff:127.0.0.1' ||
      normalized === 'localhost'
    );
  }

  async login(
    email: string,
    password: string,
    organizationSlug?: string,
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse> {
    const emailBlindIndex = this.crypto.computeBlindIndex(email);
    const user = await this.prisma.user.findUnique({
      where: { emailBlindIndex },
      include: {
        memberships: {
          where: { status: 'ACTIVE' },
          include: { organization: true },
        },
      },
    });

    if (!user || !user.isActive) {
      await this.audit.record({
        action: AuditAction.AUTH_LOGIN_FAILURE,
        resourceType: 'session',
        outcome: 'FAILURE',
        metadata: { reason: 'user_not_found_or_inactive' },
        ipAddress: meta?.ipAddress,
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    const passwordValid = await this.crypto.verifyPassword(
      user.passwordHash,
      password,
    );
    if (!passwordValid) {
      await this.audit.record({
        actorUserId: user.id,
        action: AuditAction.AUTH_LOGIN_FAILURE,
        resourceType: 'session',
        outcome: 'FAILURE',
        metadata: { reason: 'invalid_password' },
        ipAddress: meta?.ipAddress,
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    const activeMemberships = user.memberships.filter(
      (m) => m.organization.status === 'ACTIVE',
    );
    const membership = organizationSlug
      ? activeMemberships.find((m) => m.organization.slug === organizationSlug)
      : activeMemberships[0];

    if (!membership) {
      await this.audit.record({
        actorUserId: user.id,
        action: AuditAction.AUTH_LOGIN_FAILURE,
        resourceType: 'session',
        outcome: 'DENIED',
        metadata: { reason: 'no_active_organization_membership' },
        ipAddress: meta?.ipAddress,
      });
      throw new UnauthorizedException('No active organization membership found.');
    }

    const role = membership.role as OrganizationRole;
    if ((user as any).twoFactorEnabled) {
      return this.issueTwoFactorChallenge(user, membership.organizationId, role) as any;
    }

    const refreshToken = this.crypto.generateOpaqueToken();
    const refreshTokenHash = this.crypto.hashToken(refreshToken);
    const expiresAt = this.getSessionExpiresAt();

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        organizationId: membership.organizationId,
        refreshTokenHash,
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt,
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = this.signAccessToken({
      sub: user.id,
      org: membership.organizationId,
      role,
      sid: session.id,
    });

    await this.audit.record({
      organizationId: membership.organizationId,
      actorUserId: user.id,
      actorRole: role,
      action: AuditAction.AUTH_LOGIN_SUCCESS,
      resourceType: 'session',
      resourceId: session.id,
      outcome: 'SUCCESS',
      ipAddress: meta?.ipAddress,
    });

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: this.accessTtlSeconds,
      user: {
        id: user.id,
        organizationId: membership.organizationId,
        role,
        displayName: user.displayName,
      },
    };
  }

  async refresh(
    refreshToken: string,
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse> {
    const refreshTokenHash = this.crypto.hashToken(refreshToken);
    const existing = await this.prisma.session.findUnique({
      where: { refreshTokenHash },
      include: { user: true },
    });

    if (!existing || existing.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    // Reuse detection: if an already-revoked refresh token is presented,
    // revoke all active sessions for that user in the organization.
    if (existing.revokedAt) {
      await this.prisma.session.updateMany({
        where: {
          userId: existing.userId,
          organizationId: existing.organizationId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      await this.audit.record({
        organizationId: existing.organizationId,
        actorUserId: existing.userId,
        action: AuditAction.AUTH_REFRESH_REUSE_DETECTED,
        resourceType: 'session',
        resourceId: existing.id,
        outcome: 'DENIED',
        ipAddress: meta?.ipAddress,
      });

      throw new UnauthorizedException('Refresh token reuse detected; sessions revoked.');
    }

    const membership = await this.prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: existing.organizationId,
          userId: existing.userId,
        },
      },
    });

    if (!existing.user.isActive || !membership || membership.status !== 'ACTIVE') {
      throw new UnauthorizedException('User or organization membership is no longer active.');
    }

    const nextRefreshToken = this.crypto.generateOpaqueToken();
    const nextRefreshTokenHash = this.crypto.hashToken(nextRefreshToken);
    const nextExpiresAt = this.getSessionExpiresAt();

    const newSession = await this.prisma.session.create({
      data: {
        userId: existing.userId,
        organizationId: existing.organizationId,
        refreshTokenHash: nextRefreshTokenHash,
        userAgent: meta?.userAgent ?? existing.userAgent,
        ipAddress: meta?.ipAddress ?? existing.ipAddress,
        expiresAt: nextExpiresAt,
      },
    });

    await this.prisma.session.update({
      where: { id: existing.id },
      data: {
        revokedAt: new Date(),
        replacedBySessionId: newSession.id,
      },
    });

    const role = membership.role as OrganizationRole;
    const accessToken = this.signAccessToken({
      sub: existing.userId,
      org: existing.organizationId,
      role,
      sid: newSession.id,
    });

    await this.audit.record({
      organizationId: existing.organizationId,
      actorUserId: existing.userId,
      actorRole: role,
      action: AuditAction.AUTH_REFRESH_SUCCESS,
      resourceType: 'session',
      resourceId: newSession.id,
      outcome: 'SUCCESS',
      ipAddress: meta?.ipAddress,
    });

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      expiresInSeconds: this.accessTtlSeconds,
      user: {
        id: existing.user.id,
        organizationId: existing.organizationId,
        role,
        displayName: existing.user.displayName,
      },
    };
  }

  /**
   * Restores the active backend-persisted session for a local non-production
   * loopback build when client storage was reset (e.g. ephemeral Flutter web port).
   * Explicitly rejects once the latest session has been logged out.
   */
  async restoreLocalSession(
    requestedRole: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN',
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse> {
    if (
      process.env.NODE_ENV === 'production' ||
      process.env.ALLOW_DEV_SESSION_RESTORE === 'false' ||
      !this.isLoopbackIp(meta?.ipAddress)
    ) {
      throw new UnauthorizedException('Session restore is unavailable.');
    }

    const now = new Date();
    let activeSession = await this.prisma.session.findFirst({
      where: {
        user: {
          isActive: true,
          memberships: {
            some: {
              role: requestedRole,
              status: 'ACTIVE',
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          include: {
            memberships: {
              where: { status: 'ACTIVE', role: requestedRole },
            },
          },
        },
      },
    });

    if (!activeSession) {
      throw new UnauthorizedException('No active session.');
    }

    // If the latest row was rotated in the same millisecond, follow to the
    // unrevoked active session; if revoked without replacement, user logged out.
    if (activeSession.revokedAt !== null) {
      if (!activeSession.replacedBySessionId) {
        throw new UnauthorizedException('Session was logged out.');
      }
      activeSession = await this.prisma.session.findFirst({
        where: {
          userId: activeSession.userId,
          organizationId: activeSession.organizationId,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            include: {
              memberships: {
                where: { status: 'ACTIVE', role: requestedRole },
              },
            },
          },
        },
      });
      if (!activeSession) {
        throw new UnauthorizedException('Session was logged out.');
      }
    }

    if (activeSession.expiresAt.getTime() <= now.getTime()) {
      throw new UnauthorizedException('Session expired.');
    }

    const membership = activeSession.user?.memberships?.[0];
    if (!activeSession.user?.isActive || !membership) {
      throw new UnauthorizedException('Membership is no longer active.');
    }

    const nextRefreshToken = this.crypto.generateOpaqueToken();
    const nextRefreshTokenHash = this.crypto.hashToken(nextRefreshToken);
    const nextExpiresAt = this.getSessionExpiresAt();

    const newSession = await this.prisma.session.create({
      data: {
        userId: activeSession.userId,
        organizationId: activeSession.organizationId,
        refreshTokenHash: nextRefreshTokenHash,
        userAgent: meta?.userAgent ?? activeSession.userAgent,
        ipAddress: meta?.ipAddress ?? activeSession.ipAddress,
        expiresAt: nextExpiresAt,
      },
    });

    await this.prisma.session.update({
      where: { id: activeSession.id },
      data: {
        revokedAt: now,
        replacedBySessionId: newSession.id,
      },
    });
    await this.redis?.del(`session:${activeSession.id}`);

    const role = membership.role as OrganizationRole;
    const accessToken = this.signAccessToken({
      sub: activeSession.userId,
      org: activeSession.organizationId,
      role,
      sid: newSession.id,
    });

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      expiresInSeconds: this.accessTtlSeconds,
      user: {
        id: activeSession.user.id,
        organizationId: activeSession.organizationId,
        role,
        displayName: activeSession.user.displayName,
      },
    };
  }

  async logout(
    principal: AuthenticatedPrincipal,
    meta?: RequestMeta,
  ): Promise<{ revoked: true }> {
    await this.prisma.session.updateMany({
      where: {
        id: principal.sessionId,
        userId: principal.userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    await this.redis?.del(`session:${principal.sessionId}`);

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.AUTH_LOGOUT,
      resourceType: 'session',
      resourceId: principal.sessionId,
      outcome: 'SUCCESS',
      ipAddress: meta?.ipAddress,
    });

    return { revoked: true };
  }

  private parseDeviceLabel(userAgent?: string | null): string {
    if (!userAgent) return 'Unknown Device';
    const ua = userAgent.toLowerCase();
    const os = ua.includes('android')
      ? 'Android'
      : ua.includes('iphone') || ua.includes('ipad')
        ? 'iOS'
        : ua.includes('mac os')
          ? 'macOS'
          : ua.includes('windows')
            ? 'Windows'
            : ua.includes('linux')
              ? 'Linux'
              : ua.includes('dart')
                ? 'Kid T Mobile App'
                : 'Device';
    const browser = ua.includes('edg/')
      ? 'Edge'
      : ua.includes('chrome')
        ? 'Chrome'
        : ua.includes('safari')
          ? 'Safari'
          : ua.includes('firefox')
            ? 'Firefox'
            : ua.includes('curl')
              ? 'CLI'
              : '';
    return browser ? `${browser} on ${os}` : os;
  }

  async listActiveSessions(principal: AuthenticatedPrincipal) {
    const now = new Date();
    const rows = await this.prisma.session.findMany({
      where: {
        userId: principal.userId,
        organizationId: principal.organizationId,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((s: any) => ({
      id: s.id,
      deviceLabel: this.parseDeviceLabel(s.userAgent),
      userAgent: s.userAgent ?? null,
      ipAddress: s.ipAddress ?? null,
      createdAt:
        s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
      expiresAt:
        s.expiresAt instanceof Date ? s.expiresAt.toISOString() : String(s.expiresAt),
      isCurrent: s.id === principal.sessionId,
    }));
  }

  async revokeSessionById(
    principal: AuthenticatedPrincipal,
    sessionId: string,
    meta?: RequestMeta,
  ): Promise<{ revoked: true; sessionId: string }> {
    const target = await this.prisma.session.findUnique({
      where: { id: sessionId },
    });
    if (
      !target ||
      target.userId !== principal.userId ||
      target.organizationId !== principal.organizationId
    ) {
      throw new NotFoundException('Active device session not found.');
    }
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId: principal.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.redis?.del(`session:${sessionId}`);
    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.AUTH_LOGOUT,
      resourceType: 'session',
      resourceId: sessionId,
      outcome: 'SUCCESS',
      metadata: { remoteDeviceLogout: true },
      ipAddress: meta?.ipAddress,
    });
    return { revoked: true, sessionId };
  }

  async revokeOtherSessions(
    principal: AuthenticatedPrincipal,
    meta?: RequestMeta,
  ): Promise<{ revokedCount: number }> {
    const others = await this.prisma.session.findMany({
      where: {
        userId: principal.userId,
        organizationId: principal.organizationId,
        revokedAt: null,
        id: { not: principal.sessionId },
      },
    });
    const now = new Date();
    let revokedCount = 0;
    for (const s of others) {
      await this.prisma.session.updateMany({
        where: { id: s.id, userId: principal.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await this.redis?.del(`session:${s.id}`);
      revokedCount++;
    }
    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.AUTH_LOGOUT,
      resourceType: 'session',
      outcome: 'SUCCESS',
      metadata: { revokedOtherDevices: revokedCount },
      ipAddress: meta?.ipAddress,
    });
    return { revokedCount };
  }

  async verifyAccessToken(token: string): Promise<AuthenticatedPrincipal> {
    let payload: AccessTokenPayload;
    try {
      payload = jwt.verify(token, this.jwtSecret) as AccessTokenPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    const cacheKey = `session:${payload.sid}`;
    const cached = await this.redis?.getJson<{
      userId: string;
      organizationId: string;
      role: OrganizationRole;
    }>(cacheKey);

    if (
      cached &&
      cached.userId === payload.sub &&
      cached.organizationId === payload.org
    ) {
      return {
        userId: payload.sub,
        organizationId: payload.org,
        role: payload.role,
        sessionId: payload.sid,
        permissions: ROLE_PERMISSIONS[payload.role] ?? [],
      };
    }

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= Date.now() ||
      session.userId !== payload.sub ||
      session.organizationId !== payload.org
    ) {
      await this.redis?.del(cacheKey);
      throw new UnauthorizedException('Session has been revoked or expired.');
    }

    await this.redis?.setJson(cacheKey, this.accessTtlSeconds, {
      userId: session.userId,
      organizationId: session.organizationId,
      role: payload.role,
    });

    const permissions = ROLE_PERMISSIONS[payload.role] ?? [];
    return {
      userId: payload.sub,
      organizationId: payload.org,
      role: payload.role,
      sessionId: payload.sid,
      permissions,
    };
  }

  private signAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.accessTtlSeconds,
    });
  }

  private normalizePhone(raw: string): string {
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length > 10 && digits.startsWith('91')) return `+${digits}`;
    return `+${digits}`;
  }

  private get debugOtpCode(): string {
    return process.env.DEBUG_OTP_CODE ?? '130120';
  }

  private async getDefaultOrganization() {
    const org = await this.prisma.organization.findFirst({
      where: { slug: 'kid-t-auto-network' },
    });
    if (org) return org;
    const anyOrg = await this.prisma.organization.findFirst({
      where: { status: 'ACTIVE' },
    });
    if (anyOrg) return anyOrg;
    return this.prisma.organization.create({
      data: {
        slug: 'kid-t-auto-network',
        name: 'Kid T Auto Network',
        timezone: 'Asia/Kolkata',
      },
    });
  }

  private async issueSessionForUser(
    user: { id: string; displayName: string },
    organizationId: string,
    role: OrganizationRole,
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse> {
    const refreshToken = this.crypto.generateOpaqueToken();
    const refreshTokenHash = this.crypto.hashToken(refreshToken);
    const expiresAt = this.getSessionExpiresAt();

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        organizationId,
        refreshTokenHash,
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt,
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = this.signAccessToken({
      sub: user.id,
      org: organizationId,
      role,
      sid: session.id,
    });

    await this.audit.record({
      organizationId,
      actorUserId: user.id,
      actorRole: role,
      action: AuditAction.AUTH_LOGIN_SUCCESS,
      resourceType: 'session',
      resourceId: session.id,
      outcome: 'SUCCESS',
      ipAddress: meta?.ipAddress,
    });

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: this.accessTtlSeconds,
      user: {
        id: user.id,
        organizationId,
        role,
        displayName: user.displayName,
      },
    };
  }

  private async provisionRoleProfile(
    organizationId: string,
    userId: string,
    role: OrganizationRole,
    displayName: string,
    phone?: string,
  ): Promise<void> {
    if (role === OrganizationRole.DRIVER) {
      const phoneEnc = phone ? this.crypto.encryptField(phone) : null;
      const phoneBlind = phone ? this.crypto.computeBlindIndex(phone) : null;
      await this.prisma.driver.upsert({
        where: { organizationId_userId: { organizationId, userId } },
        update: {},
        create: {
          organizationId,
          userId,
          displayName,
          phoneEncrypted: phoneEnc,
          phoneBlindIndex: phoneBlind,
          licenseNumberEncrypted: this.crypto.encryptField('PENDING-DL'),
          verificationStatus: 'APPROVED',
        },
      });
    } else if (role === OrganizationRole.GUARDIAN) {
      await this.prisma.parentProfile.upsert({
        where: { userId },
        update: {},
        create: {
          organizationId,
          userId,
          fullNameEncrypted: this.crypto.encryptField(displayName),
          preferredLanguage: 'en',
        },
      });
    }
  }

  async sendOtp(
    rawPhone: string,
    _role?: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT',
  ): Promise<{ sent: true; phone: string; isNewUser: boolean; expiresAt: string }> {
    const phone = this.normalizePhone(rawPhone);
    const phoneBlindIndex = this.crypto.computeBlindIndex(phone);
    const existing = await this.prisma.user.findUnique({
      where: { phoneBlindIndex },
    });

    const otpCode = this.debugOtpCode;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.otpChallenge.create({
      data: {
        userId: existing?.id ?? null,
        purpose: existing ? 'LOGIN' : 'REGISTER',
        channel: 'SMS',
        destinationBlindIndex: phoneBlindIndex,
        codeHash: this.crypto.hashToken(otpCode),
        expiresAt,
      },
    });

    return {
      sent: true,
      phone,
      isNewUser: !existing,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async verifyOtp(
    rawPhone: string,
    otp: string,
    requestedRole: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT' = 'GUARDIAN',
    displayName?: string,
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse & { isNewUser: boolean }> {
    const phone = this.normalizePhone(rawPhone);
    const code = otp.trim();
    const isDebugMatch =
      process.env.NODE_ENV !== 'production' && code === this.debugOtpCode;

    const phoneBlindIndex = this.crypto.computeBlindIndex(phone);
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        destinationBlindIndex: phoneBlindIndex,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    const hashMatch =
      challenge && challenge.codeHash === this.crypto.hashToken(code);

    if (!isDebugMatch && !hashMatch) {
      if (challenge) {
        await this.prisma.otpChallenge.update({
          where: { id: challenge.id },
          data: { attemptCount: challenge.attemptCount + 1 },
        });
      }
      throw new UnauthorizedException('Invalid OTP code.');
    }

    if (challenge) {
      await this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      });
    }

    const org = await this.getDefaultOrganization();
    let user = await this.prisma.user.findUnique({
      where: { phoneBlindIndex },
      include: {
        memberships: { where: { status: 'ACTIVE' } },
      },
    });

    let isNewUser = false;
    let role: OrganizationRole = requestedRole as OrganizationRole;

    if (!user) {
      isNewUser = true;
      const syntheticEmail = `${phone.replace(/\D/g, '')}@phone.kidt.local`;
      const name =
        displayName?.trim() ||
        (role === OrganizationRole.DRIVER
          ? `Driver ${phone.slice(-4)}`
          : role === OrganizationRole.ORG_ADMIN
            ? `Admin ${phone.slice(-4)}`
            : role === OrganizationRole.SUPPORT_AGENT
              ? `Support ${phone.slice(-4)}`
              : `Parent ${phone.slice(-4)}`);

      user = await this.prisma.user.create({
        data: {
          displayName: name,
          emailEncrypted: this.crypto.encryptField(syntheticEmail),
          emailBlindIndex: this.crypto.computeBlindIndex(syntheticEmail),
          phoneEncrypted: this.crypto.encryptField(phone),
          phoneBlindIndex,
          passwordHash: await this.crypto.hashPassword(
            this.crypto.generateOpaqueToken(),
          ),
          memberships: {
            create: {
              organizationId: org.id,
              role,
              status: 'ACTIVE',
            },
          },
        },
        include: { memberships: { where: { status: 'ACTIVE' } } },
      });
      await this.provisionRoleProfile(org.id, user.id, role, name, phone);
    } else if (user.memberships.length > 0) {
      role = user.memberships[0].role as OrganizationRole;
    }

    if ((user as any).twoFactorEnabled) {
      return {
        ...(this.issueTwoFactorChallenge(
          user,
          user.memberships[0]?.organizationId ?? org.id,
          role,
        ) as any),
        isNewUser,
      };
    }

    const session = await this.issueSessionForUser(
      user,
      user.memberships[0]?.organizationId ?? org.id,
      role,
      meta,
    );
    return { ...session, isNewUser };
  }

  async loginWithGoogle(
    input: {
      idToken?: string;
      email?: string;
      displayName?: string;
      role?: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT';
    },
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse & { isNewUser: boolean }> {
    const requestedRole = input.role ?? 'GUARDIAN';
    let email = '';
    let verifiedName = input.displayName?.trim();

    if (input.idToken?.trim()) {
      const allowedAudiences = [
        process.env.GOOGLE_OAUTH_CLIENT_ID,
        ...(process.env.GOOGLE_ALLOWED_CLIENT_IDS ?? '').split(','),
      ]
        .map((s) => (s ?? '').trim())
        .filter(Boolean);

      if (allowedAudiences.length === 0) {
        throw new BadRequestException(
          'Google OAuth is not configured on the server (set GOOGLE_OAUTH_CLIENT_ID).',
        );
      }

      const client = new OAuth2Client();
      const ticket = await client
        .verifyIdToken({
          idToken: input.idToken.trim(),
          audience: allowedAudiences,
        })
        .catch(() => {
          throw new UnauthorizedException('Invalid or expired Google ID token.');
        });

      const payload = ticket.getPayload();
      if (!payload?.email || payload.email_verified === false) {
        throw new UnauthorizedException(
          'Google account email is missing or not verified.',
        );
      }
      email = payload.email.trim().toLowerCase();
      verifiedName = verifiedName || payload.name?.trim();
    } else if (process.env.NODE_ENV === 'production') {
      throw new UnauthorizedException(
        'A verified Google ID token is required in production.',
      );
    } else {
      if (!input.email?.trim()) {
        throw new BadRequestException('Google ID token or email is required.');
      }
      email = input.email.trim().toLowerCase();
    }

    const emailBlindIndex = this.crypto.computeBlindIndex(email);
    const org = await this.getDefaultOrganization();

    let user = await this.prisma.user.findUnique({
      where: { emailBlindIndex },
      include: {
        memberships: { where: { status: 'ACTIVE' } },
      },
    });

    let isNewUser = false;
    let role: OrganizationRole = requestedRole as OrganizationRole;

    if (!user) {
      isNewUser = true;
      const name = verifiedName || email.split('@')[0];
      user = await this.prisma.user.create({
        data: {
          displayName: name,
          emailEncrypted: this.crypto.encryptField(email),
          emailBlindIndex,
          passwordHash: await this.crypto.hashPassword(
            this.crypto.generateOpaqueToken(),
          ),
          memberships: {
            create: {
              organizationId: org.id,
              role,
              status: 'ACTIVE',
            },
          },
        },
        include: { memberships: { where: { status: 'ACTIVE' } } },
      });
      await this.provisionRoleProfile(org.id, user.id, role, name);
    } else if (user.memberships.length > 0) {
      role = user.memberships[0].role as OrganizationRole;
    }

    if ((user as any).twoFactorEnabled) {
      return {
        ...(this.issueTwoFactorChallenge(
          user,
          user.memberships[0]?.organizationId ?? org.id,
          role,
        ) as any),
        isNewUser,
      };
    }

    const session = await this.issueSessionForUser(
      user,
      user.memberships[0]?.organizationId ?? org.id,
      role,
      meta,
    );
    return { ...session, isNewUser };
  }

  private issueTwoFactorChallenge(
    user: { id: string; displayName: string },
    organizationId: string,
    role: OrganizationRole,
  ) {
    const challengeToken = jwt.sign(
      {
        purpose: '2fa_challenge',
        sub: user.id,
        org: organizationId,
        role,
      },
      this.jwtSecret,
      { expiresIn: 300 },
    );
    return {
      requiresTwoFactor: true as const,
      challengeToken,
      expiresInSeconds: 300,
      user: {
        id: user.id,
        organizationId,
        role,
        displayName: user.displayName,
      },
    };
  }

  private verifyTwoFactorSecretOrBackup(
    user: any,
    code: string,
  ): { valid: boolean; usedBackupIndex: number; backupCodes: string[] } {
    const secretEnc = user.twoFactorSecretEncrypted;
    if (!secretEnc) {
      return { valid: false, usedBackupIndex: -1, backupCodes: [] };
    }
    const secret = this.crypto.decryptField(secretEnc);
    if (verifyTotpCode(secret, code)) {
      return { valid: true, usedBackupIndex: -1, backupCodes: [] };
    }
    if (user.twoFactorBackupCodesEncrypted) {
      try {
        const backupCodes: string[] = JSON.parse(
          this.crypto.decryptField(user.twoFactorBackupCodesEncrypted),
        );
        const normalized = code.trim().toUpperCase();
        const idx = backupCodes.findIndex((c) => c === normalized);
        if (idx !== -1) {
          return { valid: true, usedBackupIndex: idx, backupCodes };
        }
      } catch {
        // ignore parse failure
      }
    }
    return { valid: false, usedBackupIndex: -1, backupCodes: [] };
  }

  async completeTwoFactorChallenge(
    challengeToken: string,
    code: string,
    meta?: RequestMeta,
  ): Promise<AuthTokenResponse> {
    let payload: {
      purpose?: string;
      sub: string;
      org: string;
      role: OrganizationRole;
    };
    try {
      payload = jwt.verify(challengeToken, this.jwtSecret) as typeof payload;
    } catch {
      throw new UnauthorizedException('2FA challenge expired or invalid.');
    }
    if (payload.purpose !== '2fa_challenge') {
      throw new UnauthorizedException('Invalid 2FA challenge token.');
    }

    const user: any = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user || !user.isActive || !user.twoFactorEnabled) {
      throw new UnauthorizedException('2FA verification unavailable for account.');
    }

    const check = this.verifyTwoFactorSecretOrBackup(user, code);
    if (!check.valid) {
      throw new UnauthorizedException('Invalid 2FA or backup recovery code.');
    }

    if (check.usedBackupIndex !== -1) {
      const remaining = check.backupCodes.filter(
        (_, i) => i !== check.usedBackupIndex,
      );
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          twoFactorBackupCodesEncrypted: this.crypto.encryptField(
            JSON.stringify(remaining),
          ),
        },
      });
    }

    return this.issueSessionForUser(user, payload.org, payload.role, meta);
  }

  async getProfile(principal: AuthenticatedPrincipal) {
    const user: any = await this.prisma.user.findUnique({
      where: { id: principal.userId },
    });
    if (!user) {
      throw new NotFoundException('User profile not found.');
    }
    const org = await this.prisma.organization.findUnique({
      where: { id: principal.organizationId },
      select: { id: true, name: true, slug: true },
    });

    const email = this.crypto.decryptField(user.emailEncrypted);
    const phone = user.phoneEncrypted
      ? this.crypto.decryptField(user.phoneEncrypted)
      : null;

    return {
      id: user.id,
      displayName: user.displayName,
      email,
      phone,
      preferredLanguage: user.preferredLanguage ?? 'en',
      role: principal.role,
      organization: org,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      twoFactorEnabledAt: user.twoFactorEnabledAt ?? null,
      lastLoginAt: user.lastLoginAt ?? null,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(
    principal: AuthenticatedPrincipal,
    dto: UpdateProfileDto,
    meta?: RequestMeta,
  ) {
    const user: any = await this.prisma.user.findUnique({
      where: { id: principal.userId },
    });
    if (!user) {
      throw new NotFoundException('User profile not found.');
    }

    const updateData: Record<string, any> = {};
    if (dto.displayName?.trim()) {
      updateData.displayName = dto.displayName.trim();
    }
    if (dto.preferredLanguage?.trim()) {
      updateData.preferredLanguage = dto.preferredLanguage.trim();
    }
    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      if (normalizedEmail) {
        const emailBlindIndex = this.crypto.computeBlindIndex(normalizedEmail);
        const other = await this.prisma.user.findUnique({
          where: { emailBlindIndex },
        });
        if (other && other.id !== user.id) {
          throw new ConflictException(
            'Email address is already linked to another user.',
          );
        }
        updateData.emailEncrypted = this.crypto.encryptField(normalizedEmail);
        updateData.emailBlindIndex = emailBlindIndex;
      }
    }
    if (dto.phone !== undefined) {
      const normalized = this.normalizePhone(dto.phone);
      const phoneBlindIndex = this.crypto.computeBlindIndex(normalized);
      const other = await this.prisma.user.findUnique({
        where: { phoneBlindIndex },
      });
      if (other && other.id !== user.id) {
        throw new ConflictException('Phone number is already linked to another user.');
      }
      updateData.phoneEncrypted = this.crypto.encryptField(normalized);
      updateData.phoneBlindIndex = phoneBlindIndex;
    }

    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          'Current password is required to set a new password.',
        );
      }
      const validCurrent = await this.crypto.verifyPassword(
        user.passwordHash,
        dto.currentPassword,
      );
      if (!validCurrent) {
        throw new UnauthorizedException('Current password is incorrect.');
      }
      updateData.passwordHash = await this.crypto.hashPassword(dto.newPassword);
    }

    if (Object.keys(updateData).length > 0) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });
    }

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.AUTH_PROFILE_UPDATED,
      resourceType: 'user',
      resourceId: user.id,
      outcome: 'SUCCESS',
      metadata: {
        updatedFields: Object.keys(updateData).map((k) =>
          k === 'passwordHash' ? 'password' : k,
        ),
      },
      ipAddress: meta?.ipAddress,
    });

    return this.getProfile(principal);
  }

  async setupTwoFactor(principal: AuthenticatedPrincipal) {
    const user: any = await this.prisma.user.findUnique({
      where: { id: principal.userId },
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    const email = this.crypto.decryptField(user.emailEncrypted);
    const secret = generateBase32Secret(20);
    const otpauthUri = buildOtpAuthUri(email, 'Kid T', secret);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorSecretEncrypted: this.crypto.encryptField(secret),
      },
    });

    return {
      secret,
      otpauthUri,
      issuer: 'Kid T',
      accountLabel: email,
    };
  }

  async verifySetupTwoFactor(
    principal: AuthenticatedPrincipal,
    code: string,
    meta?: RequestMeta,
  ) {
    const user: any = await this.prisma.user.findUnique({
      where: { id: principal.userId },
    });
    if (!user || !user.twoFactorSecretEncrypted) {
      throw new BadRequestException(
        'Initiate 2FA setup before verifying authenticator code.',
      );
    }
    const secret = this.crypto.decryptField(user.twoFactorSecretEncrypted);
    if (!verifyTotpCode(secret, code)) {
      throw new UnauthorizedException('Invalid 6-digit authenticator code.');
    }

    const backupCodes = generateBackupCodes(6);
    const now = new Date();
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: true,
        twoFactorEnabledAt: now,
        twoFactorBackupCodesEncrypted: this.crypto.encryptField(
          JSON.stringify(backupCodes),
        ),
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.AUTH_2FA_ENABLED,
      resourceType: 'user',
      resourceId: user.id,
      outcome: 'SUCCESS',
      ipAddress: meta?.ipAddress,
    });

    return {
      twoFactorEnabled: true,
      enabledAt: now.toISOString(),
      backupCodes,
    };
  }

  async disableTwoFactor(
    principal: AuthenticatedPrincipal,
    code: string,
    meta?: RequestMeta,
  ) {
    const user: any = await this.prisma.user.findUnique({
      where: { id: principal.userId },
    });
    if (!user || !user.twoFactorEnabled) {
      throw new BadRequestException('Two-factor authentication is not enabled.');
    }

    const check = this.verifyTwoFactorSecretOrBackup(user, code);
    if (!check.valid) {
      throw new UnauthorizedException('Invalid 2FA or backup recovery code.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecretEncrypted: null,
        twoFactorBackupCodesEncrypted: null,
        twoFactorEnabledAt: null,
      },
    });

    await this.audit.record({
      organizationId: principal.organizationId,
      actorUserId: principal.userId,
      actorRole: principal.role,
      action: AuditAction.AUTH_2FA_DISABLED,
      resourceType: 'user',
      resourceId: user.id,
      outcome: 'SUCCESS',
      ipAddress: meta?.ipAddress,
    });

    return { twoFactorEnabled: false };
  }
}
