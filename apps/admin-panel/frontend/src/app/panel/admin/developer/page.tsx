'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  IntegrationCategory,
  IntegrationMode,
  type IntegrationTemplateItem,
} from '@kid-t/shared';
import { developerApi } from '@/lib/api-client';
import {
  CheckCircleIcon,
  CodeIcon,
  EyeIcon,
  PlusIcon,
  ShieldIcon,
} from '@/components/Icons';
import {
  Badge,
  MetricStrip,
  SearchInput,
  SectionCard,
  StatCard,
  StatusBadge,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

const SECRET_LABELS: Record<string, string> = {
  secretKey: 'Secret Key / API Secret',
  webhookSecret: 'Payment Webhook Secret',
  authKey: 'Auth Key / Token',
  accountSid: 'Account SID / Secondary Key',
  apiKey: 'Mail Provider API Key',
  smtpPassword: 'SMTP Password',
  privateKey: 'Firebase Service Account Private Key',
  webApiKey: 'Firebase Web / Server API Key',
  serverApiKey: 'Maps Server Geocoding API Key',
  accessKeyId: 'Storage Access Key ID',
  secretAccessKey: 'Storage Secret Access Key',
  signingSecret: 'Webhook HMAC Signing Secret',
};

const CATEGORY_TABS: Array<{ key: IntegrationCategory; label: string }> = [
  { key: IntegrationCategory.PAYMENT, label: 'Payment' },
  { key: IntegrationCategory.SMS, label: 'SMS & OTP' },
  { key: IntegrationCategory.EMAIL, label: 'Email / Mail' },
  { key: IntegrationCategory.FIREBASE, label: 'Firebase & Push' },
  { key: IntegrationCategory.MAPS, label: 'Maps & GPS' },
  { key: IntegrationCategory.STORAGE, label: 'Object Storage' },
  { key: IntegrationCategory.WEBHOOKS, label: 'Webhooks' },
  { key: IntegrationCategory.PLATFORM, label: 'Platform & Others' },
];

const TEMPLATE_VARIABLES = [
  '{{otp}}',
  '{{childCode}}',
  '{{stopName}}',
  '{{etaMinutes}}',
];

type EditorSubTab = 'config' | 'templates' | 'secrets';

export default function DeveloperPage() {
  const {
    accessToken,
    principal,
    devOverview: overview,
    devIntegrations: integrations,
    reloadAll: onRefreshDeveloper,
    setBanner,
    setError,
  } = usePanel();

  const [selectedCategory, setSelectedCategory] = useState<IntegrationCategory>(
    IntegrationCategory.PAYMENT,
  );
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [sidebarStatusFilter, setSidebarStatusFilter] = useState<
    'ALL' | 'ENABLED' | 'DISABLED'
  >('ALL');
  const [editorTab, setEditorTab] = useState<EditorSubTab>('config');

  const activeIntegration =
    integrations.find((i) => i.category === selectedCategory) ??
    integrations[0] ??
    null;

  const [provider, setProvider] = useState('');
  const [mode, setMode] = useState<IntegrationMode>('SANDBOX');
  const [isEnabled, setIsEnabled] = useState(false);
  const [configDraft, setConfigDraft] = useState<Record<string, unknown>>({});
  const [secretDrafts, setSecretDrafts] = useState<Record<string, string>>({});
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [clearSecretKeys, setClearSecretKeys] = useState<string[]>([]);
  const [pingTarget, setPingTarget] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [templatePreview, setTemplatePreview] = useState<{
    id: string;
    renderedSubject?: string;
    renderedBody: string;
  } | null>(null);

  useEffect(() => {
    if (!activeIntegration) return;
    setProvider(activeIntegration.provider);
    setMode(activeIntegration.mode);
    setIsEnabled(activeIntegration.isEnabled);
    setConfigDraft({ ...(activeIntegration.config ?? {}) });
    setSecretDrafts({});
    setRevealedSecrets({});
    setClearSecretKeys([]);
    setPingTarget(false);
    setTemplatePreview(null);
    setEditorTab('config');
  }, [activeIntegration]);

  const filteredCategories = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return CATEGORY_TABS.filter(({ key, label }) => {
      const row = integrations.find((i) => i.category === key);
      if (sidebarStatusFilter === 'ENABLED' && !row?.isEnabled) return false;
      if (sidebarStatusFilter === 'DISABLED' && row?.isEnabled) return false;
      if (
        q &&
        !label.toLowerCase().includes(q) &&
        !(row?.provider ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [integrations, sidebarSearch, sidebarStatusFilter]);

  function setConfigField(key: string, value: unknown) {
    setConfigDraft((prev) => ({ ...prev, [key]: value }));
  }

  const templatesList: IntegrationTemplateItem[] = Array.isArray(
    configDraft.templates,
  )
    ? (configDraft.templates as IntegrationTemplateItem[])
    : [];

  const hasTemplates = Array.isArray(configDraft.templates);
  const hasSecrets = (activeIntegration?.secretKeys.length ?? 0) > 0;

  function updateTemplateItem(
    id: string,
    patch: Partial<IntegrationTemplateItem>,
  ) {
    const next = templatesList.map((t) =>
      t.id === id ? { ...t, ...patch } : t,
    );
    setConfigField('templates', next);
  }

  function addCustomTemplate() {
    if (!activeIntegration) return;
    const next: IntegrationTemplateItem = {
      id: `tpl-custom-${Date.now()}`,
      key: `CUSTOM_${templatesList.length + 1}`,
      name: 'New Custom Template',
      channel: activeIntegration.category,
      subject:
        activeIntegration.category === IntegrationCategory.EMAIL ||
        activeIntegration.category === IntegrationCategory.FIREBASE ||
        activeIntegration.category === IntegrationCategory.PAYMENT
          ? 'Kid T Notification'
          : undefined,
      templateId:
        activeIntegration.category === IntegrationCategory.SMS ? '' : undefined,
      body: 'Message for {{childCode}} at {{stopName}}.',
      enabled: true,
    };
    setConfigField('templates', [...templatesList, next]);
  }

  function removeTemplateItem(id: string) {
    setConfigField(
      'templates',
      templatesList.filter((t) => t.id !== id),
    );
  }

  async function handlePreviewTemplate(tpl: IntegrationTemplateItem) {
    if (!activeIntegration || !accessToken) return;
    setError(null);
    try {
      const rendered = await developerApi.previewTemplate(
        accessToken,
        activeIntegration.category,
        { body: tpl.body, subject: tpl.subject },
      );
      setTemplatePreview({ id: tpl.id, ...rendered });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.');
    }
  }

  async function handleSave() {
    if (!activeIntegration || !accessToken) return;
    setSaving(true);
    setError(null);
    try {
      await developerApi.upsertIntegration(
        accessToken,
        activeIntegration.category,
        {
          provider,
          mode,
          isEnabled,
          config: configDraft,
          secrets: secretDrafts,
          clearSecretKeys,
        },
      );
      setSecretDrafts({});
      setClearSecretKeys([]);
      setBanner(
        `${activeIntegration.title} saved (secrets encrypted with AES-256-GCM).`,
      );
      await onRefreshDeveloper();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save integration.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!activeIntegration || !accessToken) return;
    setTesting(true);
    setError(null);
    try {
      const res = await developerApi.testIntegration(
        accessToken,
        activeIntegration.category,
        pingTarget,
      );
      if (res.status === 'PASSED') {
        setBanner(`${activeIntegration.title} check PASSED: ${res.message}`);
      } else {
        setError(`${activeIntegration.title} check FAILED: ${res.message}`);
      }
      await onRefreshDeveloper();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Integration test failed.',
      );
    } finally {
      setTesting(false);
    }
  }

  if (!accessToken || !principal) return null;

  const runtime = overview?.runtime;
  const configEntries = Object.entries(configDraft).filter(
    ([fieldKey]) => fieldKey !== 'templates',
  );

  const subTabs: Array<{ key: EditorSubTab; label: string; count?: number }> = [
    { key: 'config', label: 'Configuration', count: configEntries.length },
    ...(hasTemplates
      ? [{ key: 'templates' as const, label: 'Templates', count: templatesList.length }]
      : []),
    ...(hasSecrets
      ? [
          {
            key: 'secrets' as const,
            label: 'Vault & Credentials',
            count: activeIntegration?.secretKeys.length ?? 0,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Live Runtime Diagnostics Strip */}
      <MetricStrip columns={4}>
        <StatCard
          label="Database & Redis"
          value={
            runtime?.databaseConnected && runtime?.redisConnected
              ? 'Healthy'
              : 'Degraded'
          }
          delta={runtime?.databaseConnected ? 'Postgres OK' : 'Offline'}
          hint={`Postgres ${runtime?.databaseConnected ? 'connected' : 'offline'} · Redis ${runtime?.redisConnected ? 'connected' : 'offline'}`}
          tone={runtime?.databaseConnected ? 'emerald' : 'rose'}
          icon={<CheckCircleIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Security & Vault"
          value={runtime?.fieldEncryptionActive ? 'AES-256-GCM' : 'Unsealed'}
          delta={runtime?.jwtConfigured ? 'JWT OK' : 'Pending'}
          hint={`Secret Vault active · Role: ${principal.role}`}
          tone={runtime?.fieldEncryptionActive ? 'plum' : 'rose'}
          icon={<ShieldIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Active Integrations"
          value={`${overview?.integrationsSummary.enabledCount ?? 0} / ${overview?.integrationsSummary.totalCategories ?? 8}`}
          hint={`${overview?.integrationsSummary.configuredCount ?? 0} persisted in PostgreSQL`}
          tone="emerald"
          icon={<CodeIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Runtime Environment"
          value={runtime?.nodeEnv ?? 'development'}
          delta={runtime?.nodeVersion ?? 'node'}
          hint={`Debug OTP: ${runtime?.debugOtpEnabled ? 'Enabled (non-prod)' : 'Disabled'}`}
          tone="default"
        />
      </MetricStrip>

      {/* Integration Selector + Editor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation List */}
        <div className="lg:col-span-4">
          <SectionCard
            title="Integrations"
            badge={<Badge tone="neutral">{CATEGORY_TABS.length}</Badge>}
            dividedHeader
          >
            <div className="space-y-3">
              <SearchInput
                value={sidebarSearch}
                onChange={setSidebarSearch}
                placeholder="Filter integration or provider..."
                className="max-w-none"
              />

              <Tabs
                activeTab={sidebarStatusFilter}
                onChange={setSidebarStatusFilter}
                className="w-full justify-between"
                tabs={[
                  { key: 'ALL', label: 'All', count: integrations.length },
                  {
                    key: 'ENABLED',
                    label: 'Enabled',
                    count: integrations.filter((i) => i.isEnabled).length,
                  },
                  {
                    key: 'DISABLED',
                    label: 'Off',
                    count: integrations.filter((i) => !i.isEnabled).length,
                  },
                ]}
              />

              <div className="divide-y divide-[#E8E8E4] overflow-hidden rounded-xl border border-[#E8E8E4]">
                {filteredCategories.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8C939D]">
                    No integrations match filter.
                  </p>
                ) : (
                  filteredCategories.map(({ key, label }) => {
                    const row = integrations.find((i) => i.category === key);
                    const selected = activeIntegration?.category === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedCategory(key)}
                        className={`flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left transition ${
                          selected
                            ? 'bg-[#F4EEF8]/60 text-[#111315]'
                            : 'bg-white text-[#5C626B] hover:bg-[#F7F7F5] hover:text-[#111315]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {selected && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#26043A]" />
                            )}
                            <p className="truncate text-xs font-semibold text-[#111315]">
                              {label}
                            </p>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[10.5px] text-[#8C939D]">
                            {row?.provider ?? key} · {row?.mode ?? 'SANDBOX'}
                          </p>
                        </div>
                        <StatusBadge
                          value={row?.isEnabled ? 'ACTIVE' : 'PENDING'}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Right Detail & Editor */}
        <div className="lg:col-span-8">
          <SectionCard>
            {!activeIntegration ? (
              <p className="py-12 text-center text-xs text-[#8C939D]">
                Loading developer integrations...
              </p>
            ) : (
              <div className="space-y-5">
                {/* Editor Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8E8E4] pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold tracking-tight text-[#111315]">
                        {activeIntegration.title}
                      </h2>
                      <StatusBadge value={isEnabled ? 'ACTIVE' : 'DRAFT'} />
                      <Badge tone={mode === 'LIVE' ? 'brand' : 'neutral'}>
                        {mode}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#5C626B]">
                      {activeIntegration.description}
                    </p>
                  </div>

                  {/* Clean Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    onClick={() => setIsEnabled((v) => !v)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      isEnabled
                        ? 'border-emerald-200 bg-emerald-50/70 text-[#15803D]'
                        : 'border-[#E8E8E4] bg-[#F7F7F5] text-[#5C626B]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-7 items-center rounded-full p-0.5 transition ${
                        isEnabled ? 'bg-[#16A34A]' : 'bg-[#D4D4CE]'
                      }`}
                    >
                      <span
                        className={`h-3 w-3 rounded-full bg-white transition-transform ${
                          isEnabled ? 'translate-x-3' : 'translate-x-0'
                        }`}
                      />
                    </span>
                    <span>{isEnabled ? 'Enabled' : 'Disabled'}</span>
                  </button>
                </div>

                {/* Provider & Mode Bar */}
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#5C626B]">
                      Active Provider
                    </label>
                    <select
                      value={provider}
                      onChange={(e) => setProvider(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs font-semibold text-[#111315] focus:border-[#26043A] focus:outline-none"
                    >
                      {activeIntegration.providers.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#5C626B]">
                      Environment Mode
                    </label>
                    <div className="grid h-9 grid-cols-2 gap-1 rounded-lg border border-[#E8E8E4] bg-white p-1">
                      {(['SANDBOX', 'LIVE'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMode(m)}
                          className={`rounded-md text-xs font-semibold transition ${
                            mode === m
                              ? 'bg-[#26043A] text-white'
                              : 'text-[#5C626B] hover:text-[#111315]'
                          }`}
                        >
                          {m === 'SANDBOX' ? 'Sandbox / Test' : 'Live / Prod'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Editor Sub-Navigation Tabs */}
                {subTabs.length > 1 && (
                  <Tabs
                    variant="underline"
                    tabs={subTabs}
                    activeTab={editorTab}
                    onChange={setEditorTab}
                  />
                )}

                {/* TAB 1: Configuration Fields */}
                {editorTab === 'config' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {configEntries.length === 0 ? (
                      <p className="col-span-2 rounded-xl border border-dashed border-[#E8E8E4] bg-[#F7F7F5]/60 py-8 text-center text-xs text-[#8C939D]">
                        No additional parameters for this category. Check the Vault &amp; Credentials tab.
                      </p>
                    ) : (
                      configEntries.map(([fieldKey, fieldVal]) => {
                        const isLockedGpsPolicy =
                          activeIntegration.category === IntegrationCategory.MAPS &&
                          fieldKey === 'enforceActiveRideOnlyGps';

                        if (typeof fieldVal === 'boolean') {
                          return (
                            <label
                              key={fieldKey}
                              className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 px-3.5 py-2.5 text-xs"
                            >
                              <div>
                                <span className="font-semibold text-[#111315]">
                                  {fieldKey}
                                </span>
                                {isLockedGpsPolicy && (
                                  <span className="ml-2 text-[10px] font-medium text-[#15803D]">
                                    (Locked policy)
                                  </span>
                                )}
                              </div>
                              <input
                                type="checkbox"
                                disabled={isLockedGpsPolicy}
                                checked={Boolean(fieldVal)}
                                onChange={(e) =>
                                  setConfigField(fieldKey, e.target.checked)
                                }
                                className="h-4 w-4 rounded border-[#E8E8E4] accent-[#26043A]"
                              />
                            </label>
                          );
                        }

                        if (Array.isArray(fieldVal)) {
                          return (
                            <div key={fieldKey} className="sm:col-span-2">
                              <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                                {fieldKey}{' '}
                                <span className="font-normal text-[#8C939D]">
                                  (comma-separated)
                                </span>
                              </label>
                              <input
                                type="text"
                                value={fieldVal.join(', ')}
                                onChange={(e) =>
                                  setConfigField(
                                    fieldKey,
                                    e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  )
                                }
                                className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 font-mono text-xs text-[#111315] focus:border-[#26043A] focus:outline-none"
                              />
                            </div>
                          );
                        }

                        if (typeof fieldVal === 'number') {
                          return (
                            <div key={fieldKey}>
                              <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                                {fieldKey}
                              </label>
                              <input
                                type="number"
                                step="any"
                                value={fieldVal}
                                onChange={(e) =>
                                  setConfigField(
                                    fieldKey,
                                    Number(e.target.value),
                                  )
                                }
                                className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] tabular-nums focus:border-[#26043A] focus:outline-none"
                              />
                            </div>
                          );
                        }

                        return (
                          <div key={fieldKey}>
                            <label className="mb-1.5 block text-xs font-semibold text-[#111315]">
                              {fieldKey}
                            </label>
                            <input
                              type="text"
                              value={String(fieldVal ?? '')}
                              onChange={(e) =>
                                setConfigField(fieldKey, e.target.value)
                              }
                              className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs text-[#111315] focus:border-[#26043A] focus:outline-none"
                            />
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* TAB 2: Templates Studio */}
                {editorTab === 'templates' && hasTemplates && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 p-3.5">
                      <div>
                        <p className="text-xs font-semibold text-[#111315]">
                          {activeIntegration.title} Templates ({templatesList.length})
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-[#5C626B]">
                          <span>Variables:</span>
                          {TEMPLATE_VARIABLES.map((v) => (
                            <code
                              key={v}
                              className="rounded border border-[#E8E8E4] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#26043A]"
                            >
                              {v}
                            </code>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={addCustomTemplate}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E8E8E4] bg-white px-3 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F7F5]"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                        <span>Add Template</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {templatesList.map((tpl) => (
                        <div
                          key={tpl.id}
                          className="space-y-3 rounded-xl border border-[#E8E8E4] bg-white p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={tpl.name}
                                onChange={(e) =>
                                  updateTemplateItem(tpl.id, {
                                    name: e.target.value,
                                  })
                                }
                                className="h-8 rounded-lg border border-[#E8E8E4] px-2.5 text-xs font-semibold text-[#111315] focus:border-[#26043A] focus:outline-none"
                              />
                              <input
                                type="text"
                                value={tpl.key}
                                onChange={(e) =>
                                  updateTemplateItem(tpl.id, {
                                    key: e.target.value.toUpperCase(),
                                  })
                                }
                                className="h-8 w-40 rounded-lg border border-[#E8E8E4] bg-[#F7F7F5] px-2.5 font-mono text-[11px] text-[#5C626B] focus:border-[#26043A] focus:outline-none"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#5C626B]">
                                <input
                                  type="checkbox"
                                  checked={tpl.enabled}
                                  onChange={(e) =>
                                    updateTemplateItem(tpl.id, {
                                      enabled: e.target.checked,
                                    })
                                  }
                                  className="rounded border-[#E8E8E4] accent-[#26043A]"
                                />
                                Enabled
                              </label>
                              <button
                                type="button"
                                onClick={() => void handlePreviewTemplate(tpl)}
                                className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-semibold text-[#15803D] transition hover:bg-emerald-100/70"
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => removeTemplateItem(tpl.id)}
                                className="rounded-lg border border-rose-200 bg-rose-50/60 px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] transition hover:bg-rose-100/70"
                              >
                                Remove
                              </button>
                            </div>
                          </div>

                          {tpl.templateId !== undefined && (
                            <input
                              type="text"
                              value={tpl.templateId}
                              onChange={(e) =>
                                updateTemplateItem(tpl.id, {
                                  templateId: e.target.value,
                                })
                              }
                              placeholder="DLT / Provider Template ID (optional)"
                              className="h-8 w-full rounded-lg border border-[#E8E8E4] px-2.5 font-mono text-[11px] focus:border-[#26043A] focus:outline-none"
                            />
                          )}

                          {tpl.subject !== undefined && (
                            <input
                              type="text"
                              value={tpl.subject}
                              onChange={(e) =>
                                updateTemplateItem(tpl.id, {
                                  subject: e.target.value,
                                })
                              }
                              placeholder="Subject / Push Notification Title"
                              className="h-8 w-full rounded-lg border border-[#E8E8E4] px-2.5 text-xs font-medium focus:border-[#26043A] focus:outline-none"
                            />
                          )}

                          <textarea
                            rows={2}
                            value={tpl.body}
                            onChange={(e) =>
                              updateTemplateItem(tpl.id, {
                                body: e.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-[#E8E8E4] px-2.5 py-2 font-mono text-[11px] text-[#111315] focus:border-[#26043A] focus:outline-none"
                          />

                          {templatePreview?.id === tpl.id && (
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-[11px] text-[#15803D]">
                              <p className="font-semibold">
                                Rendered Sample Preview
                              </p>
                              {templatePreview.renderedSubject && (
                                <p className="mt-1 font-medium text-[#111315]">
                                  Subject: {templatePreview.renderedSubject}
                                </p>
                              )}
                              <p className="mt-1 whitespace-pre-wrap font-mono text-[#111315]">
                                {templatePreview.renderedBody}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 3: Encrypted Vault & Credentials */}
                {editorTab === 'secrets' && hasSecrets && (
                  <div className="space-y-4 rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#111315]">
                          Encrypted Credentials (AES-256-GCM Vault)
                        </p>
                        <p className="text-[11px] text-[#5C626B]">
                          Leave fields blank to keep existing stored secrets untouched.
                        </p>
                      </div>
                      <Badge tone="brand" dot>
                        Encrypted at rest
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {activeIntegration.secretKeys.map((sKey) => {
                        const status = activeIntegration.secretStatus[sKey];
                        const markedClear = clearSecretKeys.includes(sKey);
                        const revealed = Boolean(revealedSecrets[sKey]);
                        return (
                          <div
                            key={sKey}
                            className="rounded-xl border border-[#E8E8E4] bg-white p-3"
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                              <label className="font-semibold text-[#111315]">
                                {SECRET_LABELS[sKey] ?? sKey}
                              </label>
                              {status?.configured && !markedClear && (
                                <span className="font-mono text-[10px] font-medium text-[#15803D]">
                                  Saved ({status.masked})
                                </span>
                              )}
                            </div>
                            <div className="flex gap-1.5">
                              <div className="relative flex-1">
                                <input
                                  type={revealed ? 'text' : 'password'}
                                  disabled={markedClear}
                                  value={secretDrafts[sKey] ?? ''}
                                  onChange={(e) =>
                                    setSecretDrafts((prev) => ({
                                      ...prev,
                                      [sKey]: e.target.value,
                                    }))
                                  }
                                  placeholder={
                                    status?.configured
                                      ? 'Enter new value to rotate...'
                                      : 'Enter secret...'
                                  }
                                  className="h-9 w-full rounded-lg border border-[#E8E8E4] bg-white pl-3 pr-8 font-mono text-xs text-[#111315] focus:border-[#26043A] focus:outline-none disabled:bg-[#F1F1EE]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedSecrets((prev) => ({
                                      ...prev,
                                      [sKey]: !prev[sKey],
                                    }))
                                  }
                                  aria-label={
                                    revealed ? 'Hide secret' : 'Show secret'
                                  }
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8C939D] hover:text-[#111315]"
                                >
                                  <EyeIcon className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              {status?.configured && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setClearSecretKeys((prev) =>
                                      prev.includes(sKey)
                                        ? prev.filter((k) => k !== sKey)
                                        : [...prev, sKey],
                                    )
                                  }
                                  className={`shrink-0 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                                    markedClear
                                      ? 'border-rose-200 bg-rose-50 text-[#B91C1C]'
                                      : 'border-[#E8E8E4] bg-white text-[#5C626B] hover:bg-[#F7F7F5]'
                                  }`}
                                >
                                  {markedClear ? 'Clearing' : 'Clear'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Last Test Result */}
                {activeIntegration.lastTestMessage && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      activeIntegration.lastTestStatus === 'PASSED'
                        ? 'border-emerald-200 bg-emerald-50/70 text-[#15803D]'
                        : 'border-rose-200 bg-rose-50/70 text-[#B91C1C]'
                    }`}
                  >
                    <strong className="font-semibold">
                      {activeIntegration.lastTestStatus}:
                    </strong>{' '}
                    {activeIntegration.lastTestMessage}{' '}
                    {activeIntegration.lastTestedAt && (
                      <span className="ml-1 opacity-75 tabular-nums">
                        ({new Date(activeIntegration.lastTestedAt).toLocaleString()})
                      </span>
                    )}
                  </div>
                )}

                {/* Persistent Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E8E4] pt-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#5C626B]">
                    <input
                      type="checkbox"
                      checked={pingTarget}
                      onChange={(e) => setPingTarget(e.target.checked)}
                      className="rounded border-[#E8E8E4] accent-[#26043A]"
                    />
                    <span>Run live network ping (SMTP / Webhook)</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={testing}
                      onClick={handleTest}
                      className="h-9 rounded-lg border border-[#E8E8E4] bg-white px-4 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F7F5] disabled:opacity-50"
                    >
                      {testing ? 'Testing...' : 'Verify & Test'}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="h-9 rounded-lg bg-[#26043A] px-5 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Integration'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
