'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import {
  hasPermission,
  Permission,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
  type AuthenticatedPrincipal,
} from '@kid-t/shared';
import {
  adminApi,
  supportApi,
  type ClientMapConfig,
  type IncidentRecord,
  type OrganizationMember,
  type SupportLiveRidesResponse,
  type SupportLookupResponse,
  type SupportOverviewResponse,
  type SupportTicketDetail,
  type SupportTicketSummary,
  type SupportTripRecord,
  type SupportTripStudentSummary,
} from '@/lib/api-client';
import { LiveMapCanvas, type LiveTelemetryTarget } from '@/components/LiveMapCanvas';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  BellIcon,
  CheckCircleIcon,
  PlusIcon,
  SearchIcon,
  SupportIcon,
  TicketIcon,
  TrackingIcon,
} from '@/components/Icons';
import { AvatarBadge, StatusBadge } from '@/components/TablePrimitives';

export type SupportNavKey =
  | 'support-overview'
  | 'support-tickets'
  | 'support-incidents'
  | 'support-lookup'
  | 'support-live-monitor'
  | 'support-trips';

interface SupportViewsProps {
  activeNav: SupportNavKey;
  accessToken: string;
  principal: AuthenticatedPrincipal;
  overview: SupportOverviewResponse | null;
  tickets: SupportTicketSummary[];
  selectedTicket: SupportTicketDetail | null;
  incidents: IncidentRecord[];
  members: OrganizationMember[];
  liveRides: SupportLiveRidesResponse | null;
  mapConfig?: ClientMapConfig | null;
  onSelectTicket: (ticketId: string) => Promise<void>;
  onReloadSupport: () => Promise<void>;
  onSwitchNav: (nav: SupportNavKey) => void;
  setBanner: (msg: string | null) => void;
  setError: (msg: string | null) => void;
}

