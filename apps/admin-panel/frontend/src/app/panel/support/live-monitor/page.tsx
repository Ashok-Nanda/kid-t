'use client';

import React, { useState } from 'react';
import { type LiveTelemetryTarget } from '@/components/LiveMapCanvas';
import { TrackingIcon } from '@/components/Icons';
import { MapView, SectionCard, StatusBadge } from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function SupportLiveMonitorPage() {
  const { supportLiveRides: liveRides, mapConfig } = usePanel();
  const [selectedTelemetry, setSelectedTelemetry] =
    useState<LiveTelemetryTarget | null>(null);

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
      <SectionCard
        title={`Live Rides Monitor (${allLiveItems.length})`}
        actions={<TrackingIcon className="h-4 w-4 text-[#059669]" />}
        className="lg:col-span-4"
      >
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
                <p className="mt-1 text-[11px] text-slate-500">
                  {item.subtitle}
                </p>
              </button>
            ))}
          </div>
        )}
      </SectionCard>

      <div className="lg:col-span-8">
        <MapView
          title="Support Live Telemetry Map"
          subtitle="Real-time GPS freshness for active support calls"
          selectedJourney={null}
          telemetryOverride={activeTarget}
          mapConfig={mapConfig}
          activeRidesCount={activeCount}
        />
      </div>
    </div>
  );
}
