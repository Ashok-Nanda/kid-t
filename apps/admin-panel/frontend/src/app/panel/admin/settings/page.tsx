'use client';

import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { hasPermission, Permission } from '@kid-t/shared';
import { adminApi } from '@/lib/api-client';
import {
  ExternalLinkIcon,
  PlugIcon,
  SettingsIcon,
  ShieldIcon,
} from '@/components/Icons';
import {
  Badge,
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FilterBar,
  MetricStrip,
  SectionCard,
  StatCard,
  StatusBadge,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

type SettingsTab = 'general' | 'audit' | 'apps' | 'coins';

const AUDIT_PAGE_SIZE = 10;

export default function SettingsPage() {
  const {
    accessToken,
    principal,
    organization,
    auditEvents,
    setOrganization: onOrganizationUpdated,
    navigateTo,
    setBanner,
    setError,
  } = usePanel();

  const canManageOrg = principal
    ? hasPermission(principal.role, Permission.ORG_MANAGE)
    : false;
  const canReadAudit = principal
    ? hasPermission(principal.role, Permission.AUDIT_READ)
    : false;

  const [tab, setTab] = useState<SettingsTab>('general');
  const [orgName, setOrgName] = useState(organization?.name ?? '');
  const [orgTimezone, setOrgTimezone] = useState(
    organization?.timezone ?? 'Asia/Kolkata',
  );
  const [saving, setSaving] = useState(false);
  const [coinEnabled, setCoinEnabled] = useState(false);
  const [coinReward, setCoinReward] = useState('0');
  const [coinLoading, setCoinLoading] = useState(false);
  const [coinSaving, setCoinSaving] = useState(false);
  const [coinVersion, setCoinVersion] = useState(0);

  // Audit Log filters & pagination
  const [auditSearch, setAuditSearch] = useState('');
  const [auditOutcome, setAuditOutcome] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);

  useEffect(() => {
    if (!organization) return;
    setOrgName(organization.name);
    setOrgTimezone(organization.timezone || 'Asia/Kolkata');
  }, [organization]);

  useEffect(() => {
    if (tab !== 'coins' || !accessToken) return;
    let active = true;
    setCoinLoading(true);
    adminApi
      .getDriverCoinSettings(accessToken)
      .then((settings) => {
        if (!active) return;
        setCoinEnabled(settings.isEnabled);
        setCoinReward(String(settings.coinsPer30DayCycle));
        setCoinVersion(settings.version);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load driver coin settings.');
        }
      })
      .finally(() => {
        if (active) setCoinLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, tab, setError]);

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditEvents.filter((evt) => {
      if (auditOutcome !== 'ALL' && evt.outcome !== auditOutcome) {
        return false;
      }
      if (
        q &&
        !evt.action.toLowerCase().includes(q) &&
        !evt.resourceType.toLowerCase().includes(q) &&
        !(evt.actorRole ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditEvents, auditOutcome, auditSearch]);

  async function handleSaveOrg(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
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

  async function handleSaveDriverCoinSettings() {
    if (!accessToken) return;
    const reward = Number(coinReward);
    if (!Number.isInteger(reward) || reward < 0) {
      setError('Enter a valid whole-number coin reward.');
      return;
    }
    if (coinEnabled && reward < 1) {
      setError('Set a positive 30-day coin reward before enabling driver coin payments.');
      return;
    }
    setCoinSaving(true);
    setError(null);
    try {
      const updated = await adminApi.updateDriverCoinSettings(accessToken, {
        isEnabled: coinEnabled,
        coinsPer30DayCycle: reward,
      });
      setCoinEnabled(updated.isEnabled);
      setCoinReward(String(updated.coinsPer30DayCycle));
      setCoinVersion(updated.version);
      setBanner(
        updated.isEnabled
          ? 'Driver coin payments enabled for new assignments.'
          : 'Driver coin payments disabled for new assignments.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save driver coin settings.');
    } finally {
      setCoinSaving(false);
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

  const parentAppUrl =
    process.env.NEXT_PUBLIC_PARENT_APP_URL ?? 'http://127.0.0.1:8081';
  const driverAppUrl =
    process.env.NEXT_PUBLIC_DRIVER_APP_URL ?? 'http://127.0.0.1:8082';
  const apiDocsUrl =
    process.env.NEXT_PUBLIC_API_DOCS_URL ?? 'http://localhost:4000/api/docs';

  if (!accessToken || !principal) return null;

  const navItems: Array<{
    key: SettingsTab;
    label: string;
    desc: string;
    Icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    {
      key: 'general',
      label: 'Organization',
      desc: 'Hub identity, timezone & permissions',
      Icon: SettingsIcon,
      visible: true,
    },
    {
      key: 'coins',
      label: 'Driver Coins & Wallet',
      desc: 'Earning eligibility for new driver assignments',
      Icon: SettingsIcon,
      visible: canManageOrg,
    },
    {
      key: 'audit',
      label: 'Security & Audit',
      desc: `${auditEvents.length} recorded events`,
      Icon: ShieldIcon,
      visible: canReadAudit,
    },
    {
      key: 'apps',
      label: 'Connected Apps',
      desc: 'Parent, Driver & API surfaces',
      Icon: PlugIcon,
      visible: true,
    },
  ];

  const visibleTabs = navItems.filter((t) => t.visible);

  return (
    <div className="space-y-6">
      <MetricStrip columns={3}>
        <StatCard
          label="Organization Hub"
          value={organization?.name ?? 'Kid T Network'}
          hint={`Timezone: ${organization?.timezone ?? 'Asia/Kolkata'} · Slug: ${organization?.slug ?? '—'}`}
          tone="plum"
          icon={<SettingsIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Role Permissions"
          value={principal.permissions.length}
          hint={`Active role: ${principal.role.replace(/_/g, ' ')}`}
          tone="emerald"
          icon={<ShieldIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Security & Audit Events"
          value={canReadAudit ? auditEvents.length : 'Restricted'}
          hint="Device sessions moved to Profile & 2FA"
          tone="default"
          onClick={() => navigateTo('profile')}
          delta="Sessions → Profile"
        />
      </MetricStrip>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation Column */}
        <div className="lg:col-span-3">
          <SectionCard title="Workspace Settings" dividedHeader>
            <nav className="space-y-1">
              {visibleTabs.map(({ key, label, desc, Icon }) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-[#26043A]/20 bg-[#F4EEF8]/70 text-[#111315]'
                        : 'border-transparent bg-white text-[#5C626B] hover:bg-[#F7F7F5] hover:text-[#111315]'
                    }`}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? 'text-[#26043A]' : 'text-[#8C939D]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{label}</p>
                      <p className="truncate text-[10.5px] text-[#8C939D]">
                        {desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/70 p-3 text-[11px] text-[#5C626B]">
              <p className="font-semibold text-[#111315]">
                Looking for Active Sessions?
              </p>
              <p className="mt-0.5">
                Device sessions are now managed alongside 2FA on your Profile page.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('profile')}
                className="mt-2 font-semibold text-[#26043A] hover:underline"
              >
                Open Profile &amp; Sessions →
              </button>
            </div>
          </SectionCard>
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-9">
          {tab === 'general' && (
            <SectionCard
              title="Organization Configuration"
              subtitle={
                canManageOrg
                  ? 'Manage network display name and operational timezone in PostgreSQL.'
                  : 'Read-only configuration view for your role.'
              }
              badge={
                <Badge tone={canManageOrg ? 'brand' : 'neutral'} dot>
                  {principal.role.replace(/_/g, ' ')}
                </Badge>
              }
              dividedHeader
            >
              <form onSubmit={handleSaveOrg} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                      Operations Hub Name
                    </label>
                    <input
                      type="text"
                      disabled={!canManageOrg}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none disabled:bg-[#F7F7F5]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                      Timezone
                    </label>
                    <select
                      disabled={!canManageOrg}
                      value={orgTimezone}
                      onChange={(e) => setOrgTimezone(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none disabled:bg-[#F7F7F5]"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                      Network Slug
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        disabled
                        value={organization?.slug ?? ''}
                        className="h-9 flex-1 rounded-lg border border-[#E8E8E4] bg-[#F7F7F5] px-3 font-mono text-xs text-[#5C626B]"
                      />
                      {organization?.slug && (
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(organization.slug, 'Network slug')
                          }
                          className="h-9 rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F7F5]"
                        >
                          Copy
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {canManageOrg && (
                  <div className="flex justify-end border-t border-[#E8E8E4] pt-4">
                    <button
                      type="submit"
                      disabled={saving}
                      className="h-9 rounded-lg bg-[#26043A] px-5 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                )}

                <div className="border-t border-[#E8E8E4] pt-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#111315]">
                      Granted Role Permissions
                    </p>
                    <Badge tone="neutral">{principal.permissions.length}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {principal.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="rounded-md border border-[#E8E8E4] bg-[#F7F7F5] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#5C626B]"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              </form>
            </SectionCard>
          )}

          {tab === 'coins' && canManageOrg && (
            <SectionCard
              title="Driver Coins & Wallet Configuration"
              subtitle="Control whether newly accepted driver assignments can earn subscription coins."
              badge={<Badge tone={coinEnabled ? 'success' : 'neutral'} dot>{coinEnabled ? 'Payments ON' : 'Payments OFF'}</Badge>}
              dividedHeader
            >
              {coinLoading ? (
                <p className="py-8 text-center text-xs text-[#8C939D]">Loading driver coin settings...</p>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/70 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#111315]">Pay Drivers for New Assignments</p>
                        <p className="mt-1 max-w-xl text-xs leading-5 text-[#5C626B]">
                          ON: new driver assignments can earn coins. OFF: assignments accepted after saving this setting will not earn coins.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={coinEnabled}
                        disabled={coinSaving}
                        onClick={() => setCoinEnabled((value) => !value)}
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${coinEnabled ? 'bg-[#16834A]' : 'bg-[#A8ADB4]'} disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${coinEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                  </div>

                  <div className="max-w-sm">
                    <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                      Reward for a complete 30-day subscription cycle
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={coinReward}
                      onChange={(event) => setCoinReward(event.target.value)}
                      disabled={coinSaving}
                      className="h-10 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-sm text-[#111315] focus:border-[#26043A] focus:outline-none disabled:bg-[#F7F7F5]"
                    />
                    <p className="mt-1.5 text-[11px] text-[#8C939D]">
                      1 coin = 1 paise. Example: 1,100 coins = ₹11.00. Use 0 to keep earning disabled until a reward is configured.
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E8E8E4] p-3 text-xs text-[#5C626B]">
                    <p className="font-semibold text-[#111315]">Assignment snapshot rule</p>
                    <p className="mt-1 leading-5">
                      The ON/OFF state is saved when a driver accepts a child assignment. Later changes affect only new assignments. Existing assignment eligibility and coins already credited are not changed.
                    </p>
                    <p className="mt-2 text-[10px] text-[#8C939D]">Configuration version: {coinVersion}</p>
                  </div>

                  <div className="flex justify-end border-t border-[#E8E8E4] pt-4">
                    <button
                      type="button"
                      onClick={() => void handleSaveDriverCoinSettings()}
                      disabled={coinSaving || (coinEnabled && Number(coinReward) < 1)}
                      className="h-9 rounded-lg bg-[#26043A] px-5 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {coinSaving ? 'Saving...' : 'Save Driver Coin Settings'}
                    </button>
                  </div>
                </div>
              )}
            </SectionCard>
          )}

          {tab === 'audit' && canReadAudit && (
            <SectionCard
              title="Security & Audit Log"
              badge={<Badge tone="neutral">{filteredAudit.length}</Badge>}
              subtitle="Immutable audit trail across parent, child, driver, billing, and support actions"
              dividedHeader
              actions={
                <div className="flex items-center gap-2">
                  <Badge tone="success" dot>
                    AES-256-GCM Active
                  </Badge>
                  <ExportButton
                    disabled={filteredAudit.length === 0}
                    onExport={() =>
                      exportRowsToCsv(
                        'kid-t-audit-log',
                        ['Action', 'Resource', 'Actor Role', 'Outcome', 'Timestamp'],
                        filteredAudit.map((e) => [
                          e.action,
                          e.resourceType,
                          e.actorRole ?? 'SYSTEM',
                          e.outcome,
                          new Date(e.createdAt).toISOString(),
                        ]),
                      )
                    }
                  />
                </div>
              }
            >
              <FilterBar
                searchValue={auditSearch}
                onSearchChange={(v) => {
                  setAuditSearch(v);
                  setAuditPage(1);
                }}
                searchPlaceholder="Search action, resource, or actor role..."
                filters={[
                  {
                    label: 'Outcome',
                    value: auditOutcome,
                    onChange: (v) => {
                      setAuditOutcome(v);
                      setAuditPage(1);
                    },
                    options: [
                      { label: 'All Outcomes', value: 'ALL' },
                      { label: 'Success', value: 'SUCCESS' },
                      { label: 'Failed / Denied', value: 'FAILURE' },
                    ],
                  },
                ]}
              />

              <DataTable
                rows={filteredAudit.slice(
                  (auditPage - 1) * AUDIT_PAGE_SIZE,
                  auditPage * AUDIT_PAGE_SIZE,
                )}
                rowKey={(e) => e.id}
                emptyMessage="No audit events match your filters."
                pagination={{
                  totalItems: filteredAudit.length,
                  page: auditPage,
                  pageSize: AUDIT_PAGE_SIZE,
                  onPageChange: setAuditPage,
                }}
                columns={[
                  {
                    key: 'action',
                    header: 'Action',
                    sortValue: (e) => e.action,
                    cellClassName: 'font-mono font-semibold text-[#111315]',
                    render: (e) => e.action,
                  },
                  {
                    key: 'resource',
                    header: 'Resource',
                    sortValue: (e) => e.resourceType,
                    cellClassName: 'text-[#5C626B]',
                    render: (e) => e.resourceType,
                  },
                  {
                    key: 'actor',
                    header: 'Actor Role',
                    sortValue: (e) => e.actorRole ?? 'SYSTEM',
                    cellClassName: 'text-[#5C626B]',
                    render: (e) => e.actorRole ?? 'SYSTEM',
                  },
                  {
                    key: 'time',
                    header: 'Time',
                    sortValue: (e) => new Date(e.createdAt).getTime(),
                    cellClassName: 'text-[#8C939D]',
                    render: (e) => new Date(e.createdAt).toLocaleString(),
                  },
                  {
                    key: 'outcome',
                    header: 'Outcome',
                    align: 'right',
                    sortValue: (e) => e.outcome,
                    render: (e) => <StatusBadge value={e.outcome} />,
                  },
                ]}
              />
            </SectionCard>
          )}

          {tab === 'apps' && (
            <SectionCard
              title="Connected Apps & Services"
              subtitle="Open or copy endpoints for the Parent App, Auto Driver App, and Operations API"
              dividedHeader
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    title: 'Kid T Parent App',
                    desc: 'Live auto tracking, pickup/drop alerts, and subscriptions for parents.',
                    url: parentAppUrl,
                    badge: 'Parents',
                    tone: 'success' as const,
                  },
                  {
                    title: 'Kid T Driver App',
                    desc: 'Assigned auto rides, student ID scan checks, and active-only GPS.',
                    url: driverAppUrl,
                    badge: 'Auto Drivers',
                    tone: 'brand' as const,
                  },
                  {
                    title: 'API Swagger Docs',
                    desc: 'OpenAPI specification and interactive endpoint reference.',
                    url: apiDocsUrl,
                    badge: 'Backend API',
                    tone: 'neutral' as const,
                  },
                ].map((app) => (
                  <div
                    key={app.title}
                    className="flex flex-col justify-between rounded-2xl border border-[#E8E8E4] bg-white p-4 transition hover:border-[#D0D0C8]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={app.tone} dot>
                          {app.badge}
                        </Badge>
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${app.title}`}
                          className="rounded-md p-1 text-[#8C939D] transition hover:bg-[#F7F7F5] hover:text-[#111315]"
                        >
                          <ExternalLinkIcon className="h-3.5 w-3.5" />
                        </a>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#111315]">
                        {app.title}
                      </p>
                      <p className="mt-1 text-xs text-[#5C626B]">{app.desc}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E8E8E4] pt-3">
                      <span className="truncate font-mono text-[10.5px] text-[#8C939D]">
                        {app.url}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText(app.url, app.title)}
                        className="shrink-0 rounded-md border border-[#E8E8E4] bg-[#F7F7F5] px-2 py-1 text-[10px] font-semibold text-[#111315] hover:bg-[#ECECE8]"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}
