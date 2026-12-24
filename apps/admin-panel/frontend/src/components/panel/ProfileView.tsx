'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { type AuthenticatedPrincipal } from '@kid-t/shared';
import { adminApi, type UserProfileRecord } from '@/lib/api-client';
import { AvatarBadge, StatusBadge } from '@/components/TablePrimitives';
import { ShieldIcon } from '@/components/Icons';

export function ProfileView({
  accessToken,
  principal,
  profile,
  activeSessions,
  onProfileUpdated,
  onSessionsChange,
  setBanner,
  setError,
}: {
  accessToken: string;
  principal: AuthenticatedPrincipal;
  profile: UserProfileRecord | null;
  activeSessions: Array<{
    id: string;
    deviceLabel: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    expiresAt: string;
    isCurrent: boolean;
  }>;
  onProfileUpdated: (p: UserProfileRecord) => void;
  onSessionsChange: (
    next: Array<{
      id: string;
      deviceLabel: string;
      userAgent: string | null;
      ipAddress: string | null;
      createdAt: string;
      expiresAt: string;
      isCurrent: boolean;
    }>,
  ) => void;
  setBanner: (msg: string | null) => void;
  setError: (msg: string | null) => void;
}) {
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
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStartTwoFactorSetup() {
    setTfaBusy(true);
    setError(null);
    setBackupCodes(null);
    try {
      const data = await adminApi.setupTwoFactor(accessToken);
      setSetupData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not initiate 2FA setup.');
    } finally {
      setTfaBusy(false);
    }
  }

  async function handleVerifyTwoFactor(e: FormEvent) {
    e.preventDefault();
    setTfaBusy(true);
    setError(null);
    try {
      const res = await adminApi.verifySetupTwoFactor(accessToken, verifyCode.trim());
      setBackupCodes(res.backupCodes);
      setSetupData(null);
      setVerifyCode('');
      const refreshed = await adminApi.getProfile(accessToken);
      onProfileUpdated(refreshed);
      setBanner('Two-Factor Authentication (2FA) is now ENABLED.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid 2FA verification code.');
    } finally {
      setTfaBusy(false);
    }
  }

  async function handleDisableTwoFactor(e: FormEvent) {
    e.preventDefault();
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

  return (
    <div className="space-y-6">
      {/* Profile Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="flex items-center gap-4">
          <AvatarBadge name={profile?.displayName ?? principal.role} size="md" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#26043A]">
                {profile?.displayName ?? 'Staff Account'}
              </h2>
              <StatusBadge value={principal.role} />
            </div>
            <p className="text-xs text-slate-500">
              {profile?.email ?? 'Encrypted email'} ·{' '}
              {profile?.organization?.name ?? 'Kid T Network'}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Last login:{' '}
              {profile?.lastLoginAt
                ? new Date(profile.lastLoginAt).toLocaleString()
                : 'Current session'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">2FA Status:</span>
          <StatusBadge value={profile?.twoFactorEnabled ? 'VERIFIED' : 'PENDING'} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Settings Form */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card lg:col-span-6"
        >
          <div>
            <h3 className="text-base font-bold text-slate-900">Profile Settings</h3>
            <p className="text-xs text-slate-500">
              Update your display name, encrypted contact number, language, and password
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Display Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Mobile Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919000000001"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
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

          <div className="border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Change Password (optional)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-full bg-[#26043A] px-5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954] disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Two-Factor Authentication (TOTP) Card */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card lg:col-span-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ShieldIcon className="h-5 w-5 text-[#059669]" />
                <span>Two-Factor Authentication (2FA)</span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Protect your Admin/Support login with an RFC 6238 Authenticator App (Google Authenticator, Authy, 1Password).
              </p>
            </div>
          </div>

          {profile?.twoFactorEnabled ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                <p className="font-bold">Two-Factor Authentication is Active</p>
                <p className="mt-1">
                  Enabled on{' '}
                  {profile.twoFactorEnabledAt
                    ? new Date(profile.twoFactorEnabledAt).toLocaleString()
                    : 'this account'}
                  . Every sign-in requires your 6-digit authenticator code or a single-use backup code.
                </p>
              </div>

              {backupCodes && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-bold">Save Your Single-Use Backup Recovery Codes</p>
                  <p className="mt-0.5 text-[11px]">
                    Store these safely; they are shown once and each can be used if you lose your authenticator device.
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono font-bold sm:grid-cols-3">
                    {backupCodes.map((c) => (
                      <span
                        key={c}
                        className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-center"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleDisableTwoFactor} className="space-y-2.5 border-t border-slate-100 pt-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Disable 2FA (requires current 6-digit TOTP or backup code)
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value)}
                    placeholder="Enter 6-digit code or XXXX-XXXX"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                  />
                  <button
                    type="submit"
                    disabled={tfaBusy}
                    className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    Disable 2FA
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {!setupData ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
                  <p>
                    2FA is currently <strong>disabled</strong> for your account. Enable it to require a 6-digit authenticator verification step on every login.
                  </p>
                  <button
                    type="button"
                    disabled={tfaBusy}
                    onClick={handleStartTwoFactorSetup}
                    className="mt-3 rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
                  >
                    {tfaBusy ? 'Generating Secret...' : 'Set Up Two-Factor Authentication'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleVerifyTwoFactor} className="space-y-3 rounded-xl border border-purple-200 bg-[#FAF7FD] p-4 text-xs">
                  <p className="font-bold text-[#26043A]">
                    Step 1: Add Secret Key to Your Authenticator App
                  </p>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs">
                    <p className="text-[10px] font-sans font-semibold text-slate-400">
                      SECRET KEY (BASE32)
                    </p>
                    <p className="mt-0.5 select-all font-bold tracking-wider text-slate-900">
                      {setupData.secret}
                    </p>
                    <p className="mt-2 text-[10px] font-sans font-semibold text-slate-400">
                      OTPAUTH URI
                    </p>
                    <p className="mt-0.5 break-all select-all text-[11px] text-slate-600">
                      {setupData.otpauthUri}
                    </p>
                  </div>
                  <p className="font-bold text-[#26043A]">
                    Step 2: Enter the 6-digit code shown in your app
                  </p>
                  <div className="flex gap-2">
                    <input
                      required
                      maxLength={6}
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="123456"
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    />
                    <button
                      type="submit"
                      disabled={tfaBusy}
                      className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#380954]"
                    >
                      Verify &amp; Enable
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Active Device Sessions */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Active Device Sessions ({activeSessions.length})
            </h3>
            <p className="text-xs text-slate-500">
              Manage active web and mobile sessions for your account
            </p>
          </div>
          {activeSessions.some((s) => !s.isCurrent) && (
            <button
              type="button"
              onClick={async () => {
                const res = await adminApi.revokeOtherSessions(accessToken);
                onSessionsChange(activeSessions.filter((s) => s.isCurrent));
                setBanner(`Logged out ${res.revokedCount} other device(s).`);
              }}
              className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              Log out other devices
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
          {activeSessions.length === 0 ? (
            <p className="px-4 py-4 text-xs text-slate-400">No active sessions.</p>
          ) : (
            activeSessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-800">
                    {s.deviceLabel}
                    {s.isCurrent && (
                      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        This device
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    IP: {s.ipAddress ?? 'Local'} · Signed in{' '}
                    {new Date(s.createdAt).toLocaleString()}
                  </p>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.revokeSession(accessToken, s.id);
                      onSessionsChange(activeSessions.filter((row) => row.id !== s.id));
                      setBanner(`Logged out ${s.deviceLabel}.`);
                    }}
                    className="rounded-full border border-rose-200 px-3 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Log out
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
