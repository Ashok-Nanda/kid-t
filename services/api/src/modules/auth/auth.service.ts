import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import {
  AuditAction,
  AuthenticatedPrincipal,
  AuthTokenResponse,
  OrganizationRole,
  ROLE_PERMISSIONS,
} from '@kid-t/shared';
import { CryptoService } from '../../common/crypto/crypto.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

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
  ) {
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_ACCESS_SECRET) {
      throw new Error('JWT_ACCESS_SECRET must be set in production.');
    }
    this.jwtSecret =
      process.env.JWT_ACCESS_SECRET ?? 'dev-only-insecure-secret-change-in-env';
    this.accessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900);
    this.refreshTtlDays = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 14);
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
    const refreshToken = this.crypto.generateOpaqueToken();
    const refreshTokenHash = this.crypto.hashToken(refreshToken);
    const expiresAt = new Date(
      Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000,
    );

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
    const nextExpiresAt = new Date(
      Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000,
    );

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

  async verifyAccessToken(token: string): Promise<AuthenticatedPrincipal> {
    let payload: AccessTokenPayload;
    try {
      payload = jwt.verify(token, this.jwtSecret) as AccessTokenPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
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
      throw new UnauthorizedException('Session has been revoked or expired.');
    }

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
}
