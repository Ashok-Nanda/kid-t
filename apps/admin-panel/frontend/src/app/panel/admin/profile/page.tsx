'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { adminApi } from '@/lib/api-client';
import {
  CheckCircleIcon,
  ShieldIcon,
  UserIcon,
} from '@/components/Icons';
import {
  AvatarBadge,
  Badge,
  EmptyState,
  MetricStrip,
  RequiredStar,
  RoleBadge,
  SectionCard,
  StatCard,
  StatusBadge,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

type ProfileTab = 'account' | 'security' | 'sessions';

export default function ProfilePage() {
  const {
    accessToken,
    principal,
    userProfile: profile,
    activeSessions,
    onProfileUpdated,
    setActiveSessions: onSessionsChange,
    setBanner,
    setError,
  } = usePanel();

  const [activeTab, setActiveTab] = useState<ProfileTab>('account');
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState(
    profile?.preferredLanguage ?? 'en',
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // 2FA state
  const [setupData, setSetupData] = useState<{
    secret: string;
    otpauthUri: string;
    issuer: string;
    accountLabel: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disableCode, setDisableCode] = useState('');
  const [tfaBusy, setTfaBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setPhone(profile.phone ?? '');
    setPreferredLanguage(profile.preferredLanguage || 'en');
  }, [profile]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSavingProfile(true);
    setError(null);
    try {
      const updated = await adminApi.updateProfile(accessToken, {
        displayName: displayName.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        preferredLanguage,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      onProfileUpdated(updated);
      setCurrentPassword('');
      setNewPassword('');
      setBanner('Profile and preferences saved.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update profile.',
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStartTwoFactorSetup() {
    if (!accessToken) return;
    setTfaBusy(true);
    setError(null);
    setBackupCodes(null);
    try {
      const data = await adminApi.setupTwoFactor(accessToken);
      setSetupData(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not initiate 2FA setup.',
      );
    } finally {
      setTfaBusy(false);
    }
  }

  async function handleVerifyTwoFactor(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setTfaBusy(true);
    setError(null);
    try {
      const res = await adminApi.verifySetupTwoFactor(
        accessToken,
        verifyCode.trim(),
      );
      setBackupCodes(res.backupCodes);
      setSetupData(null);
      setVerifyCode('');
      const refreshed = await adminApi.getProfile(accessToken);
      onProfileUpdated(refreshed);
      setBanner('Two-Factor Authentication (2FA) is now ENABLED.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Invalid 2FA verification code.',
      );
    } finally {
      setTfaBusy(false);
    }
  }

  async function handleDisableTwoFactor(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setTfaBusy(true);
    setError(null);
    try {
      await adminApi.disableTwoFactor(accessToken, disableCode.trim());
      setDisableCode('');
      setBackupCodes(null);
      const refreshed = await adminApi.getProfile(accessToken);
      onProfileUpdated(refreshed);
      setBanner('Two-Factor Authentication has been disabled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable 2FA.');
    } finally {
      setTfaBusy(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setBanner(`Copied ${label} to clipboard.`);
    } catch {
      setBanner(`${label}: ${text}`);
    }
  }

  if (!accessToken || !principal) return null;

  const otherSessionsCount = activeSessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="space-y-6">
      {/* Identity Overview Header */}
      <SectionCard
        bodyClassName="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <AvatarBadge name={profile?.displayName ?? principal.role} size="md" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-[#111315]">
                {profile?.displayName ?? 'Staff Account'}
              </h2>
              <RoleBadge role={principal.role} />
            </div>
            <p className="mt-0.5 text-xs text-[#5C626B]">
              {profile?.email ?? 'Encrypted email'} ·{' '}
              {profile?.organization?.name ?? 'Kid T Network'}
            </p>
            <p className="mt-1 text-[11px] text-[#8C939D] tabular-nums">
              Last login:{' '}
              {profile?.lastLoginAt
                ? new Date(profile.lastLoginAt).toLocaleString()
                : 'Current session'}
            </p>
          </div>
        </div>

        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { key: 'account', label: 'Profile & Preferences' },
            { key: 'security', label: 'Security & 2FA' },
            {
              key: 'sessions',
              label: 'Active Sessions',
              count: activeSessions.length,
            },
          ]}
        />
      </SectionCard>

      {/* Quick Account KPI Strip */}
      <MetricStrip columns={3}>
        <StatCard
          label="Two-Factor Auth"
          value={profile?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
          hint={
            profile?.twoFactorEnabled
              ? 'Protected via RFC 6238 Authenticator'
              : 'Recommended for Admin & Support accounts'
          }
          tone={profile?.twoFactorEnabled ? 'emerald' : 'amber'}
          icon={<ShieldIcon className="h-4 w-4" />}
          onClick={() => setActiveTab('security')}
        />
        <StatCard
          label="Active Device Sessions"
          value={activeSessions.length}
          hint={`${otherSessionsCount} other device${otherSessionsCount === 1 ? '' : 's'} signed in`}
          tone="plum"
          delta="This device active"
          icon={<CheckCircleIcon className="h-4 w-4" />}
          onClick={() => setActiveTab('sessions')}
        />
        <StatCard
          label="Preferred Language"
          value={(profile?.preferredLanguage ?? 'en').toUpperCase()}
          hint={`Phone: ${profile?.phone ?? 'Not set'}`}
          tone="default"
          icon={<UserIcon className="h-4 w-4" />}
          onClick={() => setActiveTab('account')}
        />
      </MetricStrip>

      {/* TAB 1: Profile & Password Settings */}
      {activeTab === 'account' && (
        <SectionCard
          title="Personal Details & Password"
          subtitle="Update your display name, encrypted contact number, language, and credentials"
          dividedHeader
        >
          <form onSubmit={handleSaveProfile} className="max-w-2xl space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                  Display Name
                  <RequiredStar />
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919000000001"
                  className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] tabular-nums focus:border-[#26043A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                  Preferred Language
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="ta">Tamil</option>
                  <option value="te">Telugu</option>
                  <option value="kn">Kannada</option>
                  <option value="ml">Malayalam</option>
                </select>
              </div>
            </div>

            <div className="border-t border-[#E8E8E4] pt-4">
              <p className="mb-2.5 text-xs font-semibold text-[#111315]">
                Change Password{' '}
                <span className="font-normal text-[#8C939D]">(optional)</span>
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-[#E8E8E4] pt-4">
              <button
                type="submit"
                disabled={savingProfile}
                className="h-9 rounded-lg bg-[#26043A] px-5 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </SectionCard>
      )}

      {/* TAB 2: Two-Factor Authentication */}
      {activeTab === 'security' && (
        <SectionCard
          title="Two-Factor Authentication (TOTP)"
          subtitle="Protect your Admin and Support sign-ins with an RFC 6238 Authenticator App."
          badge={
            <StatusBadge
              value={profile?.twoFactorEnabled ? 'VERIFIED' : 'PENDING'}
            />
          }
          dividedHeader
        >
          {profile?.twoFactorEnabled ? (
            <div className="max-w-2xl space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-[#15803D]">
                <p className="font-semibold">
                  Two-Factor Authentication is Active
                </p>
                <p className="mt-1 tabular-nums">
                  Enabled on{' '}
                  {profile.twoFactorEnabledAt
                    ? new Date(profile.twoFactorEnabledAt).toLocaleString()
                    : 'this account'}
                  . Every sign-in requires your 6-digit authenticator code or a single-use recovery code.
                </p>
              </div>

              {backupCodes && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#B45309]">
                  <p className="font-semibold">
                    Single-Use Backup Recovery Codes
                  </p>
                  <p className="mt-0.5 text-[11px]">
                    Store these safely; they are shown once and can recover access if you lose your authenticator device.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 font-mono font-semibold text-[#111315] sm:grid-cols-3">
                    {backupCodes.map((c) => (
                      <span
                        key={c}
                        className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-center"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleDisableTwoFactor}
                className="space-y-2.5 border-t border-[#E8E8E4] pt-4"
              >
                <label className="block text-xs font-semibold text-[#111315]">
                  Disable 2FA (enter 6-digit TOTP or backup code)
                  <RequiredStar />
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    required
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value)}
                    placeholder="Enter 6-digit code or XXXX-XXXX"
                    className="h-9 min-w-[220px] flex-1 rounded-lg border border-[#E8E8E4] bg-white px-3 font-mono text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={tfaBusy}
                    className="h-9 rounded-lg border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-[#B91C1C] transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    Disable 2FA
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="max-w-2xl space-y-4">
              {!setupData ? (
                <div className="rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/70 p-4 text-xs text-[#5C626B]">
                  <p>
                    2FA is currently <strong className="text-[#111315]">disabled</strong> for your account. Enable it to require a 6-digit authenticator verification step on every login.
                  </p>
                  <button
                    type="button"
                    disabled={tfaBusy}
                    onClick={handleStartTwoFactorSetup}
                    className="mt-3 h-9 rounded-lg bg-[#26043A] px-4 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
                  >
                    {tfaBusy
                      ? 'Generating Secret...'
                      : 'Set Up Two-Factor Authentication'}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleVerifyTwoFactor}
                  className="space-y-4 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 p-4 text-xs"
                >
                  <p className="font-semibold text-[#111315]">
                    Step 1: Add Secret Key to Your Authenticator App
                  </p>
                  <div className="space-y-3 rounded-xl border border-[#E8E8E4] bg-white p-3.5 font-mono text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-sans text-[10px] font-semibold uppercase tracking-wide text-[#8C939D]">
                          Secret Key (Base32)
                        </p>
                        <p className="mt-0.5 select-all font-bold tracking-wider text-[#111315]">
                          {setupData.secret}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(setupData.secret, '2FA secret key')
                        }
                        className="rounded-md border border-[#E8E8E4] bg-[#F7F7F5] px-2.5 py-1 font-sans text-[11px] font-semibold text-[#111315] hover:bg-[#ECECE8]"
                      >
                        Copy
                      </button>
                    </div>
                    <div className="border-t border-[#E8E8E4] pt-2.5">
                      <p className="font-sans text-[10px] font-semibold uppercase tracking-wide text-[#8C939D]">
                        OTPAuth URI
                      </p>
                      <p className="mt-0.5 break-all select-all text-[11px] text-[#5C626B]">
                        {setupData.otpauthUri}
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold text-[#111315]">
                    Step 2: Enter the 6-digit code shown in your app
                    <RequiredStar />
                  </p>
                  <div className="flex gap-2">
                    <input
                      required
                      maxLength={6}
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="123456"
                      className="h-9 flex-1 rounded-lg border border-[#E8E8E4] bg-white px-3 font-mono text-xs focus:border-[#26043A] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={tfaBusy}
                      className="h-9 rounded-lg bg-[#26043A] px-4 text-xs font-semibold text-white hover:bg-[#380954]"
                    >
                      Verify &amp; Enable
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </SectionCard>
      )}

      {/* TAB 3: Active Device Sessions (moved from Settings) */}
      {activeTab === 'sessions' && (
        <SectionCard
          title="Active Device Sessions"
          badge={<Badge tone="neutral">{activeSessions.length}</Badge>}
          subtitle="Review signed-in web and mobile sessions for your account and revoke untrusted devices"
          dividedHeader
          actions={
            otherSessionsCount > 0 ? (
              <button
                type="button"
                onClick={async () => {
                  const res = await adminApi.revokeOtherSessions(accessToken);
                  onSessionsChange(activeSessions.filter((s) => s.isCurrent));
                  setBanner(
                    `Logged out ${res.revokedCount} other device session(s).`,
                  );
                }}
                className="h-8 rounded-lg border border-rose-200 bg-rose-50/70 px-3 text-xs font-semibold text-[#B91C1C] transition hover:bg-rose-100"
              >
                Log out other devices ({otherSessionsCount})
              </button>
            ) : undefined
          }
        >
          {activeSessions.length === 0 ? (
            <EmptyState
              title="No active device sessions"
              description="Active web and mobile sessions will appear here after sign-in."
            />
          ) : (
            <div className="divide-y divide-[#E8E8E4] overflow-hidden rounded-xl border border-[#E8E8E4]">
              {activeSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-4 bg-white px-4 py-3.5 text-xs transition hover:bg-[#F7F7F5]/60"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#111315]">
                        {s.deviceLabel}
                      </span>
                      {s.isCurrent ? (
                        <Badge tone="success" dot pulse>
                          This device
                        </Badge>
                      ) : (
                        <Badge tone="neutral" dot>
                          Active
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-[#5C626B] tabular-nums">
                      IP: <span className="font-mono">{s.ipAddress ?? 'Local'}</span> ·
                      Signed in {new Date(s.createdAt).toLocaleString()} · Expires{' '}
                      {new Date(s.expiresAt).toLocaleDateString()}
                    </p>
                    {s.userAgent && (
                      <p className="truncate font-mono text-[10.5px] text-[#8C939D]">
                        {s.userAgent}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {s.isCurrent ? (
                      <span className="text-[11px] font-medium text-[#8C939D]">
                        Current session
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminApi.revokeSession(accessToken, s.id);
                          onSessionsChange(
                            activeSessions.filter((row) => row.id !== s.id),
                          );
                          setBanner(`Logged out ${s.deviceLabel}.`);
                        }}
                        className="h-8 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-[#B91C1C] transition hover:bg-rose-50"
                      >
                        Revoke session
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}
