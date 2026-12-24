'use client';

import React, { useEffect, useState } from 'react';
import {
  IntegrationCategory,
  IntegrationMode,
  type AuthenticatedPrincipal,
  type IntegrationTemplateItem,
} from '@kid-t/shared';
import {
  developerApi,
  type DeveloperIntegrationRecord,
  type DeveloperOverviewResponse,
} from '@/lib/api-client';
import { PlusIcon } from '@/components/Icons';
import { StatusBadge } from '@/components/TablePrimitives';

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

export function DeveloperView({
  accessToken,
  principal,
  overview,
  integrations,
  onRefreshDeveloper,
  setBanner,
  setError,
}: {
  accessToken: string;
  principal: AuthenticatedPrincipal;
  overview: DeveloperOverviewResponse | null;
  integrations: DeveloperIntegrationRecord[];
  onRefreshDeveloper: () => Promise<void>;
  setBanner: (msg: string | null) => void;
  setError: (msg: string | null) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<IntegrationCategory>(
    IntegrationCategory.PAYMENT,
  );
  const activeIntegration =
    integrations.find((i) => i.category === selectedCategory) ?? integrations[0] ?? null;

  const [provider, setProvider] = useState('');
  const [mode, setMode] = useState<IntegrationMode>('SANDBOX');
  const [isEnabled, setIsEnabled] = useState(false);
  const [configDraft, setConfigDraft] = useState<Record<string, unknown>>({});
  const [secretDrafts, setSecretDrafts] = useState<Record<string, string>>({});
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
    setClearSecretKeys([]);
    setPingTarget(false);
    setTemplatePreview(null);
  }, [activeIntegration]);

  function setConfigField(key: string, value: unknown) {
    setConfigDraft((prev) => ({ ...prev, [key]: value }));
  }

  const templatesList: IntegrationTemplateItem[] = Array.isArray(
    configDraft.templates,
  )
    ? (configDraft.templates as IntegrationTemplateItem[])
    : [];

  function updateTemplateItem(
    id: string,
    patch: Partial<IntegrationTemplateItem>,
  ) {
    const next = templatesList.map((t) => (t.id === id ? { ...t, ...patch } : t));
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
    if (!activeIntegration) return;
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
    if (!activeIntegration) return;
    setSaving(true);
    setError(null);
    try {
      await developerApi.upsertIntegration(accessToken, activeIntegration.category, {
        provider,
        mode,
        isEnabled,
        config: configDraft,
        secrets: secretDrafts,
        clearSecretKeys,
      });
      setSecretDrafts({});
      setClearSecretKeys([]);
      setBanner(`${activeIntegration.title} saved (secrets encrypted with AES-256-GCM).`);
      await onRefreshDeveloper();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save integration.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!activeIntegration) return;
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
      setError(err instanceof Error ? err.message : 'Integration test failed.');
    } finally {
      setTesting(false);
    }
  }

  const runtime = overview?.runtime;

  return (
    <div className="space-y-6">
      {/* Live Runtime Diagnostics Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Database &amp; Redis
          </p>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge value={runtime?.databaseConnected ? 'ACTIVE' : 'FAILED'} />
            <StatusBadge value={runtime?.redisConnected ? 'ACTIVE' : 'UNAVAILABLE'} />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Postgres {runtime?.databaseConnected ? 'connected' : 'offline'} · Redis{' '}
            {runtime?.redisConnected ? 'connected' : 'offline'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Security &amp; Crypto
          </p>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge value={runtime?.fieldEncryptionActive ? 'VERIFIED' : 'FAILED'} />
            <StatusBadge value={runtime?.jwtConfigured ? 'ACTIVE' : 'PENDING'} />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            AES-256-GCM Secret Vault · Role: {principal.role}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Integrations
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#26043A]">
            {overview?.integrationsSummary.enabledCount ?? 0} /{' '}
            {overview?.integrationsSummary.totalCategories ?? 8}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {overview?.integrationsSummary.configuredCount ?? 0} saved in PostgreSQL
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Environment
          </p>
          <p className="mt-1.5 font-mono text-sm font-bold text-slate-900">
            {runtime?.nodeEnv ?? 'development'} · {runtime?.nodeVersion ?? 'node'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Debug OTP: {runtime?.debugOtpEnabled ? 'Enabled (non-prod)' : 'Disabled'}
          </p>
        </div>
      </div>

      {/* Integration Selector + Editor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-card lg:col-span-4">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Integrations &amp; Controls
          </p>
          <div className="space-y-1">
            {CATEGORY_TABS.map(({ key, label }) => {
              const row = integrations.find((i) => i.category === key);
              const selected = selectedCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    selected
                      ? 'bg-[#F3E8FF] text-[#26043A]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div>
                    <p>{label}</p>
                    <p className="font-mono text-[10px] font-normal text-slate-400">
                      {row?.provider ?? key} · {row?.mode ?? 'SANDBOX'}
                    </p>
                  </div>
                  <StatusBadge value={row?.isEnabled ? 'ACTIVE' : 'PENDING'} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card lg:col-span-8">
          {!activeIntegration ? (
            <p className="py-12 text-center text-xs text-slate-400">
              Loading developer integrations...
            </p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#26043A]">
                    {activeIntegration.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {activeIntegration.description}
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#059669]"
                  />
                  <span>{isEnabled ? 'Enabled' : 'Disabled'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Provider
                  </label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                  >
                    {activeIntegration.providers.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Environment Mode
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as IntegrationMode)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                  >
                    <option value="SANDBOX">SANDBOX / TEST</option>
                    <option value="LIVE">LIVE / PRODUCTION</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Config Fields per Category (excluding templates handled separately below) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {Object.entries(configDraft)
                  .filter(([fieldKey]) => fieldKey !== 'templates')
                  .map(([fieldKey, fieldVal]) => {
                  const isLockedGpsPolicy =
                    activeIntegration.category === IntegrationCategory.MAPS &&
                    fieldKey === 'enforceActiveRideOnlyGps';

                  if (typeof fieldVal === 'boolean') {
                    return (
                      <label
                        key={fieldKey}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-slate-700">
                          {fieldKey}
                        </span>
                        <input
                          type="checkbox"
                          disabled={isLockedGpsPolicy}
                          checked={Boolean(fieldVal)}
                          onChange={(e) =>
                            setConfigField(fieldKey, e.target.checked)
                          }
                          className="h-4 w-4 rounded border-slate-300"
                        />
                      </label>
                    );
                  }

                  if (Array.isArray(fieldVal)) {
                    return (
                      <div key={fieldKey} className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          {fieldKey} (comma-separated)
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
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
                        />
                      </div>
                    );
                  }

                  if (typeof fieldVal === 'number') {
                    return (
                      <div key={fieldKey}>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          {fieldKey}
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={fieldVal}
                          onChange={(e) =>
                            setConfigField(fieldKey, Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        />
                      </div>
                    );
                  }

                  return (
                    <div key={fieldKey}>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {fieldKey}
                      </label>
                      <input
                        type="text"
                        value={String(fieldVal ?? '')}
                        onChange={(e) => setConfigField(fieldKey, e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Templates Editor for SMS, Email, Firebase, Payment, Webhooks */}
              {Array.isArray(configDraft.templates) && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#26043A]">
                        {activeIntegration.title} Templates ({templatesList.length})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Customize message templates with variables like{' '}
                        <code className="font-mono text-[#059669]">
                          {'{{otp}}, {{childCode}}, {{stopName}}, {{etaMinutes}}'}
                        </code>
                        . Save integration to persist changes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addCustomTemplate}
                      className="inline-flex items-center gap-1 rounded-full border border-[#26043A]/20 bg-white px-3 py-1 text-[11px] font-semibold text-[#26043A] hover:bg-[#F3E8FF]"
                    >
                      <PlusIcon className="h-3 w-3" />
                      <span>Add Template</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {templatesList.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={tpl.name}
                              onChange={(e) =>
                                updateTemplateItem(tpl.id, { name: e.target.value })
                              }
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-900"
                            />
                            <input
                              type="text"
                              value={tpl.key}
                              onChange={(e) =>
                                updateTemplateItem(tpl.id, {
                                  key: e.target.value.toUpperCase(),
                                })
                              }
                              className="w-40 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600">
                              <input
                                type="checkbox"
                                checked={tpl.enabled}
                                onChange={(e) =>
                                  updateTemplateItem(tpl.id, {
                                    enabled: e.target.checked,
                                  })
                                }
                                className="rounded border-slate-300"
                              />
                              Enabled
                            </label>
                            <button
                              type="button"
                              onClick={() => handlePreviewTemplate(tpl)}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTemplateItem(tpl.id)}
                              className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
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
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-[11px]"
                          />
                        )}

                        {tpl.subject !== undefined && (
                          <input
                            type="text"
                            value={tpl.subject}
                            onChange={(e) =>
                              updateTemplateItem(tpl.id, { subject: e.target.value })
                            }
                            placeholder="Subject / Push Notification Title"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium"
                          />
                        )}

                        <textarea
                          rows={2}
                          value={tpl.body}
                          onChange={(e) =>
                            updateTemplateItem(tpl.id, { body: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-slate-700"
                        />

                        {templatePreview?.id === tpl.id && (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-[11px] text-emerald-900">
                            <p className="font-bold">Rendered Sample Preview:</p>
                            {templatePreview.renderedSubject && (
                              <p className="mt-0.5 font-semibold">
                                Title/Subject: {templatePreview.renderedSubject}
                              </p>
                            )}
                            <p className="mt-0.5 whitespace-pre-wrap font-mono">
                              {templatePreview.renderedBody}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Encrypted Secret Fields */}
              {activeIntegration.secretKeys.length > 0 && (
                <div className="space-y-3 rounded-xl border border-purple-100 bg-[#FAF7FD] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#26043A]">
                      Encrypted Credentials (AES-256-GCM Vault)
                    </p>
                    <span className="text-[10px] font-medium text-slate-500">
                      Leave blank to keep existing stored secret
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeIntegration.secretKeys.map((sKey) => {
                      const status = activeIntegration.secretStatus[sKey];
                      const markedClear = clearSecretKeys.includes(sKey);
                      return (
                        <div key={sKey}>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <label className="font-semibold text-slate-700">
                              {SECRET_LABELS[sKey] ?? sKey}
                            </label>
                            {status?.configured && !markedClear && (
                              <span className="font-mono text-[10px] text-[#059669]">
                                Saved ({status.masked})
                              </span>
                            )}
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              type="password"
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
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs disabled:bg-slate-100"
                            />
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
                                className={`shrink-0 rounded-lg border px-2.5 text-[10px] font-semibold ${
                                  markedClear
                                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                                    : 'border-slate-200 bg-white text-slate-600'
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

              {/* Last Test Status & Actions */}
              {activeIntegration.lastTestMessage && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    activeIntegration.lastTestStatus === 'PASSED'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  <strong>{activeIntegration.lastTestStatus}:</strong>{' '}
                  {activeIntegration.lastTestMessage}{' '}
                  {activeIntegration.lastTestedAt && (
                    <span className="ml-1 opacity-75">
                      ({new Date(activeIntegration.lastTestedAt).toLocaleString()})
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={pingTarget}
                    onChange={(e) => setPingTarget(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Run live network ping (SMTP / Webhook)</span>
                </label>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTest}
                    className="rounded-full border border-[#26043A]/25 bg-white px-4 py-2 text-xs font-semibold text-[#26043A] hover:bg-[#F3E8FF] disabled:opacity-50"
                  >
                    {testing ? 'Testing...' : 'Verify & Test'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="rounded-full bg-[#26043A] px-5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954] disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Integration'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
