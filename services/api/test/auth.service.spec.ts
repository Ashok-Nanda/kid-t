import { UnauthorizedException } from '@nestjs/common';
import { AuditAction, OrganizationRole } from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { AuthService } from '../src/modules/auth/auth.service';

describe('AuthService', () => {
  const crypto = new CryptoService();

  function buildHarness() {
    const sessions = new Map<string, any>();
    const auditEvents: any[] = [];
    let sessionSeq = 1;

    const prismaMock: any = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(async () => ({})),
      },
      organizationMembership: {
        findUnique: jest.fn(),
      },
      session: {
        create: jest.fn(async ({ data }: any) => {
          const id = `sess-${sessionSeq++}`;
          const rec = {
            id,
            revokedAt: null,
            replacedBySessionId: null,
            createdAt: new Date(Date.now() + sessionSeq),
            ...data,
          };
          sessions.set(id, rec);
          return rec;
        }),
        findFirst: jest.fn(async ({ where }: any) => {
          const matches = Array.from(sessions.values())
            .filter((rec) => {
              if (where?.userId && rec.userId !== where.userId) return false;
              if (
                where?.organizationId &&
                rec.organizationId !== where.organizationId
              ) {
                return false;
              }
              if (where?.revokedAt === null && rec.revokedAt !== null) {
                return false;
              }
              if (where?.expiresAt?.gt && rec.expiresAt <= where.expiresAt.gt) {
                return false;
              }
              return true;
            })
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          const rec = matches[0];
          if (!rec) return null;
          return {
            ...rec,
            user: {
              id: rec.userId,
              displayName: 'Synthetic Driver',
              isActive: true,
              memberships: [
                {
                  organizationId: rec.organizationId,
                  userId: rec.userId,
                  role: where?.user?.memberships?.some?.role ?? OrganizationRole.DRIVER,
                  status: 'ACTIVE',
                },
              ],
            },
          };
        }),
        findUnique: jest.fn(async ({ where, include }: any) => {
          for (const rec of sessions.values()) {
            if (
              (where.id && rec.id === where.id) ||
              (where.refreshTokenHash &&
                rec.refreshTokenHash === where.refreshTokenHash)
            ) {
              return include?.user
                ? {
                    ...rec,
                    user: {
                      id: rec.userId,
                      displayName: 'Synthetic Org Admin',
                      isActive: true,
                    },
                  }
                : rec;
            }
          }
          return null;
        }),
        update: jest.fn(async ({ where, data }: any) => {
          const rec = sessions.get(where.id);
          Object.assign(rec, data);
          return rec;
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
          let count = 0;
          for (const rec of sessions.values()) {
            const matchId = !where.id || rec.id === where.id;
            const matchUser = !where.userId || rec.userId === where.userId;
            const matchOrg =
              !where.organizationId || rec.organizationId === where.organizationId;
            const matchRevoked =
              where.revokedAt === undefined || rec.revokedAt === where.revokedAt;
            if (matchId && matchUser && matchOrg && matchRevoked) {
              Object.assign(rec, data);
              count++;
            }
          }
          return { count };
        }),
      },
    };

    const auditMock: any = {
      record: jest.fn(async (evt: any) => {
        auditEvents.push(evt);
      }),
    };

    const service = new AuthService(prismaMock, crypto, auditMock);
    return { service, prismaMock, auditEvents, sessions };
  }

  it('logs in with Argon2id + blind index, rotates refresh token, and detects reuse', async () => {
    const { service, prismaMock, auditEvents, sessions } = buildHarness();
    const passwordHash = await crypto.hashPassword('SyntheticPass!2026');

    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      displayName: 'Synthetic Org Admin',
      passwordHash,
      isActive: true,
      memberships: [
        {
          organizationId: 'org-1',
          role: OrganizationRole.ORG_ADMIN,
          status: 'ACTIVE',
          organization: { id: 'org-1', slug: 'demo-school-alpha', status: 'ACTIVE' },
        },
      ],
    });

    prismaMock.organizationMembership.findUnique.mockResolvedValue({
      organizationId: 'org-1',
      userId: 'user-1',
      role: OrganizationRole.ORG_ADMIN,
      status: 'ACTIVE',
    });

    const loginRes = await service.login(
      'admin@demo-school-alpha.example',
      'SyntheticPass!2026',
    );
    expect(loginRes.accessToken).toBeTruthy();
    expect(loginRes.refreshToken).toBeTruthy();
    expect(loginRes.user.organizationId).toBe('org-1');

    // Verify access token succeeds while session is active
    const principal = await service.verifyAccessToken(loginRes.accessToken);
    expect(principal.userId).toBe('user-1');
    expect(principal.organizationId).toBe('org-1');

    // Rotate refresh token
    const refreshed = await service.refresh(loginRes.refreshToken);
    expect(refreshed.refreshToken).not.toBe(loginRes.refreshToken);

    // Reusing the old refresh token must fail and revoke all sessions for that user+org
    await expect(service.refresh(loginRes.refreshToken)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(
      auditEvents.some((e) => e.action === AuditAction.AUTH_REFRESH_REUSE_DETECTED),
    ).toBe(true);

    // The rotated session must now be revoked as well
    for (const s of sessions.values()) {
      expect(s.revokedAt).not.toBeNull();
    }
    await expect(service.verifyAccessToken(refreshed.accessToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects invalid password and records failure audit event', async () => {
    const { service, prismaMock, auditEvents } = buildHarness();
    const passwordHash = await crypto.hashPassword('CorrectPass!2026');

    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      displayName: 'Synthetic Org Admin',
      passwordHash,
      isActive: true,
      memberships: [],
    });

    await expect(
      service.login('admin@demo-school-alpha.example', 'WrongPass!2026'),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      auditEvents.some(
        (e) =>
          e.action === AuditAction.AUTH_LOGIN_FAILURE && e.outcome === 'FAILURE',
      ),
    ).toBe(true);
  });

  it('restores active local loopback session across rebuilds and stops restoring after logout', async () => {
    const { service, prismaMock } = buildHarness();
    const passwordHash = await crypto.hashPassword('SyntheticPass!2026');

    prismaMock.user.findUnique.mockResolvedValue({
      id: 'drv-1',
      displayName: 'Ramesh Kumar',
      passwordHash,
      isActive: true,
      memberships: [
        {
          organizationId: 'org-1',
          role: OrganizationRole.DRIVER,
          status: 'ACTIVE',
          organization: { id: 'org-1', slug: 'kid-t', status: 'ACTIVE' },
        },
      ],
    });

    await service.login('driver@kidt.example', 'SyntheticPass!2026', undefined, {
      ipAddress: '127.0.0.1',
    });

    // Rejects non-loopback callers
    await expect(
      service.restoreLocalSession('DRIVER', { ipAddress: '203.0.113.5' }),
    ).rejects.toThrow(UnauthorizedException);

    // Restores seamlessly on loopback across app rebuilds
    const restored = await service.restoreLocalSession('DRIVER', {
      ipAddress: '127.0.0.1',
    });
    expect(restored.accessToken).toBeTruthy();
    expect(restored.user.id).toBe('drv-1');

    // Explicit logout revokes session -> restore must now fail until next login
    const principal = await service.verifyAccessToken(restored.accessToken);
    await service.logout(principal);

    await expect(
      service.restoreLocalSession('DRIVER', { ipAddress: '127.0.0.1' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