export function SupportViews({
  activeNav,
  accessToken,
  principal,
  overview,
  tickets,
  selectedTicket,
  incidents,
  members,
  liveRides,
  mapConfig,
  onSelectTicket,
  onReloadSupport,
  onSwitchNav,
  setBanner,
  setError,
}: SupportViewsProps) {
  const canManageSupport = hasPermission(principal.role, Permission.SUPPORT_MANAGE);
  const canManageIncidents = hasPermission(principal.role, Permission.INCIDENT_MANAGE);

  // Ticket filters & creation state
  const [ticketStatusFilter, setTicketStatusFilter] = useState('ALL');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('ALL');
  const [ticketSearch, setTicketSearch] = useState('');
  const [assignedToMeOnly, setAssignedToMeOnly] = useState(false);

  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newCategory, setNewCategory] = useState<SupportTicketCategory>(
    SupportTicketCategory.RIDE_DELAY,
  );
  const [newPriority, setNewPriority] = useState<SupportTicketPriority>(
    SupportTicketPriority.NORMAL,
  );
  const [newSubject, setNewSubject] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newOnBehalfUserId, setNewOnBehalfUserId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Incident triage state
  const [incidentFilter, setIncidentFilter] = useState('ALL');
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  // Lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<SupportLookupResponse | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Live ride monitor selection
  const [selectedTelemetry, setSelectedTelemetry] = useState<LiveTelemetryTarget | null>(
    null,
  );

  // Driver Trip History state (support-trips)
  const [tripDriverFilter, setTripDriverFilter] = useState('');
  const [tripDateFilter, setTripDateFilter] = useState('');
  const [tripDrivers, setTripDrivers] = useState<Array<{ id: string; displayName: string }>>([]);
  const [tripRecords, setTripRecords] = useState<SupportTripRecord[]>([]);
  const [tripsLoading, setTripsLoading] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<SupportTripRecord | null>(null);
  const [selectedRecordedPoint, setSelectedRecordedPoint] = useState<{
    actionLabel: 'Pick-up' | 'Drop';
    student: SupportTripStudentSummary;
    assignedPoint: string;
    recordedTime: string | null;
    recordedLat: number | null;
    recordedLng: number | null;
  } | null>(null);

  async function loadSupportTrips(driverId: string, date: string) {
    setTripsLoading(true);
    setError(null);
    try {
      const res = await supportApi.listTrips(accessToken, {
        ...(driverId ? { driverId } : {}),
        ...(date ? { date } : {}),
      });
      setTripDrivers(res.drivers);
      setTripRecords(res.trips);
      setSelectedTrip((prev) =>
        prev ? (res.trips.find((t) => t.id === prev.id) ?? null) : null,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load driver trip history.');
    } finally {
      setTripsLoading(false);
    }
  }

  useEffect(() => {
    if (activeNav === 'support-trips') {
      void loadSupportTrips(tripDriverFilter, tripDateFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNav, tripDriverFilter, tripDateFilter, accessToken]);

  const staffMembers = members.filter((m) =>
    ['ORG_ADMIN', 'PLATFORM_ADMIN', 'SUPPORT_AGENT', 'SAFETY_REVIEWER', 'TRANSPORT_COORDINATOR'].includes(
      m.role,
    ),
  );
  const externalMembers = members.filter((m) =>
    ['GUARDIAN', 'DRIVER'].includes(m.role),
  );

  const filteredTickets = tickets.filter((t) => {
    if (ticketStatusFilter !== 'ALL' && t.status !== ticketStatusFilter) return false;
    if (ticketPriorityFilter !== 'ALL' && t.priority !== ticketPriorityFilter) return false;
    if (assignedToMeOnly && t.assignedTo?.id !== principal.userId) return false;
    if (ticketSearch.trim()) {
      const q = ticketSearch.trim().toLowerCase();
      return (
        t.subject.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.createdBy.displayName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredIncidents = incidents.filter((inc) => {
    if (incidentFilter !== 'ALL' && inc.status !== incidentFilter) return false;
    return true;
  });

  async function handleCreateTicket(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await supportApi.createTicket(accessToken, {
        category: newCategory,
        priority: newPriority,
        subject: newSubject.trim(),
        description: newDescription.trim(),
        ...(newOnBehalfUserId ? { onBehalfOfUserId: newOnBehalfUserId } : {}),
      });
      setNewSubject('');
      setNewDescription('');
      setNewOnBehalfUserId('');
      setShowNewTicket(false);
      setBanner('Support ticket created and encrypted.');
      await onReloadSupport();
      await onSelectTicket(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await supportApi.replyToTicket(accessToken, selectedTicket.id, replyText.trim());
      setReplyText('');
      await onReloadSupport();
      await onSelectTicket(selectedTicket.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateTicketMeta(
    ticketId: string,
    payload: {
      status?: SupportTicketStatus;
      priority?: SupportTicketPriority;
      assignedToUserId?: string | null;
    },
  ) {
    setError(null);
    try {
      await supportApi.updateTicket(accessToken, ticketId, payload);
      setBanner('Support ticket updated.');
      await onReloadSupport();
      await onSelectTicket(ticketId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update ticket.');
    }
  }

  async function handleIncidentAction(
    incidentId: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    setError(null);
    try {
      const notes = resolutionDrafts[incidentId]?.trim();
      await adminApi.updateIncident(
        accessToken,
        incidentId,
        status,
        notes || (status === 'RESOLVED' ? 'Resolved by Kid T Support.' : undefined),
      );
      setBanner(`Incident marked ${status}.`);
      await onReloadSupport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update incident.');
    }
  }

  async function handleRunLookup(e: FormEvent) {
    e.preventDefault();
    setLookupLoading(true);
    setError(null);
    try {
      const data = await supportApi.lookup(accessToken, lookupQuery);
      setLookupResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLookupLoading(false);
    }
  }

  if (activeNav === 'support-overview') {
    const activeTotal =
      (overview?.activeJourneys ?? 0) +
      (overview?.activeRecurringRides ?? 0) +
      (overview?.activeDirectRides ?? 0);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
              <TicketIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold text-slate-900">
              {overview?.openTickets ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Open Support Tickets</p>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              {overview?.inProgressTickets ?? 0} in progress · {overview?.unassignedTickets ?? 0} unassigned
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangleIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold text-slate-900">
              {overview?.openIncidents ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Unresolved Safety Alerts</p>
            <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
              {overview?.acknowledgedIncidents ?? 0} acknowledged · {overview?.urgentTickets ?? 0} urgent tickets
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E8FF] text-[#26043A]">
              <AutoRickshawIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold text-slate-900">
              {activeTotal}
            </p>
            <p className="text-xs font-medium text-slate-500">Active Auto Rides Now</p>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              {overview?.pendingManualConfirmations ?? 0} pending manual confirmations
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <BellIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold text-slate-900">
              {overview?.failedDeliveries ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Failed Push Deliveries</p>
            <p className="mt-1.5 text-[11px] font-semibold text-[#059669]">
              {overview?.resolvedTickets ?? 0} tickets resolved
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#26043A]">
                Priority Support Queue ({tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length})
              </h2>
              <button
                type="button"
                onClick={() => onSwitchNav('support-tickets')}
                className="text-xs font-semibold text-[#059669] hover:underline"
              >
                Open Ticket Desk →
              </button>
            </div>
            {tickets.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                No support tickets logged yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {tickets.slice(0, 5).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={async () => {
                      await onSelectTicket(t.id);
                      onSwitchNav('support-tickets');
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-left transition hover:border-[#26043A]/30 hover:bg-white"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {t.subject}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {t.createdBy.displayName} · {t.category.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <StatusBadge value={t.priority} />
                      <StatusBadge value={t.status} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#26043A]">
                Safety Incidents &amp; SOS Triage ({incidents.filter((i) => i.status !== 'RESOLVED').length} open)
              </h2>
              <button
                type="button"
                onClick={() => onSwitchNav('support-incidents')}
                className="text-xs font-semibold text-[#059669] hover:underline"
              >
                Open Incident Queue →
              </button>
            </div>
            {incidents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                No active safety incidents reported.
              </p>
            ) : (
              <div className="space-y-2.5">
                {incidents.slice(0, 5).map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {inc.summary}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {inc.category.replace(/_/g, ' ')} ·{' '}
                        {new Date(inc.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <StatusBadge value={inc.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeNav === 'support-tickets') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="Search subject, parent, category..."
                className="h-8 rounded-lg border border-slate-200 pl-8 pr-3 text-xs focus:border-[#26043A] focus:outline-none"
              />
            </div>
            <select
              value={ticketStatusFilter}
              onChange={(e) => setTicketStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              {Object.values(SupportTicketStatus).map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <select
              value={ticketPriorityFilter}
              onChange={(e) => setTicketPriorityFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            >
              <option value="ALL">All Priorities</option>
              {Object.values(SupportTicketPriority).map((pr) => (
                <option key={pr} value={pr}>
                  {pr}
                </option>
              ))}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={assignedToMeOnly}
                onChange={(e) => setAssignedToMeOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              Assigned to me
            </label>
          </div>
          <button
            type="button"
            onClick={() => setShowNewTicket((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>New Ticket</span>
          </button>
        </div>

        {showNewTicket && (
          <form
            onSubmit={handleCreateTicket}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card sm:grid-cols-2"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as SupportTicketCategory)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {Object.values(SupportTicketCategory).map((c) => (
                  <option key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Priority
              </label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as SupportTicketPriority)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {Object.values(SupportTicketPriority).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            {canManageSupport && externalMembers.length > 0 && (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  On Behalf Of (Parent or Auto Driver — optional)
                </label>
                <select
                  value={newOnBehalfUserId}
                  onChange={(e) => setNewOnBehalfUserId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">Logged by current staff ({principal.role})</option>
                  {externalMembers.map((m) => (
                    <option key={m.user.id} value={m.user.id}>
                      {m.user.displayName} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Subject
              </label>
              <input
                required
                minLength={4}
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Brief summary of the parent/driver support issue"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Description (AES-256-GCM encrypted at rest)
              </label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Include ride details, stop name, or troubleshooting notes..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowNewTicket(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#059669] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Ticket'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Ticket Queue List */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card lg:col-span-5">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              Tickets ({filteredTickets.length})
            </h3>
            {filteredTickets.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No tickets match the current filters.
              </p>
            ) : (
              <div className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
                {filteredTickets.map((t) => {
                  const active = selectedTicket?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTicket(t.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-[#26043A] bg-[#F3E8FF]/60 ring-1 ring-[#26043A]/15'
                          : 'border-slate-100 bg-slate-50/70 hover:border-slate-200 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">{t.subject}</p>
                        <StatusBadge value={t.priority} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                        {t.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span>
                          {t.createdBy.displayName} · {t.messageCount} replies
                        </span>
                        <StatusBadge value={t.status} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ticket Detail & Conversation */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card lg:col-span-7">
            {!selectedTicket ? (
              <div className="flex h-80 flex-col items-center justify-center gap-2 text-center text-slate-400">
                <SupportIcon className="h-8 w-8 text-slate-300" />
                <p className="text-xs font-medium">
                  Select a ticket from the queue to inspect conversation and update status.
                </p>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#F3E8FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#26043A]">
                          {selectedTicket.category}
                        </span>
                        <StatusBadge value={selectedTicket.priority} />
                        <StatusBadge value={selectedTicket.status} />
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        {selectedTicket.subject}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Opened by <strong>{selectedTicket.createdBy.displayName}</strong>{' '}
                        {selectedTicket.createdBy.role ? `(${selectedTicket.createdBy.role})` : ''} ·{' '}
                        {new Date(selectedTicket.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {canManageSupport && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Ticket status"
                          value={selectedTicket.status}
                          onChange={(e) =>
                            handleUpdateTicketMeta(selectedTicket.id, {
                              status: e.target.value as SupportTicketStatus,
                            })
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
                        >
                          {Object.values(SupportTicketStatus).map((st) => (
                            <option key={st} value={st}>
                              {st.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Ticket priority"
                          value={selectedTicket.priority}
                          onChange={(e) =>
                            handleUpdateTicketMeta(selectedTicket.id, {
                              priority: e.target.value as SupportTicketPriority,
                            })
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
                        >
                          {Object.values(SupportTicketPriority).map((pr) => (
                            <option key={pr} value={pr}>
                              {pr}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Ticket assignee"
                          value={selectedTicket.assignedTo?.id ?? ''}
                          onChange={(e) =>
                            handleUpdateTicketMeta(selectedTicket.id, {
                              assignedToUserId: e.target.value || null,
                            })
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium"
                        >
                          <option value="">Unassigned</option>
                          {staffMembers.map((m) => (
                            <option key={m.user.id} value={m.user.id}>
                              {m.user.displayName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs text-slate-700">
                    {selectedTicket.description}
                  </div>

                  <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                    {(selectedTicket.messages ?? []).length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        No replies yet. Send a response below.
                      </p>
                    ) : (
                      (selectedTicket.messages ?? []).map((m) => {
                        const isSelf = m.senderUserId === principal.userId;
                        return (
                          <div
                            key={m.id}
                            className={`rounded-xl border p-3 text-xs ${
                              isSelf
                                ? 'border-[#00C853]/30 bg-[#E6FBF0]/60'
                                : 'border-slate-100 bg-white'
                            }`}
                          >
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-bold text-slate-900">
                                {m.senderName}{' '}
                                {m.senderRole ? (
                                  <span className="font-normal text-slate-400">
                                    ({m.senderRole})
                                  </span>
                                ) : null}
                              </span>
                              <span className="text-slate-400">
                                {new Date(m.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-slate-700">{m.message}</p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <form onSubmit={handleReply} className="flex gap-2 border-t border-slate-100 pt-3">
                  <input
                    type="text"
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write an encrypted support response..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !replyText.trim()}
                    className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#380954] disabled:opacity-50"
                  >
                    Send Reply
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeNav === 'support-incidents') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Incidents &amp; SOS Triage Queue ({filteredIncidents.length})
            </h2>
            <p className="text-xs text-slate-400">
              Acknowledge and record resolution notes for ride exceptions and safety alerts
            </p>
          </div>
          <select
            value={incidentFilter}
            onChange={(e) => setIncidentFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Incidents</option>
            <option value="OPEN">Open</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>

        {filteredIncidents.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
            No incidents match the selected status.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredIncidents.map((inc) => (
              <div
                key={inc.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-rose-100 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                        {inc.category}
                      </span>
                      <StatusBadge value={inc.status} />
                      <span className="text-[11px] text-slate-400">
                        {new Date(inc.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {inc.summary}
                    </p>
                    {inc.resolutionNotes && (
                      <p className="mt-1 text-[11px] text-emerald-700">
                        Resolution: {inc.resolutionNotes}
                      </p>
                    )}
                  </div>

                  {canManageIncidents && inc.status !== 'RESOLVED' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={resolutionDrafts[inc.id] ?? ''}
                        onChange={(e) =>
                          setResolutionDrafts((prev) => ({
                            ...prev,
                            [inc.id]: e.target.value,
                          }))
                        }
                        placeholder="Resolution notes..."
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                      />
                      {inc.status === 'OPEN' && (
                        <button
                          type="button"
                          onClick={() => handleIncidentAction(inc.id, 'ACKNOWLEDGED')}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-700 hover:bg-amber-100"
                        >
                          Acknowledge
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleIncidentAction(inc.id, 'RESOLVED')}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeNav === 'support-lookup') {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Parent, Child &amp; Ride Support Lookup
              </h2>
              <p className="text-xs text-slate-500">
                Data-minimized support search — sensitive phone/email/child names are masked and every lookup is audit-logged.
              </p>
            </div>
            <span className="rounded-full bg-[#E6FBF0] px-3 py-1 text-[11px] font-semibold text-[#059669]">
              Audit-Logged Access
            </span>
          </div>

          <form onSubmit={handleRunLookup} className="flex flex-wrap gap-2.5">
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Search parent name, child code (e.g. KID-001), driver name, route, or auto reg..."
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs focus:border-[#26043A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={lookupLoading}
              className="rounded-full bg-[#26043A] px-5 py-2.5 text-xs font-semibold text-white shadow-plum hover:bg-[#380954] disabled:opacity-50"
            >
              {lookupLoading ? 'Searching...' : 'Run Audited Lookup'}
            </button>
          </form>
        </div>

        {lookupResult && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
              <h3 className="mb-3 text-sm font-bold text-[#26043A]">
                Parents ({lookupResult.parents.length})
              </h3>
              {lookupResult.parents.length === 0 ? (
                <p className="text-xs text-slate-400">No matching parent records.</p>
              ) : (
                <div className="space-y-2.5">
                  {lookupResult.parents.map((p) => (
                    <div
                      key={p.userId}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <AvatarBadge name={p.displayName} />
                        <div>
                          <p className="font-bold text-slate-900">{p.displayName}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {p.maskedPhone ?? p.maskedEmail ?? 'Contact masked'} ·{' '}
                            {p.verifiedChildrenCount} verified child(ren)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNewOnBehalfUserId(p.userId);
                          setShowNewTicket(true);
                          onSwitchNav('support-tickets');
                        }}
                        className="rounded-lg border border-[#26043A]/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#26043A] hover:bg-[#F3E8FF]"
                      >
                        Open Ticket
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
              <h3 className="mb-3 text-sm font-bold text-[#26043A]">
                Children ({lookupResult.children.length})
              </h3>
              {lookupResult.children.length === 0 ? (
                <p className="text-xs text-slate-400">No matching child records.</p>
              ) : (
                <div className="space-y-2.5">
                  {lookupResult.children.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          <span className="mr-2 font-mono text-[#059669]">
                            {c.displayCode}
                          </span>
                          {c.maskedName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Zone: {c.pickupZone} · {c.verifiedGuardiansCount} verified guardian(s)
                        </p>
                      </div>
                      <StatusBadge value={c.isActive ? 'ACTIVE' : 'REVOKED'} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
              <h3 className="mb-3 text-sm font-bold text-[#26043A]">
                Auto Drivers ({lookupResult.drivers.length})
              </h3>
              {lookupResult.drivers.length === 0 ? (
                <p className="text-xs text-slate-400">No matching drivers.</p>
              ) : (
                <div className="space-y-2.5">
                  {lookupResult.drivers.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{d.displayName}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {d.maskedPhone ?? 'Phone masked'} · {d.availabilityStatus}
                        </p>
                      </div>
                      <StatusBadge value={d.verificationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
              <h3 className="mb-3 text-sm font-bold text-[#26043A]">
                Rides &amp; Journeys ({lookupResult.rides.length})
              </h3>
              {lookupResult.rides.length === 0 ? (
                <p className="text-xs text-slate-400">No matching rides.</p>
              ) : (
                <div className="space-y-2.5">
                  {lookupResult.rides.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          <span className="mr-1.5 font-mono text-[#059669]">
                            {r.reference}
                          </span>
                          {r.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.driverName} · Auto {r.autoRegistration}
                        </p>
                      </div>
                      <StatusBadge value={r.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeNav === 'support-trips') {
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    const formatClockTime = (iso: string | null) => {
      if (!iso) return '—';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDuration = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      if (m === 0) return `${s}s`;
      return `${m}m ${s}s`;
    };

    const recordedTelemetryTarget: LiveTelemetryTarget | null =
      selectedRecordedPoint &&
      selectedRecordedPoint.recordedLat !== null &&
      selectedRecordedPoint.recordedLng !== null
        ? {
            label: `Record Created (${selectedRecordedPoint.actionLabel}) · ${selectedRecordedPoint.student.childName}`,
            subtitle: `Assigned: ${selectedRecordedPoint.assignedPoint} · ${selectedRecordedPoint.student.onboardType}`,
            status: 'RECORDED',
            latitude: selectedRecordedPoint.recordedLat,
            longitude: selectedRecordedPoint.recordedLng,
            speedKmh: null,
            recordedAt: selectedRecordedPoint.recordedTime,
            freshness: 'LIVE',
          }
        : null;

    return (
      <div className="space-y-5">
        {/* Filter bar: Driver + Calendar Date */}
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="support-trip-driver-filter"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Auto Driver
              </label>
              <select
                id="support-trip-driver-filter"
                value={tripDriverFilter}
                onChange={(e) => {
                  setSelectedTrip(null);
                  setSelectedRecordedPoint(null);
                  setTripDriverFilter(e.target.value);
                }}
                className="h-9 min-w-[200px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-[#26043A] focus:bg-white focus:outline-none"
              >
                <option value="">All Auto Drivers</option>
                {tripDrivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="support-trip-date-filter"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Calendar Date
              </label>
              <input
                id="support-trip-date-filter"
                type="date"
                value={tripDateFilter}
                onChange={(e) => {
                  setSelectedTrip(null);
                  setSelectedRecordedPoint(null);
                  setTripDateFilter(e.target.value);
                }}
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-[#26043A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedTrip(null);
                  setSelectedRecordedPoint(null);
                  setTripDateFilter('');
                }}
                className={`h-9 rounded-xl px-3 text-xs font-bold transition ${
                  tripDateFilter === ''
                    ? 'bg-[#26043A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                All Dates
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTrip(null);
                  setSelectedRecordedPoint(null);
                  setTripDateFilter(todayStr);
                }}
                className={`h-9 rounded-xl px-3 text-xs font-bold transition ${
                  tripDateFilter === todayStr
                    ? 'bg-[#26043A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTrip(null);
                  setSelectedRecordedPoint(null);
                  setTripDateFilter(yesterdayStr);
                }}
                className={`h-9 rounded-xl px-3 text-xs font-bold transition ${
                  tripDateFilter === yesterdayStr
                    ? 'bg-[#26043A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Yesterday
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadSupportTrips(tripDriverFilter, tripDateFilter)}
            disabled={tripsLoading}
            className="h-9 rounded-xl bg-[#26043A] px-4 text-xs font-bold text-white transition hover:bg-[#3B0A59] disabled:opacity-50"
          >
            {tripsLoading ? 'Loading…' : 'Refresh Trips'}
          </button>
        </div>

        {/* Step 1: Trip Details list (when no trip is selected) */}
        {!selectedTrip ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#26043A]">
                  Driver Trip Details ({tripRecords.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Click any trip to inspect the 3-column Child Detail, Pick-up, and Drop table with actual record-created GPS locations.
                </p>
              </div>
              <AutoRickshawIcon className="h-5 w-5 text-[#26043A]" />
            </div>

            {tripsLoading ? (
              <p className="py-12 text-center text-xs text-slate-400">
                Loading driver trip records…
              </p>
            ) : tripRecords.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-400">
                No completed trips found for the selected driver and date filter.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {tripRecords.map((trip) => (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => {
                      setSelectedTrip(trip);
                      setSelectedRecordedPoint(null);
                    }}
                    className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left transition hover:border-[#26043A] hover:bg-white hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#26043A] px-2 py-0.5 text-[10px] font-bold text-white">
                            {trip.tripDate}
                          </span>
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            {trip.direction === 'DROP' ? 'Drop Trip' : 'Pick-up Trip'}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-extrabold text-slate-900 group-hover:text-[#26043A]">
                          Trip #{trip.tripNumber} · {trip.routeName}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-slate-600">
                          Driver: {trip.driverName}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#F3E8FF] px-2.5 py-1 text-[11px] font-bold text-[#26043A]">
                        Open Table →
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 text-[11px] font-semibold text-slate-600">
                      <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                        {formatClockTime(trip.startedAt)} → {formatClockTime(trip.completedAt)}
                      </span>
                      <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                        {formatDuration(trip.durationSeconds)}
                      </span>
                      <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                        Kids: {trip.handledKids}/{trip.totalKids}
                      </span>
                      <span className="rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                        Stops: {trip.completedStops}/{trip.totalStops}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Step 2: Selected Trip -> 3-column table + Record Created Location Map */
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#26043A]/20 bg-[#26043A] p-4 text-white shadow-card">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTrip(null);
                    setSelectedRecordedPoint(null);
                  }}
                  className="mb-2 inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                >
                  ← Back to Trip List
                </button>
                <h3 className="text-base font-extrabold">
                  Trip #{selectedTrip.tripNumber} · {selectedTrip.routeName}
                </h3>
                <p className="mt-0.5 text-xs text-purple-200">
                  {selectedTrip.tripDate} · Driver: {selectedTrip.driverName} ·{' '}
                  {formatClockTime(selectedTrip.startedAt)} →{' '}
                  {formatClockTime(selectedTrip.completedAt)} (
                  {formatDuration(selectedTrip.durationSeconds)}) · Kids:{' '}
                  {selectedTrip.handledKids}/{selectedTrip.totalKids}
                </p>
              </div>
              <StatusBadge
                value={selectedTrip.direction === 'DROP' ? 'DROP' : 'PICKUP'}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* 3-Column Child / Pick-up / Drop Table */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card lg:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#26043A]">
                      Child Pick-up &amp; Drop Table ({selectedTrip.studentSummaries.length})
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Click any Pick-up or Drop point &amp; time to inspect the actual GPS location where the record was created.
                    </p>
                  </div>
                </div>

                {selectedTrip.studentSummaries.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    No student records saved for this trip.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-[#26043A] text-white">
                        <tr>
                          <th className="px-3.5 py-3 font-bold">Child Detail</th>
                          <th className="px-3.5 py-3 font-bold">Pick-up</th>
                          <th className="px-3.5 py-3 font-bold">Drop</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {selectedTrip.studentSummaries.map((student, idx) => {
                          const isPickupSelected =
                            selectedRecordedPoint?.student.childId === student.childId &&
                            selectedRecordedPoint.actionLabel === 'Pick-up';
                          const isDropSelected =
                            selectedRecordedPoint?.student.childId === student.childId &&
                            selectedRecordedPoint.actionLabel === 'Drop';

                          return (
                            <tr
                              key={`${student.childId}-${idx}`}
                              className="hover:bg-slate-50/70"
                            >
                              {/* Column 1: Child Detail */}
                              <td className="px-3.5 py-3 align-top">
                                <p className="font-bold text-slate-900">
                                  {student.childName}
                                </p>
                                {student.childCode && (
                                  <p className="text-[11px] text-slate-500">
                                    ID: {student.childCode}
                                  </p>
                                )}
                                <span className="mt-1 inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                  {student.onboardType === 'ID_SCAN'
                                    ? 'ID Scan'
                                    : student.onboardType === 'MANUAL_CONFIRM'
                                      ? 'Parent Confirm'
                                      : 'Pending'}
                                </span>
                              </td>

                              {/* Column 2: Pick-up (Point & Time - clickable) */}
                              <td className="px-3.5 py-3 align-top">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedRecordedPoint({
                                      actionLabel: 'Pick-up',
                                      student,
                                      assignedPoint: student.pickupLocation || '—',
                                      recordedTime: student.pickupTime,
                                      recordedLat: student.pickupRecordedLat,
                                      recordedLng: student.pickupRecordedLng,
                                    })
                                  }
                                  className={`w-full rounded-xl border p-2 text-left transition ${
                                    isPickupSelected
                                      ? 'border-[#26043A] bg-[#F3E8FF]'
                                      : 'border-slate-200 bg-slate-50/70 hover:border-[#26043A]/60 hover:bg-white'
                                  }`}
                                >
                                  <p className="font-semibold text-slate-800">
                                    {student.pickupLocation || '—'}
                                  </p>
                                  <div className="mt-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-[#26043A]">
                                      {formatClockTime(student.pickupTime)}
                                    </span>
                                    <span className="text-[10px] font-bold text-emerald-700">
                                      {student.pickupRecordedLat !== null &&
                                      student.pickupRecordedLng !== null
                                        ? 'GPS Pin →'
                                        : 'No GPS'}
                                    </span>
                                  </div>
                                </button>
                              </td>

                              {/* Column 3: Drop (Point & Time - clickable) */}
                              <td className="px-3.5 py-3 align-top">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedRecordedPoint({
                                      actionLabel: 'Drop',
                                      student,
                                      assignedPoint: student.dropLocation || '—',
                                      recordedTime: student.dropTime,
                                      recordedLat: student.dropRecordedLat,
                                      recordedLng: student.dropRecordedLng,
                                    })
                                  }
                                  className={`w-full rounded-xl border p-2 text-left transition ${
                                    isDropSelected
                                      ? 'border-[#26043A] bg-[#F3E8FF]'
                                      : 'border-slate-200 bg-slate-50/70 hover:border-[#26043A]/60 hover:bg-white'
                                  }`}
                                >
                                  <p className="font-semibold text-slate-800">
                                    {student.dropLocation || '—'}
                                  </p>
                                  <div className="mt-1 flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-[#26043A]">
                                      {formatClockTime(student.dropTime)}
                                    </span>
                                    <span className="text-[10px] font-bold text-emerald-700">
                                      {student.dropRecordedLat !== null &&
                                      student.dropRecordedLng !== null
                                        ? 'GPS Pin →'
                                        : 'No GPS'}
                                    </span>
                                  </div>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Actual Record Created Location Map Panel */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-card">
                  <h4 className="text-sm font-bold text-[#26043A]">
                    Actual Record Created Location
                  </h4>
                  {!selectedRecordedPoint ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Click any Pick-up or Drop point &amp; time cell in the table to view the exact GPS coordinates where that record was created.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {selectedRecordedPoint.student.childName} (
                          {selectedRecordedPoint.actionLabel})
                        </span>
                        <span className="rounded-md bg-[#26043A] px-2 py-0.5 text-[10px] font-bold text-white">
                          {formatClockTime(selectedRecordedPoint.recordedTime)}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        <span className="font-semibold">Assigned Stop:</span>{' '}
                        {selectedRecordedPoint.assignedPoint}
                      </p>
                      <p className="font-mono text-[11px] font-bold text-emerald-800">
                        {selectedRecordedPoint.recordedLat !== null &&
                        selectedRecordedPoint.recordedLng !== null
                          ? `Recorded GPS: ${selectedRecordedPoint.recordedLat.toFixed(5)}, ${selectedRecordedPoint.recordedLng.toFixed(5)}`
                          : 'No GPS coordinates were captured when this record was created.'}
                      </p>
                    </div>
                  )}
                </div>

                {recordedTelemetryTarget ? (
                  <LiveMapCanvas
                    selectedJourney={null}
                    telemetryOverride={recordedTelemetryTarget}
                    mapConfig={mapConfig}
                    activeRidesCount={1}
                  />
                ) : (
                  <div className="flex h-[260px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    {selectedRecordedPoint
                      ? 'Record created GPS coordinates are unavailable for this event.'
                      : 'Select a Pick-up or Drop cell to plot the actual record-created GPS pin on Google Maps.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // support-live-monitor
  const allLiveItems: LiveTelemetryTarget[] = [
    ...(liveRides?.journeys ?? []).map((j) => ({
      label: `Auto ${j.autoRegistration}`,
      subtitle: `${j.routeCode} · ${j.driverName}`,
      status: j.status,
      latitude: j.latestLocation?.latitude ?? null,
      longitude: j.latestLocation?.longitude ?? null,
      speedKmh: j.latestLocation?.speedKmh ?? null,
      recordedAt: j.latestLocation?.recordedAt ?? null,
      freshness: j.freshness,
    })),
    ...(liveRides?.recurringRides ?? []).map((r) => ({
      label: `${r.routeCode} (${r.direction})`,
      subtitle: r.driverName,
      status: r.status,
      latitude: r.latitude,
      longitude: r.longitude,
      speedKmh: r.speedKmh,
      recordedAt: r.recordedAt,
      freshness: r.freshness,
    })),
    ...(liveRides?.directRides ?? []).map((d) => ({
      label: `Direct ${d.childDisplayCode}`,
      subtitle: `${d.driverName ?? 'Unassigned'} · ${d.autoRegistration ?? 'Pending'}`,
      status: d.status,
      latitude: d.latitude,
      longitude: d.longitude,
      speedKmh: null,
      recordedAt: d.recordedAt,
      freshness: d.freshness,
    })),
  ];

  const activeTarget = selectedTelemetry ?? allLiveItems[0] ?? null;
  const activeCount =
    (liveRides?.journeys.filter((j) => j.status === 'ACTIVE').length ?? 0) +
    (liveRides?.recurringRides.length ?? 0) +
    (liveRides?.directRides.length ?? 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card lg:col-span-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#26043A]">
            Live Rides Monitor ({allLiveItems.length})
          </h3>
          <TrackingIcon className="h-4 w-4 text-[#059669]" />
        </div>
        {allLiveItems.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-400">
            No active or published auto rides right now.
          </p>
        ) : (
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {allLiveItems.map((item, idx) => (
              <button
                key={`${item.label}-${idx}`}
                type="button"
                onClick={() => setSelectedTelemetry(item)}
                className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                  activeTarget?.label === item.label
                    ? 'border-[#26043A] bg-[#F3E8FF]/60'
                    : 'border-slate-100 bg-slate-50/70 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{item.label}</span>
                  <StatusBadge value={item.freshness ?? item.status} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{item.subtitle}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-8">
        <LiveMapCanvas
          selectedJourney={null}
          telemetryOverride={activeTarget}
          mapConfig={mapConfig}
          activeRidesCount={activeCount}
        />
      </div>
    </div>
  );
}
