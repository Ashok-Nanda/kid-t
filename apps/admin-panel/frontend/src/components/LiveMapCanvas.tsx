'use client';

import React, { useState } from 'react';
import type { ClientMapConfig, JourneyRecord } from '@/lib/api-client';
import { requestCameraPermission } from '@/lib/mediaPermissions';
import { AutoRickshawIcon } from './Icons';

export interface LiveTelemetryTarget {
  label: string;
  subtitle: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  speedKmh: number | null;
  recordedAt: string | null;
  freshness?: 'LIVE' | 'STALE' | 'UNAVAILABLE';
}

export function LiveMapCanvas({
  selectedJourney,
  telemetryOverride,
  mapConfig,
  activeRidesCount,
}: {
  selectedJourney: JourneyRecord | null;
  telemetryOverride?: LiveTelemetryTarget | null;
  mapConfig?: ClientMapConfig | null;
  activeRidesCount: number;
}) {
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [providerOverride, setProviderOverride] = useState<'GOOGLE_MAPS' | 'OPENSTREETMAP' | null>('OPENSTREETMAP');

  const latestSample = selectedJourney?.locationSamples?.[0] ?? null;
  const firstStop = selectedJourney?.route?.stops?.[0] ?? null;

  const target: LiveTelemetryTarget | null = telemetryOverride
    ? telemetryOverride
    : selectedJourney
      ? {
          label: `Auto ${selectedJourney.vehicle?.registrationNumber ?? 'Unassigned'}`,
          subtitle: `${selectedJourney.route?.code ?? 'Route'} · ${selectedJourney.driver?.user?.displayName ?? 'Driver'}`,
          status: selectedJourney.status,
          latitude: latestSample?.latitude ?? firstStop?.latitude ?? null,
          longitude: latestSample?.longitude ?? firstStop?.longitude ?? null,
          speedKmh: latestSample?.speedKmh ?? null,
          recordedAt: latestSample?.recordedAt ?? null,
          freshness: latestSample ? 'LIVE' : 'UNAVAILABLE',
        }
      : null;

  const hasCoords =
    target !== null &&
    target.latitude !== null &&
    target.longitude !== null;

  const activeMapProvider =
    providerOverride ?? mapConfig?.provider ?? 'GOOGLE_MAPS';
  const embedUrl =
    hasCoords && target
      ? activeMapProvider === 'OPENSTREETMAP'
        ? `https://www.openstreetmap.org/export/embed.html?bbox=${target.longitude! - 0.01},${target.latitude! - 0.01},${target.longitude! + 0.01},${target.latitude! + 0.01}&layer=mapnik&marker=${target.latitude},${target.longitude}`
        : `https://maps.google.com/maps?q=${target.latitude},${target.longitude}&z=14&output=embed`
      : null;

  const isLive = target?.status === 'ACTIVE';

  async function handleCheckCameraPermission() {
    const res = await requestCameraPermission();
    setCameraStatus(res.granted ? 'granted' : 'denied');
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#EEF7F1]">
      {/* Top-left floating live indicator */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#26043A] shadow-sm backdrop-blur">
        <span
          className={`h-2 w-2 rounded-full ${
            activeRidesCount > 0 ? 'animate-pulse bg-[#00C853]' : 'bg-amber-400'
          }`}
        />
        <span>
          {activeRidesCount > 0
            ? `Live • ${activeRidesCount} Active Auto${activeRidesCount > 1 ? 's' : ''}`
            : 'Active-Only GPS • Standby'}
        </span>
      </div>

      {/* Floating Auto Callout Card */}
      {target && (
        <div className="absolute right-4 top-4 z-10 w-64 rounded-2xl border border-[#E5E7EB] bg-white/95 p-3 shadow-lg backdrop-blur">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
              <AutoRickshawIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <p className="truncate font-mono text-xs font-bold text-[#26043A]">
                  {target.label}
                </p>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    isLive
                      ? 'bg-[#E6FBF0] text-[#059669]'
                      : 'bg-[#F3E8FF] text-[#26043A]'
                  }`}
                >
                  {target.freshness ?? target.status}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
                {target.subtitle}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                <span>
                  Speed:{' '}
                  <strong className="text-slate-800">
                    {target.speedKmh !== null
                      ? `${Math.round(target.speedKmh)} km/h`
                      : 'N/A'}
                  </strong>
                </span>
                <span>
                  Last Ping:{' '}
                  <strong className="text-slate-800">
                    {target.recordedAt
                      ? new Date(target.recordedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'No GPS yet'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {embedUrl ? (
        <iframe
          title="Kid T Live Google Map"
          src={embedUrl}
          loading="lazy"
          allow="geolocation; camera"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[340px] w-full border-0"
        />
      ) : (
        <div className="flex h-[340px] flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F3E8FF]/40 via-[#EEF7F1] to-white px-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#26043A] shadow-sm">
            <AutoRickshawIcon className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-[#26043A]">
            No GPS Coordinates Available Yet
          </p>
          <p className="max-w-sm text-xs text-slate-500">
            Coordinates appear automatically when an active auto ride streams GPS telemetry or when a selected route has stops configured.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE6F0] bg-white/95 px-4 py-2 text-[11px] text-slate-500">
        <span>
          Privacy Guard:{' '}
          <strong className="text-slate-700">
            Location streams only during active auto rides
          </strong>
        </span>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FB] p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setProviderOverride('GOOGLE_MAPS')}
              className={`rounded-full px-2 py-0.5 transition ${
                activeMapProvider === 'GOOGLE_MAPS'
                  ? 'bg-[#26043A] text-white'
                  : 'text-slate-600 hover:text-[#26043A]'
              }`}
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => setProviderOverride('OPENSTREETMAP')}
              className={`rounded-full px-2 py-0.5 transition ${
                activeMapProvider === 'OPENSTREETMAP'
                  ? 'bg-[#26043A] text-white'
                  : 'text-slate-600 hover:text-[#26043A]'
              }`}
            >
              OSM
            </button>
          </div>
          <button
            type="button"
            onClick={handleCheckCameraPermission}
            className="rounded-full border border-[#E5E7EB] bg-[#FAF7FD] px-2.5 py-0.5 text-[10px] font-bold text-[#26043A] transition hover:bg-[#F3E8FF]"
          >
            {cameraStatus === 'granted'
              ? 'Camera Ready ✓'
              : cameraStatus === 'denied'
                ? 'Camera Blocked'
                : 'Allow Camera'}
          </button>
          <span className="font-mono text-[10px] text-slate-400">
            {hasCoords && target
              ? `${target.latitude!.toFixed(4)}, ${target.longitude!.toFixed(4)}`
              : 'Awaiting telemetry'}
          </span>
        </div>
      </div>
    </div>
  );
}
