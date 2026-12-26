'use client';

import React from 'react';
import { OnTimeDonutGauge, PerformanceTrendBarChart } from '@/components/Charts';
import {
  AutoRickshawIcon,
  CheckCircleIcon,
  ShieldIcon,
} from '@/components/Icons';
import {
  DropdownSelect,
  ExportButton,
  StatCard,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function ReportsPage() {
  const {
    organization,
    analytics,
    reportRange,
    changeReportRange,
    openAlerts,
    setBanner,
  } = usePanel();

  const summary = analytics?.summary;

  function handleExportReport() {
    const payload = {
      generatedAt: new Date().toISOString(),
      network: organization?.name ?? 'Kid T Auto Network',
      range: reportRange,
      analytics: analytics?.summary ?? null,
      dailySeries: analytics?.dailySeries ?? [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kid-t-admin-analytics-${reportRange}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner('Exported live analytics report.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <DropdownSelect
          label="Report period"
          value={reportRange}
          onChange={(v) => void changeReportRange(v as '7d' | '30d' | '90d')}
          options={[
            { label: 'Last 7 Days', value: '7d' },
            { label: 'Last 30 Days', value: '30d' },
            { label: 'Last 90 Days', value: '90d' },
          ]}
        />
        <ExportButton label="Export JSON" onExport={handleExportReport} />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          label="Ride Completion Rate"
          value={
            summary?.completionRatePercent !== null &&
            summary?.completionRatePercent !== undefined
              ? `${summary.completionRatePercent.toFixed(1)}%`
              : '—'
          }
          hint={`${summary?.completedRidesAll ?? 0} of ${summary?.totalRidesAll ?? 0} rides completed`}
          tone="emerald"
          icon={<CheckCircleIcon className="h-5 w-5 text-emerald-600" />}
        />
        <StatCard
          label="Total Rides Recorded"
          value={summary?.totalRidesAll ?? 0}
          hint={`${summary?.totalJourneys ?? 0} scheduled · ${summary?.totalDirectRides ?? 0} direct`}
          tone="plum"
          icon={<AutoRickshawIcon className="h-5 w-5 text-[#059669]" />}
        />
        <StatCard
          label="Open Safety Incidents"
          value={summary?.openIncidents ?? openAlerts}
          hint={`${summary?.resolvedIncidents ?? 0} resolved · ${summary?.openSupportTickets ?? 0} open tickets`}
          tone={openAlerts > 0 ? 'rose' : 'default'}
          icon={<ShieldIcon className="h-5 w-5 text-[#059669]" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PerformanceTrendBarChart series={analytics?.dailySeries ?? []} />
        </div>
        <div className="lg:col-span-5">
          <OnTimeDonutGauge
            completionRatePercent={summary?.completionRatePercent ?? null}
            completedCount={summary?.completedRidesAll ?? 0}
            totalCount={summary?.totalRidesAll ?? 0}
          />
        </div>
      </div>
    </div>
  );
}
