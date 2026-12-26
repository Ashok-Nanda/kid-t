'use client';

import React, { useMemo, useState } from 'react';
import { hasPermission, Permission } from '@kid-t/shared';
import { adminApi, type JourneyRecord } from '@/lib/api-client';
import { AutoRideOverviewChart } from '@/components/Charts';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  CheckCircleIcon,
  ChildrenIcon,
} from '@/components/Icons';
import {
  Badge,
  MetricStrip,
  SectionCard,
  SlideOverDrawer,
  StatCard,
  StatusBadge,
  TableActionButton,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function DashboardPage() {
  const {
    accessToken,
    principal,
    analytics,
    reportRange,
    changeReportRange,
    childrenList,
    autos,
    journeys,
    auditEvents,
    openAlerts,
    reloadAll,
    navigateTo,
    setBanner,
    setError,
  } = usePanel();

  const [journeyFilter, setJourneyFilter] = useState<'ALL' | 'ACTIVE' | 'PLANNED' | 'COMPLETED'>('ALL');
  const [selectedJourney, setSelectedJourney] = useState<JourneyRecord | null>(null);

  const filteredJourneys = useMemo(() => {
    if (journeyFilter === 'ALL') return journeys;
    return journeys.filter((j) => j.status === journeyFilter);
  }, [journeys, journeyFilter]);

  if (!principal || !accessToken) return null;

  const canReadAudit = hasPermission(principal.role, Permission.AUDIT_READ);
  const canManageJourneys = hasPermission(principal.role, Permission.JOURNEY_MANAGE);
  const summary = analytics?.summary;
  const activeRides = journeys.filter((j) => j.status === 'ACTIVE').length;
  const approvedAutos = autos.filter((v) => v.status === 'APPROVED').length;
  const pendingAutos = autos.filter((v) => v.status === 'PENDING').length;

  async function handlePublishRide(id: string) {
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.publishJourney(accessToken, id);
      setBanner('Auto ride published to assigned driver.');
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish ride.');
    }
  }

  return (
    <div className="space-y-6">
      <MetricStrip columns={4}>
        <StatCard
          label="Registered Children"
          value={summary?.totalChildren ?? childrenList.length}
          hint={`${summary?.verifiedChildLinks ?? 0} verified guardian links`}
          tone="emerald"
          icon={<ChildrenIcon className="h-4 w-4" />}
          onClick={() => navigateTo('parents')}
        />
        <StatCard
          label="Approved Autos"
          value={summary?.approvedVehicles ?? approvedAutos}
          hint={`${summary?.pendingVehicles ?? pendingAutos} pending · ${summary?.approvedDrivers ?? 0} verified drivers`}
          tone="plum"
          icon={<AutoRickshawIcon className="h-4 w-4" />}
          onClick={() => navigateTo('drivers')}
        />
        <StatCard
          label="Active Auto Rides"
          value={
            (summary?.activeJourneys ?? activeRides) +
            (summary?.activeRecurringRides ?? 0) +
            (summary?.activeDirectRides ?? 0)
          }
          hint={`${summary?.totalRidesAll ?? journeys.length} total recorded rides`}
          tone="emerald"
          delta="Live GPS"
          icon={<CheckCircleIcon className="h-4 w-4" />}
          onClick={() => navigateTo('tracking')}
        />
        <StatCard
          label="Unresolved Alerts"
          value={openAlerts}
          hint={`${summary?.openSupportTickets ?? 0} open support tickets`}
          tone={openAlerts > 0 ? 'rose' : 'default'}
          icon={<AlertTriangleIcon className="h-4 w-4" />}
          onClick={() => navigateTo('tracking')}
        />
      </MetricStrip>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AutoRideOverviewChart
            series={analytics?.dailySeries ?? []}
            range={reportRange}
            onRangeChange={changeReportRange}
          />
        </div>

        <SectionCard
          title="Recent Audit Activity"
          dividedHeader
          actions={
            canReadAudit ? (
              <button
                type="button"
                onClick={() => navigateTo('settings')}
                className="text-xs font-semibold text-[#26043A] hover:underline"
              >
                View All →
              </button>
            ) : undefined
          }
        >
          {auditEvents.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8C939D]">
              {canReadAudit
                ? 'No recent operational activity logged yet.'
                : 'Audit timeline requires AUDIT_READ permission.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E8E8E4]">
              {auditEvents.slice(0, 6).map((evt) => {
                const dotColor =
                  evt.outcome === 'SUCCESS' ? 'bg-[#16A34A]' : 'bg-[#D97706]';
                const readableAction = evt.action
                  .replace(/[._]/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase());
                return (
                  <div
                    key={evt.id}
                    className="flex items-start justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dotColor}`}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#111315]">
                          {readableAction}
                        </p>
                        <p className="text-[11px] text-[#5C626B]">
                          {evt.resourceType}
                          {evt.actorRole ? ` · ${evt.actorRole}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-[#8C939D] tabular-nums">
                      {new Date(evt.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Scheduled & Active Journeys"
        badge={<Badge tone="neutral">{filteredJourneys.length}</Badge>}
        subtitle="Inspect route assignments, publish planned rides, or open live tracking"
        dividedHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              activeTab={journeyFilter}
              onChange={setJourneyFilter}
              tabs={[
                { key: 'ALL', label: 'All', count: journeys.length },
                {
                  key: 'ACTIVE',
                  label: 'Active',
                  count: journeys.filter((j) => j.status === 'ACTIVE').length,
                },
                {
                  key: 'PLANNED',
                  label: 'Planned',
                  count: journeys.filter((j) => j.status === 'PLANNED').length,
                },
                {
                  key: 'COMPLETED',
                  label: 'Completed',
                  count: journeys.filter((j) => j.status === 'COMPLETED').length,
                },
              ]}
            />
            <button
              type="button"
              onClick={() => navigateTo('tracking')}
              className="rounded-lg border border-[#E8E8E4] bg-white px-3 py-1.5 text-xs font-semibold text-[#111315] transition hover:bg-[#F7F7F5]"
            >
              Open Live Tracking →
            </button>
          </div>
        }
      >
        {filteredJourneys.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E8E8E4] bg-[#F7F7F5]/60 py-8 text-center text-xs text-[#8C939D]">
            No journeys match this filter.
          </p>
        ) : (
          <div className="divide-y divide-[#E8E8E4] overflow-hidden rounded-xl border border-[#E8E8E4]">
            {filteredJourneys.slice(0, 6).map((j) => (
              <div
                key={j.id}
                onClick={() => setSelectedJourney(j)}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 transition hover:bg-[#F7F7F5]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#111315]">
                    <span className="mr-2 rounded bg-[#F7F7F5] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#26043A] ring-1 ring-inset ring-[#E8E8E4]">
                      {j.route?.code}
                    </span>
                    {j.route?.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#5C626B] tabular-nums">
                    Auto {j.vehicle?.registrationNumber} ·{' '}
                    {j.driver?.user?.displayName} · {(j.passengers ?? []).length}{' '}
                    child
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge value={j.status} />
                  {canManageJourneys && j.status === 'PLANNED' && (
                    <TableActionButton
                      label="Publish"
                      tone="primary"
                      onClick={() => void handlePublishRide(j.id)}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SlideOverDrawer
        open={Boolean(selectedJourney)}
        onClose={() => setSelectedJourney(null)}
        title={
          selectedJourney
            ? `${selectedJourney.route?.code ?? ''} ${selectedJourney.route?.name ?? 'Journey'}`
            : 'Journey'
        }
        subtitle={
          selectedJourney
            ? `Auto ${selectedJourney.vehicle?.registrationNumber ?? '—'} · ${selectedJourney.driver?.user?.displayName ?? '—'}`
            : undefined
        }
        badge={
          selectedJourney ? <StatusBadge value={selectedJourney.status} /> : undefined
        }
        footer={
          selectedJourney && (
            <>
              {canManageJourneys && selectedJourney.status === 'PLANNED' && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedJourney.id;
                    setSelectedJourney(null);
                    void handlePublishRide(id);
                  }}
                  className="rounded-lg bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#380954]"
                >
                  Publish to Driver
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedJourney(null);
                  navigateTo('tracking');
                }}
                className="rounded-lg border border-[#E8E8E4] bg-white px-3.5 py-2 text-xs font-semibold text-[#111315] hover:bg-[#F7F7F5]"
              >
                Open Live Map →
              </button>
            </>
          )
        }
      >
        {selectedJourney && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-[#8C939D]">Driver</p>
                <p className="mt-1 font-semibold text-[#111315]">
                  {selectedJourney.driver?.user?.displayName ?? 'Unassigned'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E8E8E4] bg-[#F7F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-[#8C939D]">Auto</p>
                <p className="mt-1 font-semibold text-[#111315] tabular-nums">
                  {selectedJourney.vehicle?.registrationNumber ?? '—'}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#5C626B]">
                Assigned Children ({(selectedJourney.passengers ?? []).length})
              </p>
              {(selectedJourney.passengers ?? []).length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E8E8E4] py-6 text-center text-[#8C939D]">
                  No children attached to this journey yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E8E8E4] rounded-xl border border-[#E8E8E4]">
                  {(selectedJourney.passengers ?? []).map((p) => {
                    const matchedChild = childrenList.find(
                      (c) => c.id === p.childId,
                    );
                    return (
                      <div
                        key={p.childId}
                        className="flex items-center justify-between px-3.5 py-2.5"
                      >
                        <span className="font-semibold text-[#111315]">
                          {matchedChild?.fullName ?? p.childId}
                        </span>
                        <Badge tone="neutral">
                          {matchedChild?.displayCode ?? 'Assigned'}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
