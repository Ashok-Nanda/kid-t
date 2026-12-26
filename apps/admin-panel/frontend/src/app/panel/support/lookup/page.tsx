'use client';

import React, { FormEvent, useState } from 'react';
import { supportApi, type SupportLookupResponse } from '@/lib/api-client';
import {
  AvatarBadge,
  SectionCard,
  StatusBadge,
  TableActionButton,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

export default function SupportLookupPage() {
  const { accessToken, navigateTo, setError } = usePanel();

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<SupportLookupResponse | null>(
    null,
  );
  const [lookupLoading, setLookupLoading] = useState(false);

  if (!accessToken) return null;

  async function handleRunLookup(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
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

  return (
    <div className="space-y-5">
      <SectionCard
        title="Parent, Child & Ride Support Lookup"
        subtitle="Data-minimized support search — sensitive phone/email/child names are masked and every lookup is audit-logged."
        actions={
          <span className="rounded-full bg-[#E6FBF0] px-3 py-1 text-[11px] font-semibold text-[#059669]">
            Audit-Logged Access
          </span>
        }
      >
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
      </SectionCard>

      {lookupResult && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SectionCard title={`Parents (${lookupResult.parents.length})`}>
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
                        <p className="font-bold text-slate-900">
                          {p.displayName}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.maskedPhone ?? p.maskedEmail ?? 'Contact masked'} ·{' '}
                          {p.verifiedChildrenCount} verified child(ren)
                        </p>
                      </div>
                    </div>
                    <TableActionButton
                      label="Open Ticket"
                      tone="primary"
                      onClick={() => navigateTo('support-tickets')}
                    />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title={`Children (${lookupResult.children.length})`}>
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
                        Zone: {c.pickupZone} · {c.verifiedGuardiansCount}{' '}
                        verified guardian(s)
                      </p>
                    </div>
                    <StatusBadge value={c.isActive ? 'ACTIVE' : 'REVOKED'} />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title={`Auto Drivers (${lookupResult.drivers.length})`}>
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
          </SectionCard>

          <SectionCard title={`Rides & Journeys (${lookupResult.rides.length})`}>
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
          </SectionCard>
        </div>
      )}
    </div>
  );
}
