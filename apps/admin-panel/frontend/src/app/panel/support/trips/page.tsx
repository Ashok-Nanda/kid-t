'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  supportApi,
  type SupportTripRecord,
  type SupportTripStudentSummary,
} from '@/lib/api-client';
import { type LiveTelemetryTarget } from '@/components/LiveMapCanvas';
import { AutoRickshawIcon } from '@/components/Icons';
import {
  ExportButton,
  exportRowsToCsv,
  MapView,
  SectionCard,
  StatusBadge,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function SupportTripsPage() {
  const { accessToken, mapConfig, setError } = usePanel();

  const [tripDriverFilter, setTripDriverFilter] = useState('');
  const [tripDateFilter, setTripDateFilter] = useState('');
  const [tripDrivers, setTripDrivers] = useState<
    Array<{ id: string; displayName: string }>
  >([]);
  const [tripRecords, setTripRecords] = useState<SupportTripRecord[]>([]);
  const [tripsLoading, setTripsLoading] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<SupportTripRecord | null>(
    null,
  );
  const [selectedRecordedPoint, setSelectedRecordedPoint] = useState<{
    actionLabel: 'Pick-up' | 'Drop';
    student: SupportTripStudentSummary;
    assignedPoint: string;
    recordedTime: string | null;
    recordedLat: number | null;
    recordedLng: number | null;
  } | null>(null);

  const loadSupportTrips = useCallback(
    async (driverId: string, date: string) => {
      if (!accessToken) return;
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
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load driver trip history.',
        );
      } finally {
        setTripsLoading(false);
      }
    },
    [accessToken, setError],
  );

  useEffect(() => {
    void loadSupportTrips(tripDriverFilter, tripDateFilter);
  }, [loadSupportTrips, tripDriverFilter, tripDateFilter]);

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
            {[
              { label: 'All Dates', value: '' },
              { label: 'Today', value: todayStr },
              { label: 'Yesterday', value: yesterdayStr },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => {
                  setSelectedTrip(null);
                  setSelectedRecordedPoint(null);
                  setTripDateFilter(btn.value);
                }}
                className={`h-9 rounded-xl px-3 text-xs font-bold transition ${
                  tripDateFilter === btn.value
                    ? 'bg-[#26043A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton
            disabled={tripRecords.length === 0}
            onExport={() =>
              exportRowsToCsv(
                'kid-t-driver-trips',
                ['Date', 'Trip #', 'Route', 'Driver', 'Direction', 'Handled Kids', 'Total Kids'],
                tripRecords.map((t) => [
                  t.tripDate,
                  t.tripNumber,
                  t.routeName,
                  t.driverName,
                  t.direction,
                  t.handledKids,
                  t.totalKids,
                ]),
              )
            }
          />
          <button
            type="button"
            onClick={() => void loadSupportTrips(tripDriverFilter, tripDateFilter)}
            disabled={tripsLoading}
            className="h-9 rounded-xl bg-[#26043A] px-4 text-xs font-bold text-white transition hover:bg-[#3B0A59] disabled:opacity-50"
          >
            {tripsLoading ? 'Loading…' : 'Refresh Trips'}
          </button>
        </div>
      </div>

      {!selectedTrip ? (
        <SectionCard
          title={`Driver Trip Details (${tripRecords.length})`}
          subtitle="Click any trip to inspect the 3-column Child Detail, Pick-up, and Drop table with actual record-created GPS locations."
          actions={<AutoRickshawIcon className="h-5 w-5 text-[#26043A]" />}
        >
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
                          {trip.direction === 'DROP'
                            ? 'Drop Trip'
                            : 'Pick-up Trip'}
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
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                      {formatClockTime(trip.startedAt)} →{' '}
                      {formatClockTime(trip.completedAt)}
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                      {formatDuration(trip.durationSeconds)}
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                      Kids: {trip.handledKids}/{trip.totalKids}
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                      Stops: {trip.completedStops}/{trip.totalStops}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </SectionCard>
      ) : (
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
            <SectionCard
              title={`Child Pick-up & Drop Table (${selectedTrip.studentSummaries.length})`}
              subtitle="Click any Pick-up or Drop point & time to inspect the actual GPS location where the record was created."
              className="lg:col-span-7"
            >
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
                          selectedRecordedPoint?.student.childId ===
                            student.childId &&
                          selectedRecordedPoint.actionLabel === 'Pick-up';
                        const isDropSelected =
                          selectedRecordedPoint?.student.childId ===
                            student.childId &&
                          selectedRecordedPoint.actionLabel === 'Drop';

                        return (
                          <tr
                            key={`${student.childId}-${idx}`}
                            className="hover:bg-slate-50/70"
                          >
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
            </SectionCard>

            <div className="space-y-4 lg:col-span-5">
              <SectionCard title="Actual Record Created Location">
                {!selectedRecordedPoint ? (
                  <p className="text-xs text-slate-500">
                    Click any Pick-up or Drop point &amp; time cell in the table
                    to view the exact GPS coordinates where that record was
                    created.
                  </p>
                ) : (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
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
              </SectionCard>

              {recordedTelemetryTarget ? (
                <MapView
                  title="Recorded Event Pin"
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
