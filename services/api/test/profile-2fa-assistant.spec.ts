import { BadRequestException } from '@nestjs/common';
import {
  IncidentCategory,
  IntegrationCategory,
  OrganizationRole,
} from '@kid-t/shared';
import { CryptoService } from '../src/common/crypto/crypto.service';
import { createInMemoryDemoStore } from '../src/common/prisma/in-memory-demo.store';
import { AssistantService } from '../src/modules/assistant/assistant.service';
import { AuditService } from '../src/modules/audit/audit.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { generateTotpCode } from '../src/modules/auth/totp.util';
import { DeveloperService } from '../src/modules/developer/developer.service';
import { IncidentsService } from '../src/modules/incidents/incidents.service';
import { OperationsService } from '../src/modules/operations/operations.service';

describe('Profile, 2FA, Developer Templates, Command Center & Personal Assistant', () => {
  it('supports profile update, TOTP 2FA enrollment, 2FA login challenge, and 2FA disable', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const auth = new AuthService(prisma, crypto, audit);

    const initialLogin = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const principal = await auth.verifyAccessToken(initialLogin.accessToken);

    const updatedProfile = await auth.updateProfile(principal, {
      displayName: 'Harish Ops Lead',
      preferredLanguage: 'hi',
    });
    expect(updatedProfile.displayName).toBe('Harish Ops Lead');
    expect(updatedProfile.preferredLanguage).toBe('hi');
    expect(updatedProfile.twoFactorEnabled).toBe(false);

    const setup = await auth.setupTwoFactor(principal);
    expect(setup.otpauthUri).toContain('otpauth://totp/');
    const code1 = generateTotpCode(setup.secret);

    const verified = await auth.verifySetupTwoFactor(principal, code1);
    expect(verified.twoFactorEnabled).toBe(true);
    expect(verified.backupCodes).toHaveLength(6);

    // Subsequent login returns 2FA challenge instead of direct tokens
    const secondLogin: any = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    expect(secondLogin.requiresTwoFactor).toBe(true);
    expect(secondLogin.challengeToken).toBeTruthy();

    const code2 = generateTotpCode(setup.secret);
    const completed = await auth.completeTwoFactorChallenge(
      secondLogin.challengeToken,
      code2,
    );
    expect(completed.accessToken).toBeTruthy();
    expect(completed.user.role).toBe(OrganizationRole.ORG_ADMIN);

    const disabled = await auth.disableTwoFactor(
      principal,
      verified.backupCodes[0],
    );
    expect(disabled.twoFactorEnabled).toBe(false);
  });

  it('enforces Firebase lock-screen template PII guard and renders template previews', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const auth = new AuthService(prisma, crypto, audit);
    const dev = new DeveloperService(prisma, crypto, audit);

    const adminLogin = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const principal = await auth.verifyAccessToken(adminLogin.accessToken);

    await expect(
      dev.upsertIntegration(principal, IntegrationCategory.FIREBASE, {
        provider: 'FCM_HTTP_V1',
        mode: 'SANDBOX',
        isEnabled: true,
        config: {
          projectId: 'kidt-proj',
          templates: [
            {
              id: 't1',
              key: 'UNSAFE',
              name: 'Unsafe',
              channel: 'FIREBASE',
              subject: 'Alert',
              body: '{{childFullName}} is at {{latitude}}',
              enabled: true,
            },
          ],
        },
      }),
    ).rejects.toThrow(BadRequestException);

    const preview = dev.previewTemplate(
      IntegrationCategory.SMS,
      'Code is {{otp}} for {{childCode}}',
    );
    expect(preview.renderedBody).toContain('130120');
    expect(preview.renderedBody).toContain('KID-001');
  });

  it('detects flow blockers in Command Center and answers queries via Personal Assistant', async () => {
    const crypto = new CryptoService();
    const prisma: any = await createInMemoryDemoStore(crypto);
    const audit = new AuditService(prisma);
    const auth = new AuthService(prisma, crypto, audit);
    const ops = new OperationsService(prisma, crypto, audit);
    const incidents = new IncidentsService(prisma, audit);
    const assistant = new AssistantService(prisma, crypto, audit);

    const adminLogin = await auth.login(
      'admin@kidt-auto.example',
      'ChangeMe!SyntheticAdmin2026',
    );
    const principal = await auth.verifyAccessToken(adminLogin.accessToken);

    // Introduce real blockers: unlinked child + pending auto + open incident
    await ops.createChild(principal, {
      displayCode: 'KID-099',
      fullName: 'Riya Patel',
      gradeOrGroup: 'West Zone',
    });
    await ops.createVehicle(principal, {
      registrationNumber: 'KA-05-AU-8888',
      capacity: 4,
    });
    await incidents.reportIncident(principal, {
      category: IncidentCategory.GPS_OUTAGE,
      summary: 'GPS signal dropped near Flyover',
    });

    const command = await assistant.getCommandCenter(principal, 'admin');
    expect(command.overallHealth).toBe('CRITICAL');
    expect(command.actionRequiredCount).toBeGreaterThanOrEqual(3);
    const ids = command.flowChecks.map((c) => c.id);
    expect(ids).toContain('incidents-open');
    expect(ids).toContain('vehicle-approvals');
    expect(ids).toContain('unlinked-children');

    const reply = await assistant.askAssistant(
      principal,
      'What happened latest and what requires my action?',
      'admin',
    );
    expect(reply.answer).toContain('CRITICAL');
    expect(reply.highlights.length).toBeGreaterThanOrEqual(3);
    expect(reply.recommendedActions.length).toBeGreaterThanOrEqual(1);
  });
});
