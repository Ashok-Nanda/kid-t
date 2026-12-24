'use client';

import React, { FormEvent, useState } from 'react';
import {
  hasPermission,
  Permission,
  type AuthenticatedPrincipal,
} from '@kid-t/shared';
import {
  adminApi,
  type AuditEventRecord,
  type OrganizationSummary,
} from '@/lib/api-client';
import {
  BellIcon,
  ExternalLinkIcon,
  PlugIcon,
  SettingsIcon,
  ShieldIcon,
} from '@/components/Icons';
import { StatusBadge } from '@/components/TablePrimitives';

type SettingsTab = 'general' | 'sessions' | 'audit' | 'apps';

export function PanelSettingsView({
  accessToken,
  principal,
  organization,
  auditEvents,
  activeSessions,
  onOrganizationUpdated,
  onSessionsChange,
  setBanner,
  setError,
}: {
  accessToken: string;
  principal: AuthenticatedPrincipal;
  organization: OrganizationSummary | null;
  auditEvents: AuditEventRecord[];
  activeSessions: Array<{
    id: string;
    deviceLabel: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    expiresAt: string;
    isCurrent: boolean;
  }>;
  onOrganizationUpdated: (org: OrganizationSummary) => void;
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
  const canManageOrg = hasPermission(principal.role, Permission.ORG_MANAGE);
  const canReadAudit = hasPermission(principal.role, Permission.AUDIT_READ);

  const [tab, setTab] = useState<SettingsTab>(canManageOrg ? 'general' : 'sessions');
  const [orgName, setOrgName] = useState(organization?.name ?? '');
  const [orgTimezone, setOrgTimezone] = useState(
    organization?.timezone ?? 'Asia/Kolkata',
  );
  const [saving, setSaving] = useState(false);

  async function handleSaveOrg(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await adminApi.updateOrganization(accessToken, {
        name: orgName.trim(),
        timezone: orgTimezone.trim(),
      });
      onOrganizationUpdated(updated);
      setBanner('Organization settings saved to database.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update organization.',
      );
    } finally {
      setSaving(false);
    }
  }

  const tabs: Array<{
    key: SettingsTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { key: 'general', label: 'Organization', Icon: SettingsIcon, visible: true },
    { key: 'sessions', label: 'Active Sessions', Icon: BellIcon, visible: true },
    { key: 'audit', label: 'Security & Audit', Icon: ShieldIcon, visible: canReadAudit },
    { key: 'apps', label: 'Connected Apps', Icon: PlugIcon, visible: true },
  ];

  const parentAppUrl =
    process.env.NEXT_PUBLIC_PARENT_APP_URL ?? 'http://127.0.0.1:8081';
  const driverAppUrl =
    process.env.NEXT_PUBLIC_DRIVER_APP_URL ?? 'http://127.0.0.1:8082';
  const apiDocsUrl =
    process.env.NEXT_PUBLIC_API_DOCS_URL ?? 'http://localhost:4000/api/docs';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-card lg:col-span-3">
        <nav className="space-y-1">
          {tabs
            .filter((t) => t.visible)
            .map(({ key, label, Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-[#F3E8FF] text-[#26043A]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
        </nav>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card lg:col-span-9">
        {tab === 'general' && (
          <form onSubmit={handleSaveOrg} className="max-w-xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Organization Settings
              </h2>
              <p className="text-xs text-slate-500">
                Role: <strong className="text-slate-700">{principal.role}</strong> ·{' '}
                {canManageOrg
                  ? 'Changes are persisted directly to PostgreSQL.'
                  : 'Read-only view for your role.'}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Operations Hub Name
              </label>
              <input
                type="text"
                disabled={!canManageOrg}
                value={orgName || organization?.name || ''}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Network Slug
              </label>
              <input
                type="text"
                disabled
                value={organization?.slug ?? ''}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Timezone
              </label>
              <select
                disabled={!canManageOrg}
                value={orgTimezone || organization?.timezone || 'Asia/Kolkata'}
                onChange={(e) => setOrgTimezone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none disabled:bg-slate-50"
              >
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="UTC">UTC</option>
              </select>
            </div>

            {canManageOrg && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}

            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Granted Role Permissions ({principal.permissions.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {principal.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-600"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </form>
        )}

        {tab === 'sessions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Logged-in Devices ({activeSessions.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Active sessions across mobile and web devices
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
                <p className="px-4 py-4 text-xs text-slate-400">
                  No active device sessions found.
                </p>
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
                          onSessionsChange(
                            activeSessions.filter((row) => row.id !== s.id),
                          );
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
        )}

        {tab === 'audit' && canReadAudit && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Security &amp; Audit Log ({auditEvents.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Immutable audit trail of parent, child, driver, and support actions
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                AES-256-GCM PII Protection Active
              </span>
            </div>

            <div className="max-h-96 overflow-y-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Resource</th>
                    <th className="px-4 py-2.5">Actor Role</th>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-4 py-2.5 text-right">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditEvents.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">
                        {e.action}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {e.resourceType}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
                        {e.actorRole ?? 'SYSTEM'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {new Date(e.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <StatusBadge value={e.outcome} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'apps' && (
          <div className="max-w-2xl space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Connected Apps &amp; Services
              </h2>
              <p className="text-xs text-slate-500">
                Direct links to the Parent App, Auto Driver App, and Operations API
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {[
                {
                  title: 'Kid T Parent App',
                  desc: 'Live auto tracking, pickup/drop alerts, and child ride status for parents.',
                  url: parentAppUrl,
                  badge: 'Parents',
                },
                {
                  title: 'Kid T Auto Driver App',
                  desc: 'Assigned auto rides, boarding checklists, and active-only GPS streaming.',
                  url: driverAppUrl,
                  badge: 'Auto Drivers',
                },
                {
                  title: 'Kid T API Swagger Docs',
                  desc: 'OpenAPI specification and interactive endpoint reference.',
                  url: apiDocsUrl,
                  badge: 'Backend API',
                },
              ].map((app) => (
                <a
                  key={app.title}
                  href={app.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-[#26043A] hover:bg-[#F3E8FF]/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                        {app.badge}
                      </span>
                      <ExternalLinkIcon className="h-4 w-4 text-slate-400 transition group-hover:text-[#26043A]" />
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-slate-900">
                      {app.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{app.desc}</p>
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-slate-400">
                    {app.url}
                  </p>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
