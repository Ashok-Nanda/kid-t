'use client';

import React, { FormEvent, useState } from 'react';
import { hasPermission, Permission } from '@kid-t/shared';
import { adminApi } from '@/lib/api-client';
import { PlusIcon } from '@/components/Icons';
import {
  MapView,
  SectionCard,
  StatusBadge,
  TableActionButton,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function TrackingPage() {
  const {
    accessToken,
    principal,
    routes,
    drivers,
    autos,
    childrenList,
    journeys,
    incidents,
    openAlerts,
    mapConfig,
    reloadAll,
    setBanner,
    setError,
  } = usePanel();

  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);
  const [showCreateRide, setShowCreateRide] = useState(false);
  const [jRouteId, setJRouteId] = useState('');
  const [jDriverId, setJDriverId] = useState('');
  const [jAutoId, setJAutoId] = useState('');
  const [jChildId, setJChildId] = useState('');

  if (!principal || !accessToken) return null;

  const canManageJourneys = hasPermission(principal.role, Permission.JOURNEY_MANAGE);
  const canManageIncidents = hasPermission(principal.role, Permission.INCIDENT_MANAGE);
  const activeRides = journeys.filter((j) => j.status === 'ACTIVE').length;

  const selectedJourney =
    journeys.find((j) => j.id === selectedJourneyId) ??
    journeys.find((j) => j.status === 'ACTIVE') ??
    journeys[0] ??
    null;

  const fallbackRoute = routes.find((r) =>
    (r.stops ?? []).some((s) => s.latitude != null && s.longitude != null),
  );
  const fallbackStop = fallbackRoute?.stops?.find(
    (s) => s.latitude != null && s.longitude != null,
  );
  const routePreviewTelemetry =
    !selectedJourney && fallbackRoute && fallbackStop
      ? {
          label: `Route ${fallbackRoute.code}`,
          subtitle: `${fallbackStop.name} · No active ride yet`,
          status: 'STANDBY',
          latitude: fallbackStop.latitude,
          longitude: fallbackStop.longitude,
          speedKmh: null,
          recordedAt: null,
          freshness: 'UNAVAILABLE' as const,
        }
      : null;

  async function handleCreateRide(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    try {
      const routeId = jRouteId || routes[0]?.id;
      const driverId = jDriverId || drivers[0]?.id;
      const vehicleId = jAutoId || autos[0]?.id;
      const childId = jChildId || childrenList[0]?.id;
      if (!routeId || !driverId || !vehicleId || !childId) {
        throw new Error('Route, driver, approved auto, and child are required.');
      }
      await adminApi.createJourney(accessToken, {
        routeId,
        driverId,
        vehicleId,
        serviceDate: new Date().toISOString(),
        passengerChildIds: [childId],
      });
      setShowCreateRide(false);
      setBanner('Auto ride planned.');
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ride.');
    }
  }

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

  async function handleUpdateIncident(
    id: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.updateIncident(
        accessToken,
        id,
        status,
        status === 'RESOLVED' ? 'Resolved by Kid T Admin.' : undefined,
      );
      setBanner(`Alert marked ${status}.`);
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live • Active-Only Policy
          </span>
          <span className="text-xs text-slate-500">
            {activeRides} active auto ride(s) streaming
          </span>
        </div>
        {canManageJourneys && (
          <button
            type="button"
            onClick={() => setShowCreateRide((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Assign Auto Ride</span>
          </button>
        )}
      </div>

      {showCreateRide && canManageJourneys && (
        <form
          onSubmit={handleCreateRide}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-sky-100 bg-white p-5 shadow-card sm:grid-cols-5"
        >
          <select
            value={jRouteId || routes[0]?.id || ''}
            onChange={(e) => setJRouteId(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} — {r.name}
              </option>
            ))}
          </select>
          <select
            value={jDriverId || drivers[0]?.id || ''}
            onChange={(e) => setJDriverId(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
          >
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.user.displayName}
              </option>
            ))}
          </select>
          <select
            value={jAutoId || autos[0]?.id || ''}
            onChange={(e) => setJAutoId(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
          >
            {autos.map((v) => (
              <option key={v.id} value={v.id}>
                Auto {v.registrationNumber}
              </option>
            ))}
          </select>
          <select
            value={jChildId || childrenList[0]?.id || ''}
            onChange={(e) => setJChildId(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
          >
            {childrenList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Create Ride
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SectionCard
          title={`Journeys (${journeys.length})`}
          subtitle="Select a ride to focus on the live map"
          className="lg:col-span-4"
        >
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {journeys.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No journeys found.
              </p>
            ) : (
              journeys.map((j) => {
                const isSelected = selectedJourney?.id === j.id;
                const dotCls =
                  j.status === 'ACTIVE'
                    ? 'bg-emerald-500'
                    : j.status === 'COMPLETED'
                      ? 'bg-sky-500'
                      : 'bg-amber-400';
                return (
                  <div
                    key={j.id}
                    onClick={() => setSelectedJourneyId(j.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-[#26043A] bg-[#F3E8FF]/60 ring-1 ring-[#26043A]/15'
                        : 'border-slate-100 bg-slate-50/60 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${dotCls}`} />
                        <span className="text-xs font-bold text-slate-900">
                          {j.route?.code}
                        </span>
                      </div>
                      <StatusBadge
                        value={j.status === 'ACTIVE' ? 'On Route' : j.status}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                      Auto {j.vehicle?.registrationNumber}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {j.driver?.user?.displayName} · {(j.passengers ?? []).length}{' '}
                      child
                    </p>
                    {canManageJourneys && j.status === 'PLANNED' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handlePublishRide(j.id);
                        }}
                        className="mt-2.5 w-full rounded-full bg-[#26043A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#380954]"
                      >
                        Publish to Auto Driver
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </SectionCard>

        <div className="space-y-5 lg:col-span-8">
          <MapView
            title="Live Auto Telemetry Map"
            subtitle="Real-time GPS tracking for active authorized rides"
            selectedJourney={selectedJourney}
            telemetryOverride={routePreviewTelemetry}
            mapConfig={mapConfig}
            activeRidesCount={activeRides}
          />

          <SectionCard
            title={`Safety Alerts & Incident Escalations (${incidents.length})`}
            subtitle={`${openAlerts} unresolved`}
          >
            {incidents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400">
                All clear — no active safety incidents reported.
              </p>
            ) : (
              <div className="space-y-2.5">
                {incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="mr-2 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-700">
                        {inc.category}
                      </span>
                      <span className="font-medium text-slate-800">
                        {inc.summary}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={inc.status} />
                      {canManageIncidents && inc.status === 'OPEN' && (
                        <TableActionButton
                          label="Acknowledge"
                          tone="warning"
                          onClick={() =>
                            void handleUpdateIncident(inc.id, 'ACKNOWLEDGED')
                          }
                        />
                      )}
                      {canManageIncidents && inc.status !== 'RESOLVED' && (
                        <TableActionButton
                          label="Resolve"
                          tone="success"
                          onClick={() =>
                            void handleUpdateIncident(inc.id, 'RESOLVED')
                          }
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
