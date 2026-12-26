'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  campaignsApi,
  type AdminCampaignsResponse,
  type CampaignAudience,
  type CampaignDeliveryMode,
  type CampaignSegment,
  type PushCampaignRecord,
} from '@/lib/api-client';
import {
  BellIcon,
  CheckCircleIcon,
  RefreshIcon,
  TrackingIcon,
  UsersIcon,
} from '@/components/Icons';
import {
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FieldLabel,
  FilterBar,
  SectionCard,
  StatCard,
  StatusBadge,
  TableActionButton,
  TableActions,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

type CampaignsViewTab = 'studio' | 'history';
type PreviewOS = 'android' | 'ios';

const PAGE_SIZE = 7;

const QUICK_TEMPLATES: Array<{
  label: string;
  audience: CampaignAudience;
  segment: CampaignSegment;
  name: string;
  title: string;
  body: string;
  priority: 'NORMAL' | 'HIGH';
  deepLink: string;
}> = [
  {
    label: '🌧️ Rain Advisory (Parents)',
    audience: 'PARENTS',
    segment: 'ALL',
    name: 'Monsoon Pickup Advisory',
    title: 'Light Rain Advisory — Be Ready 5 Min Early',
    body: 'Auto routes may run slightly slow due to rain. Check live GPS & 2-min arrival countdown in Kid T.',
    priority: 'HIGH',
    deepLink: 'track',
  },
  {
    label: '💳 Renewal Reminder (Due Parents)',
    audience: 'PARENTS',
    segment: 'PAYMENT_REQUIRED',
    name: 'Monthly Plan Renewal Push',
    title: 'Renew ₹29/mo Safety Plan to Keep Live GPS',
    body: 'Your child safety plan needs renewal. Renew in 10 seconds or redeem 500 referral points for 1 free month.',
    priority: 'NORMAL',
    deepLink: 'subscriptions',
  },
  {
    label: '🪪 ID Scan Reminder (Drivers)',
    audience: 'DRIVERS',
    segment: 'APPROVED_ONLY',
    name: 'Morning ID Scan Compliance',
    title: 'Scan Student ID Card at Every Pickup & Drop',
    body: 'Scanning the Student ID card instantly notifies parents and logs verified trip records for your monthly bonus.',
    priority: 'HIGH',
    deepLink: 'home',
  },
  {
    label: '🎉 Holiday Notice (Both Apps)',
    audience: 'BOTH',
    segment: 'ALL',
    name: 'School Holiday Schedule Notice',
    title: 'No Morning Auto Rides Tomorrow (Holiday)',
    body: 'Scheduled morning and afternoon school auto trips are paused for tomorrow’s holiday. Regular rides resume next working day.',
    priority: 'NORMAL',
    deepLink: 'home',
  },
];

export default function PushCampaignsPage() {
  const { accessToken, principal, setBanner, setError } = usePanel();

  const [data, setData] = useState<AdminCampaignsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [viewTab, setViewTab] = useState<CampaignsViewTab>('studio');

  // Studio Editor State
  const [name, setName] = useState('');
  const [audience, setAudience] = useState<CampaignAudience>('PARENTS');
  const [segment, setSegment] = useState<CampaignSegment>('ALL');
  const [zone, setZone] = useState('');
  const [routeId, setRouteId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH'>('NORMAL');
  const [deepLink, setDeepLink] = useState('home');
  const [deliveryMode, setDeliveryMode] =
    useState<CampaignDeliveryMode>('SEND_NOW');
  const [scheduledLocal, setScheduledLocal] = useState('');
  const [previewOS, setPreviewOS] = useState<PreviewOS>('android');

  // Live Audience Estimate
  const [estimate, setEstimate] = useState<{
    recipientCount: number;
    registeredDeviceCount: number;
    sampleRecipients: string[];
  } | null>(null);
  const [estimating, setEstimating] = useState(false);

  // History Filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyAudience, setHistoryAudience] = useState('ALL');
  const [historyStatus, setHistoryStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const loadCampaigns = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await campaignsApi.list(accessToken);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load push campaigns.',
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, setError]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  // Auto-estimate audience whenever target filters change
  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    setEstimating(true);
    campaignsApi
      .estimate(accessToken, {
        audience,
        segment,
        zone: segment === 'BY_ZONE' && zone ? zone : undefined,
        routeId: routeId || undefined,
      })
      .then((res) => {
        if (active) setEstimate(res);
      })
      .catch(() => {
        if (active) setEstimate(null);
      })
      .finally(() => {
        if (active) setEstimating(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, audience, segment, zone, routeId]);

  const segmentOptions = useMemo(() => {
    if (audience === 'PARENTS') {
      return [
        { label: 'All Active Parents', value: 'ALL' },
        { label: 'Active Subscription Only', value: 'ACTIVE_SUBSCRIPTION' },
        { label: 'Payment Required / Unsubscribed', value: 'PAYMENT_REQUIRED' },
        { label: 'By Pickup Zone', value: 'BY_ZONE' },
      ];
    }
    if (audience === 'DRIVERS') {
      return [
        { label: 'All Active Auto Drivers', value: 'ALL' },
        { label: 'Verified & Approved Only', value: 'APPROVED_ONLY' },
        { label: 'Pending Verification', value: 'PENDING_VERIFICATION' },
        { label: 'Currently On Active Route', value: 'ACTIVE_ON_ROUTE' },
      ];
    }
    return [{ label: 'All Parents & Auto Drivers', value: 'ALL' }];
  }, [audience]);

  const filteredCampaigns = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return (data?.campaigns ?? []).filter((c) => {
      if (historyAudience !== 'ALL' && c.audience !== historyAudience)
        return false;
      if (historyStatus !== 'ALL' && c.status !== historyStatus) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q) &&
        !c.body.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, historySearch, historyAudience, historyStatus]);

  if (!accessToken || !principal) return null;

  function handleAudienceChange(next: CampaignAudience) {
    setAudience(next);
    setSegment('ALL');
    setZone('');
  }

  function applyTemplate(tpl: (typeof QUICK_TEMPLATES)[number]) {
    setName(tpl.name);
    setAudience(tpl.audience);
    setSegment(tpl.segment);
    setZone('');
    setTitle(tpl.title);
    setBody(tpl.body);
    setPriority(tpl.priority);
    setDeepLink(tpl.deepLink);
    setBanner(`Loaded template "${tpl.name}".`);
  }

  function duplicateIntoStudio(c: PushCampaignRecord) {
    setName(`${c.name} (Copy)`);
    setAudience(c.audience);
    setSegment(c.segment);
    setZone(c.zone ?? '');
    setRouteId(c.routeId ?? '');
    setTitle(c.title);
    setBody(c.body);
    setPriority(c.priority);
    setDeepLink(c.deepLink);
    setDeliveryMode('DRAFT');
    setViewTab('studio');
    setBanner(`Duplicated "${c.name}" into Campaign Studio.`);
  }

  async function handleTestBrowserPush() {
    const previewTitle = title.trim() || 'Kid T Push Preview';
    const previewBody =
      body.trim() || 'This is how your notification will appear to recipients.';
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBanner(`Preview: ${previewTitle} — ${previewBody}`);
      return;
    }
    let perm = window.Notification.permission;
    if (perm === 'default') {
      perm = await window.Notification.requestPermission();
    }
    if (perm === 'granted') {
      new window.Notification(previewTitle, {
        body: previewBody,
        icon: '/kid-t-icon.png',
      });
      setBanner('Sent test preview notification to your browser.');
    } else {
      setBanner('Browser notifications are blocked — preview shown in phone.');
    }
  }

  async function handleSubmitCampaign(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setSubmitting(true);
    setError(null);
    try {
      let scheduledAt: string | undefined;
      if (deliveryMode === 'SCHEDULE') {
        if (!scheduledLocal) {
          throw new Error('Please choose a schedule date and time.');
        }
        const parsed = new Date(scheduledLocal);
        if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
          throw new Error('Schedule date & time must be in the future.');
        }
        scheduledAt = parsed.toISOString();
      }

      const created = await campaignsApi.create(accessToken, {
        name: name.trim(),
        audience,
        segment,
        zone: segment === 'BY_ZONE' && zone ? zone : undefined,
        routeId: routeId || undefined,
        title: title.trim(),
        body: body.trim(),
        priority,
        deepLink,
        deliveryMode,
        scheduledAt,
      });

      setBanner(
        created.status === 'SENT'
          ? `Campaign "${created.name}" sent to ${created.deliveredCount} recipient(s)!`
          : created.status === 'SCHEDULED'
            ? `Campaign "${created.name}" scheduled for ${new Date(created.scheduledAt!).toLocaleString()}.`
            : `Campaign "${created.name}" saved as draft.`,
      );
      setName('');
      setTitle('');
      setBody('');
      setScheduledLocal('');
      await loadCampaigns();
      setViewTab('history');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save push campaign.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendNow(c: PushCampaignRecord) {
    if (!accessToken) return;
    setSubmitting(true);
    setError(null);
    try {
      const sent = await campaignsApi.sendNow(accessToken, c.id);
      setBanner(
        `Campaign "${sent.name}" delivered to ${sent.deliveredCount} recipient(s).`,
      );
      await loadCampaigns();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send campaign.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(c: PushCampaignRecord) {
    if (!accessToken) return;
    setSubmitting(true);
    setError(null);
    try {
      await campaignsApi.cancel(accessToken, c.id);
      setBanner(`Campaign "${c.name}" cancelled.`);
      await loadCampaigns();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to cancel campaign.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const summary = data?.summary;
  const appLabel =
    audience === 'DRIVERS'
      ? 'Kid T Driver'
      : audience === 'BOTH'
        ? 'Kid T Parent & Driver'
        : 'Kid T Parent';

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Campaigns"
          value={summary?.totalCampaigns ?? 0}
          hint={`${summary?.sentCount ?? 0} sent · ${summary?.draftCount ?? 0} drafts`}
          tone="plum"
          icon={<BellIcon className="h-5 w-5 text-[#26043A]" />}
          onClick={() => setViewTab('history')}
        />
        <StatCard
          label="Notifications Delivered"
          value={summary?.totalNotificationsDelivered ?? 0}
          hint="In-app & push dispatches logged"
          tone="emerald"
          icon={<CheckCircleIcon className="h-5 w-5 text-[#059669]" />}
        />
        <StatCard
          label="Scheduled Queue"
          value={summary?.scheduledCount ?? 0}
          hint="Pending automatic dispatch"
          tone={(summary?.scheduledCount ?? 0) > 0 ? 'amber' : 'default'}
          icon={<TrackingIcon className="h-5 w-5 text-amber-600" />}
          onClick={() => {
            setViewTab('history');
            setHistoryStatus('SCHEDULED');
          }}
        />
        <StatCard
          label="Reachable Audience"
          value={
            (summary?.parentAudienceCount ?? 0) +
            (summary?.driverAudienceCount ?? 0)
          }
          hint={`${summary?.parentAudienceCount ?? 0} parents · ${summary?.driverAudienceCount ?? 0} drivers · ${summary?.registeredDevicesCount ?? 0} push tokens`}
          tone="emerald"
          icon={<UsersIcon className="h-5 w-5 text-[#059669]" />}
        />
      </div>

      {/* Main Workspace */}
      <SectionCard
        title="Push Notification Campaigns"
        subtitle="Create, target, preview, and schedule lock-screen-safe push notifications for Parents and Auto Drivers"
        actions={
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadCampaigns()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshIcon
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            <span>Sync</span>
          </button>
        }
      >
        <div className="mb-5">
          <Tabs
            activeTab={viewTab}
            onChange={setViewTab}
            tabs={[
              { key: 'studio', label: 'Campaign Studio & Preview' },
              {
                key: 'history',
                label: 'Campaigns & Scheduled Queue',
                count: data?.campaigns.length ?? 0,
              },
            ]}
          />
        </div>

        {/* TAB 1: CAMPAIGN STUDIO */}
        {viewTab === 'studio' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Editor + Target Filter + Scheduler */}
            <form
              onSubmit={handleSubmitCampaign}
              className="space-y-5 lg:col-span-7"
            >
              {/* Quick Privacy-Safe Templates */}
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Quick Templates
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="rounded-full border border-[#E5E7EB] bg-[#FAF7FD] px-3 py-1.5 text-[11px] font-semibold text-[#26043A] transition hover:border-[#26043A]/40 hover:bg-[#F3E8FF]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campaign Name & Audience */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel required>Campaign Name</FieldLabel>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Monsoon Pickup Advisory"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                </div>

                <div>
                  <FieldLabel required>Target App Audience</FieldLabel>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    {(
                      [
                        { key: 'PARENTS', label: 'Parents' },
                        { key: 'DRIVERS', label: 'Drivers' },
                        { key: 'BOTH', label: 'Both' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleAudienceChange(opt.key)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${
                          audience === opt.key
                            ? opt.key === 'DRIVERS'
                              ? 'bg-[#00C853] text-white shadow-sm'
                              : 'bg-[#26043A] text-white shadow-sm'
                            : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Target Filters & Live Audience Estimate */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-slate-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#26043A]">
                    Target Segment &amp; Filters
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#E6FBF0] px-3 py-0.5 text-[11px] font-bold text-[#059669]">
                    {estimating
                      ? 'Estimating...'
                      : `${estimate?.recipientCount ?? 0} recipients · ${estimate?.registeredDeviceCount ?? 0} push devices`}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <FieldLabel>Segment</FieldLabel>
                    <select
                      value={segment}
                      onChange={(e) =>
                        setSegment(e.target.value as CampaignSegment)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                    >
                      {segmentOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {audience === 'PARENTS' && segment === 'BY_ZONE' && (
                    <div>
                      <FieldLabel required>Pickup Zone</FieldLabel>
                      <select
                        required
                        value={zone}
                        onChange={(e) => setZone(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                      >
                        <option value="">Select Zone...</option>
                        {(data?.filterOptions.zones ?? []).map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <FieldLabel>Filter by Route (optional)</FieldLabel>
                    <select
                      value={routeId}
                      onChange={(e) => setRouteId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="">All Routes</option>
                      {(data?.filterOptions.routes ?? []).map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.code} — {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {estimate && estimate.sampleRecipients.length > 0 && (
                  <p className="mt-2.5 text-[11px] text-slate-500">
                    Sample matched:{' '}
                    <span className="font-semibold text-slate-700">
                      {estimate.sampleRecipients.join(', ')}
                      {estimate.recipientCount >
                      estimate.sampleRecipients.length
                        ? ` +${estimate.recipientCount - estimate.sampleRecipients.length} more`
                        : ''}
                    </span>
                  </p>
                )}
              </div>

              {/* Notification Editor */}
              <div className="space-y-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#26043A]">
                    Notification Content Editor
                  </p>
                  <span className="text-[10px] font-semibold text-amber-700">
                    Privacy rule: never include child full names or exact GPS
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <FieldLabel required>Notification Title</FieldLabel>
                    <span className="text-[10px] text-slate-400">
                      {title.length}/65
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={65}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Short, clear headline for lock screen"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-[#26043A] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <FieldLabel required>Message Body</FieldLabel>
                    <span className="text-[10px] text-slate-400">
                      {body.length}/220
                    </span>
                  </div>
                  <textarea
                    required
                    minLength={4}
                    maxLength={220}
                    rows={3}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write clear, lock-screen-safe notification body..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Priority</FieldLabel>
                    <select
                      value={priority}
                      onChange={(e) =>
                        setPriority(e.target.value as 'NORMAL' | 'HIGH')
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="NORMAL">Normal (Standard Push)</option>
                      <option value="HIGH">High (Urgent / Sound Alert)</option>
                    </select>
                  </div>
                  <div>
                    <FieldLabel>Deep-Link Screen on Tap</FieldLabel>
                    <select
                      value={deepLink}
                      onChange={(e) => setDeepLink(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="home">App Home</option>
                      <option value="track">Live GPS Tracking</option>
                      <option value="subscriptions">
                        Subscriptions &amp; Billing
                      </option>
                      <option value="referrals">Refer &amp; Earn</option>
                      <option value="trips">Trip History</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Delivery Mode & Schedule */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <FieldLabel required>Delivery &amp; Schedule</FieldLabel>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'SEND_NOW', label: 'Send Now' },
                      { key: 'SCHEDULE', label: 'Schedule Later' },
                      { key: 'DRAFT', label: 'Save Draft' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setDeliveryMode(m.key)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        deliveryMode === m.key
                          ? 'border-[#26043A] bg-[#F3E8FF] text-[#26043A]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {deliveryMode === 'SCHEDULE' && (
                  <div className="mt-3">
                    <FieldLabel required>
                      Scheduled Date &amp; Time
                    </FieldLabel>
                    <input
                      type="datetime-local"
                      required
                      value={scheduledLocal}
                      onChange={(e) => setScheduledLocal(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-[#26043A] focus:outline-none"
                    />
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => void handleTestBrowserPush()}
                    className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Test Browser Push
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-full bg-[#26043A] px-5 py-2 text-xs font-bold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
                  >
                    {submitting
                      ? 'Submitting...'
                      : deliveryMode === 'SEND_NOW'
                        ? `Send Now (${estimate?.recipientCount ?? 0})`
                        : deliveryMode === 'SCHEDULE'
                          ? 'Schedule Campaign'
                          : 'Save as Draft'}
                  </button>
                </div>
              </div>
            </form>

            {/* Right: Live Mobile Lock-Screen Preview */}
            <div className="lg:col-span-5">
              <div className="sticky top-4 rounded-3xl border border-[#E5E7EB] bg-[#FAF7FD] p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#26043A]">
                      Live Lock-Screen Preview
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Real-time preview for {appLabel}
                    </p>
                  </div>
                  <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setPreviewOS('android')}
                      className={`rounded-full px-2.5 py-1 transition ${
                        previewOS === 'android'
                          ? 'bg-[#26043A] text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      Android
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewOS('ios')}
                      className={`rounded-full px-2.5 py-1 transition ${
                        previewOS === 'ios'
                          ? 'bg-[#26043A] text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      iOS
                    </button>
                  </div>
                </div>

                {/* Realistic Phone Lock Screen */}
                <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-[2.6rem] border-[7px] border-[#1A0329] bg-gradient-to-b from-[#26043A] via-[#3A0C59] to-[#13021F] text-white shadow-2xl">
                  {/* Status Bar */}
                  <div className="flex items-center justify-between px-5 pb-2 pt-3 text-[10px] font-bold text-white/90">
                    <span>07:42</span>
                    <div className="h-3.5 w-20 rounded-full bg-black/80" />
                    <span className="text-[#6EE7B7]">5G ●</span>
                  </div>

                  {/* Lock Screen Clock */}
                  <div className="px-5 pb-5 pt-4 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-purple-200/80">
                      Friday, 25 Dec
                    </p>
                    <p className="mt-0.5 font-mono text-4xl font-black tracking-tight text-white">
                      07:42
                    </p>
                  </div>

                  {/* Notification Card */}
                  <div className="min-h-[220px] px-3.5 pb-6">
                    <div
                      className={`p-3.5 shadow-xl backdrop-blur-md transition ${
                        previewOS === 'ios'
                          ? 'rounded-2xl bg-white/90 text-slate-900'
                          : 'rounded-2xl border border-white/15 bg-white text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <img
                            src="/kid-t-icon.png"
                            alt="Kid T"
                            className="h-5 w-5 rounded-md bg-[#26043A] object-contain p-0.5"
                          />
                          <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#26043A]">
                            {appLabel}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {deliveryMode === 'SCHEDULE' && scheduledLocal
                            ? new Date(scheduledLocal).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'now'}
                        </span>
                      </div>

                      <div className="mt-2">
                        <div className="flex items-center gap-1.5">
                          {priority === 'HIGH' && (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-700">
                              URGENT
                            </span>
                          )}
                          <p className="truncate text-xs font-extrabold text-slate-900">
                            {title.trim() || 'Notification Title Preview'}
                          </p>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                          {body.trim() ||
                            'Start typing in the editor on the left to see your live Parent or Driver push notification preview.'}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[9px] font-bold text-[#059669]">
                        <span>Opens: /{deepLink}</span>
                        <span>Tap to open →</span>
                      </div>
                    </div>
                  </div>

                  {/* Home Indicator */}
                  <div className="pb-2.5">
                    <div className="mx-auto h-1 w-24 rounded-full bg-white/40" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CAMPAIGNS HISTORY & SCHEDULED QUEUE */}
        {viewTab === 'history' && (
          <>
            <FilterBar
              searchValue={historySearch}
              onSearchChange={(v) => {
                setHistorySearch(v);
                setPage(1);
              }}
              searchPlaceholder="Search campaign name, title, or body..."
              filters={[
                {
                  label: 'Audience',
                  value: historyAudience,
                  onChange: (v) => {
                    setHistoryAudience(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Audiences', value: 'ALL' },
                    { label: 'Parents', value: 'PARENTS' },
                    { label: 'Drivers', value: 'DRIVERS' },
                    { label: 'Both Apps', value: 'BOTH' },
                  ],
                },
                {
                  label: 'Status',
                  value: historyStatus,
                  onChange: (v) => {
                    setHistoryStatus(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Status', value: 'ALL' },
                    { label: 'Sent', value: 'SENT' },
                    { label: 'Scheduled', value: 'SCHEDULED' },
                    { label: 'Draft', value: 'DRAFT' },
                    { label: 'Cancelled', value: 'CANCELLED' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredCampaigns.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-push-campaigns',
                      [
                        'Name',
                        'Audience',
                        'Segment',
                        'Title',
                        'Status',
                        'Delivered',
                        'Recipients',
                        'Scheduled / Sent At',
                      ],
                      filteredCampaigns.map((c) => [
                        c.name,
                        c.audience,
                        c.segment,
                        c.title,
                        c.status,
                        c.deliveredCount,
                        c.recipientCount,
                        c.sentAt ?? c.scheduledAt ?? c.createdAt,
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredCampaigns.slice(
                (page - 1) * PAGE_SIZE,
                page * PAGE_SIZE,
              )}
              rowKey={(c) => c.id}
              emptyMessage="No push campaigns created yet. Use the Campaign Studio tab to create your first campaign."
              pagination={{
                totalItems: filteredCampaigns.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'campaign',
                  header: 'Campaign & Message',
                  render: (c) => (
                    <div className="max-w-xs">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="truncate text-[11px] font-semibold text-[#26043A]">
                        {c.title}
                      </p>
                      <p className="truncate text-[10px] text-slate-500">
                        {c.body}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'audience',
                  header: 'Target Audience',
                  render: (c) => (
                    <div>
                      <span className="rounded-full bg-[#F3E8FF] px-2 py-0.5 text-[10px] font-bold text-[#26043A]">
                        {c.audience}
                      </span>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {c.segment.replace(/_/g, ' ')}
                        {c.zone ? ` · ${c.zone}` : ''}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'timing',
                  header: 'Schedule / Sent',
                  cellClassName: 'text-slate-600',
                  render: (c) =>
                    c.sentAt
                      ? `Sent ${new Date(c.sentAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                      : c.scheduledAt
                        ? `Scheduled ${new Date(c.scheduledAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
                        : 'Draft',
                },
                {
                  key: 'reach',
                  header: 'Reach',
                  render: (c) => (
                    <span className="font-mono font-bold text-[#059669]">
                      {c.deliveredCount}/{c.recipientCount}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (c) => (
                    <StatusBadge
                      value={c.status === 'SENT' ? 'SUCCESS' : c.status}
                    />
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (c) => (
                    <TableActions>
                      {(c.status === 'DRAFT' || c.status === 'SCHEDULED') && (
                        <>
                          <TableActionButton
                            label="Send Now"
                            tone="success"
                            disabled={submitting}
                            onClick={() => void handleSendNow(c)}
                          />
                          <TableActionButton
                            label="Cancel"
                            tone="danger"
                            disabled={submitting}
                            onClick={() => void handleCancel(c)}
                          />
                        </>
                      )}
                      <TableActionButton
                        label="Duplicate"
                        tone="primary"
                        onClick={() => duplicateIntoStudio(c)}
                      />
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}
      </SectionCard>
    </div>
  );
}
