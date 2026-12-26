'use client';

import React, { useState } from 'react';
import { hasPermission, Permission } from '@kid-t/shared';
import { adminApi } from '@/lib/api-client';
import {
  DropdownSelect,
  ExportButton,
  exportRowsToCsv,
  SectionCard,
  StatusBadge,
  TableActionButton,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function SupportIncidentsPage() {
  const { accessToken, principal, incidents, reloadAll, setBanner, setError } =
    usePanel();

  const [incidentFilter, setIncidentFilter] = useState('ALL');
  const [resolutionDrafts, setResolutionDrafts] = useState<
    Record<string, string>
  >({});

  if (!principal || !accessToken) return null;

  const canManageIncidents = hasPermission(
    principal.role,
    Permission.INCIDENT_MANAGE,
  );

  const filteredIncidents = incidents.filter((inc) => {
    if (incidentFilter !== 'ALL' && inc.status !== incidentFilter) return false;
    return true;
  });

  async function handleIncidentAction(
    incidentId: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    if (!accessToken) return;
    setError(null);
    try {
      const notes = resolutionDrafts[incidentId]?.trim();
      await adminApi.updateIncident(
        accessToken,
        incidentId,
        status,
        notes ||
          (status === 'RESOLVED' ? 'Resolved by Kid T Support.' : undefined),
      );
      setBanner(`Incident marked ${status}.`);
      await reloadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update incident.',
      );
    }
  }

  return (
    <SectionCard
      title={`Incidents & SOS Triage Queue (${filteredIncidents.length})`}
      subtitle="Acknowledge and record resolution notes for ride exceptions and safety alerts"
      actions={
        <>
          <DropdownSelect
            label="Filter incidents"
            value={incidentFilter}
            onChange={setIncidentFilter}
            options={[
              { label: 'All Incidents', value: 'ALL' },
              { label: 'Open', value: 'OPEN' },
              { label: 'Acknowledged', value: 'ACKNOWLEDGED' },
              { label: 'Resolved', value: 'RESOLVED' },
            ]}
          />
          <ExportButton
            disabled={filteredIncidents.length === 0}
            onExport={() =>
              exportRowsToCsv(
                'kid-t-incidents',
                ['Category', 'Status', 'Summary', 'Created At', 'Resolution Notes'],
                filteredIncidents.map((i) => [
                  i.category,
                  i.status,
                  i.summary,
                  i.createdAt,
                  i.resolutionNotes ?? '',
                ]),
              )
            }
          />
        </>
      }
    >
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
                      <TableActionButton
                        label="Acknowledge"
                        tone="warning"
                        onClick={() =>
                          void handleIncidentAction(inc.id, 'ACKNOWLEDGED')
                        }
                      />
                    )}
                    <TableActionButton
                      label="Resolve"
                      tone="success"
                      onClick={() =>
                        void handleIncidentAction(inc.id, 'RESOLVED')
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
