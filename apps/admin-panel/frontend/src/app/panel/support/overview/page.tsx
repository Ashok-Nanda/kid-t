'use client';

import React from 'react';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  BellIcon,
  TicketIcon,
} from '@/components/Icons';
import { MetricStrip, SectionCard, StatCard, StatusBadge } from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function SupportOverviewPage() {
  const {
    supportOverview: overview,
    supportTickets: tickets,
    incidents,
    selectTicket,
    navigateTo,
  } = usePanel();

  const activeTotal =
    (overview?.activeJourneys ?? 0) +
    (overview?.activeRecurringRides ?? 0) +
    (overview?.activeDirectRides ?? 0);

  return (
    <div className="space-y-6">
      <MetricStrip columns={4}>
        <StatCard
          label="Open Support Tickets"
          value={overview?.openTickets ?? 0}
          hint={`${overview?.inProgressTickets ?? 0} in progress · ${overview?.unassignedTickets ?? 0} unassigned`}
          tone="emerald"
          icon={<TicketIcon className="h-4 w-4" />}
          onClick={() => navigateTo('support-tickets')}
        />
        <StatCard
          label="Unresolved Safety Alerts"
          value={overview?.openIncidents ?? 0}
          hint={`${overview?.acknowledgedIncidents ?? 0} acknowledged · ${overview?.urgentTickets ?? 0} urgent tickets`}
          tone={(overview?.openIncidents ?? 0) > 0 ? 'rose' : 'default'}
          icon={<AlertTriangleIcon className="h-4 w-4" />}
          onClick={() => navigateTo('support-incidents')}
        />
        <StatCard
          label="Active Auto Rides Now"
          value={activeTotal}
          hint={`${overview?.pendingManualConfirmations ?? 0} pending manual confirmations`}
          tone="plum"
          delta="Live"
          icon={<AutoRickshawIcon className="h-4 w-4" />}
          onClick={() => navigateTo('support-live-monitor')}
        />
        <StatCard
          label="Failed Push Deliveries"
          value={overview?.failedDeliveries ?? 0}
          hint={`${overview?.resolvedTickets ?? 0} tickets resolved`}
          tone={(overview?.failedDeliveries ?? 0) > 0 ? 'amber' : 'emerald'}
          icon={<BellIcon className="h-4 w-4" />}
        />
      </MetricStrip>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title={`Priority Support Queue (${tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length})`}
          actions={
            <button
              type="button"
              onClick={() => navigateTo('support-tickets')}
              className="text-xs font-semibold text-[#059669] hover:underline"
            >
              Open Ticket Desk →
            </button>
          }
        >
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
                    await selectTicket(t.id);
                    navigateTo('support-tickets');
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
        </SectionCard>

        <SectionCard
          title={`Safety Incidents & SOS Triage (${incidents.filter((i) => i.status !== 'RESOLVED').length} open)`}
          actions={
            <button
              type="button"
              onClick={() => navigateTo('support-incidents')}
              className="text-xs font-semibold text-[#059669] hover:underline"
            >
              Open Incident Queue →
            </button>
          }
        >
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
        </SectionCard>
      </div>
    </div>
  );
}
