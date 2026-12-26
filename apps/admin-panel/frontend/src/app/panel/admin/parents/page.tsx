'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { hasPermission, Permission } from '@kid-t/shared';
import {
  adminApi,
  paymentsApi,
  type AdminPaymentsMonitorResponse,
  type ChildRecord,
  type DriverRecord,
  type JourneyRecord,
  type OrganizationMember,
  type RouteRecord,
  type VehicleRecord,
} from '@/lib/api-client';
import {
  AutoRickshawIcon,
  ChildrenIcon,
  CreditCardIcon,
  EyeIcon,
  ParentsIcon,
  PlusIcon,
  RoutesIcon,
} from '@/components/Icons';
import {
  AvatarBadge,
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FieldLabel,
  FilterBar,
  SectionCard,
  StatCard,
  StatusBadge,
  TableActionButton,
  TableActions,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

const PAGE_SIZE = 7;

type PortfolioTab = 'overview' | 'children' | 'billing' | 'referrals';

export default function ParentsAndChildrenPage() {
  const {
    accessToken,
    principal,
    members,
    childrenList,
    drivers,
    autos,
    routes,
    journeys,
    referrals,
    reloadAll,
    navigateTo,
    setBanner,
    setError,
  } = usePanel();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Add Child Form
  const [showAddChild, setShowAddChild] = useState(false);
  const [childCode, setChildCode] = useState('');
  const [childName, setChildName] = useState('');
  const [childZone, setChildZone] = useState('');
  const [initialParentUserId, setInitialParentUserId] = useState('');
  const [initialRelationship, setInitialRelationship] = useState('Parent');

  // Link Child to Parent Form
  const [linkChildTargetId, setLinkChildTargetId] = useState<string | null>(
    null,
  );
  const [linkGuardianUserId, setLinkGuardianUserId] = useState('');
  const [linkRelationship, setLinkRelationship] = useState('Parent');

  // Parent Full Portfolio Drawer
  const [portfolioParentId, setPortfolioParentId] = useState<string | null>(
    null,
  );
  const [portfolioTab, setPortfolioTab] = useState<PortfolioTab>('overview');

  // Billing / Subscription Monitor (for Portfolio)
  const [billingMonitor, setBillingMonitor] =
    useState<AdminPaymentsMonitorResponse | null>(null);

  const loadBilling = useCallback(async () => {
    if (!accessToken || !principal) return;
    if (!hasPermission(principal.role, Permission.ORG_MANAGE)) return;
    try {
      const data = await paymentsApi.getMonitor(accessToken);
      setBillingMonitor(data);
    } catch {
      // Billing data is optional if role lacks permission
    }
  }, [accessToken, principal]);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  const parents = useMemo(
    () => members.filter((m) => m.role === 'GUARDIAN'),
    [members],
  );

  // Map parentUserId -> linked children
  const childrenByParentId = useMemo(() => {
    const map = new Map<string, ChildRecord[]>();
    for (const c of childrenList) {
      for (const link of c.guardianLinks ?? []) {
        if (link.status !== 'VERIFIED') continue;
        const arr = map.get(link.guardianUserId) ?? [];
        arr.push(c);
        map.set(link.guardianUserId, arr);
      }
    }
    return map;
  }, [childrenList]);

  const unlinkedChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => !(c.guardianLinks ?? []).some((g) => g.status === 'VERIFIED'),
      ),
    [childrenList],
  );

  // Helper: get journeys for a child
  const getChildJourneys = useCallback(
    (childId: string): JourneyRecord[] =>
      journeys.filter((j) =>
        (j.passengers ?? []).some((p) => p.childId === childId),
      ),
    [journeys],
  );

  // Helper: resolve full route object (with stops) for a journey
  const routeById = useMemo(() => {
    const m = new Map<string, RouteRecord>();
    routes.forEach((r) => m.set(r.id, r));
    return m;
  }, [routes]);

  const driverById = useMemo(() => {
    const m = new Map<string, DriverRecord>();
    drivers.forEach((d) => m.set(d.id, d));
    return m;
  }, [drivers]);

  const vehicleById = useMemo(() => {
    const m = new Map<string, VehicleRecord>();
    autos.forEach((v) => m.set(v.id, v));
    return m;
  }, [autos]);

  const filteredParents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parents.filter((p) => {
      if (statusFilter !== 'ALL' && p.status.toUpperCase() !== statusFilter) {
        return false;
      }
      if (!q) return true;
      if (p.user.displayName.toLowerCase().includes(q)) return true;
      const kids = childrenByParentId.get(p.user.id) ?? [];
      return kids.some(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.displayCode.toLowerCase().includes(q) ||
          (c.gradeOrGroup ?? '').toLowerCase().includes(q),
      );
    });
  }, [parents, statusFilter, searchQuery, childrenByParentId]);

  const portfolioParent: OrganizationMember | null = useMemo(() => {
    if (!portfolioParentId) return null;
    return parents.find((p) => p.user.id === portfolioParentId) ?? null;
  }, [portfolioParentId, parents]);

  const portfolioChildren = useMemo(() => {
    if (!portfolioParent) return [];
    return childrenByParentId.get(portfolioParent.user.id) ?? [];
  }, [portfolioParent, childrenByParentId]);

  const portfolioCustomerBilling = useMemo(() => {
    if (!portfolioParent || !billingMonitor) return null;
    return (
      billingMonitor.customers.find(
        (c) => c.parentUserId === portfolioParent.user.id,
      ) ?? null
    );
  }, [portfolioParent, billingMonitor]);

  const portfolioSubscriptions = useMemo(() => {
    if (!portfolioParent || !billingMonitor) return [];
    return billingMonitor.subscriptions.filter(
      (s) => s.parentUserId === portfolioParent.user.id,
    );
  }, [portfolioParent, billingMonitor]);

  const portfolioTransactions = useMemo(() => {
    if (!portfolioParent || !billingMonitor) return [];
    return billingMonitor.recentPayments.filter(
      (tx) => tx.parentUserId === portfolioParent.user.id,
    );
  }, [portfolioParent, billingMonitor]);

  const portfolioReferrals = useMemo(() => {
    if (!portfolioParent) return [];
    return referrals.filter((r) => r.referrer.id === portfolioParent.user.id);
  }, [portfolioParent, referrals]);

  const portfolioJourneys = useMemo(() => {
    if (!portfolioParent) return [];
    const childIds = new Set(portfolioChildren.map((c) => c.id));
    return journeys.filter((j) =>
      (j.passengers ?? []).some((p) => childIds.has(p.childId)),
    );
  }, [portfolioParent, portfolioChildren, journeys]);

  const portfolioDrivers = useMemo(() => {
    const map = new Map<
      string,
      {
        driverId: string;
        driverName: string;
        verificationStatus: string;
        vehicleReg: string;
        vehicleStatus: string;
        capacity: number | null;
      }
    >();
    for (const j of portfolioJourneys) {
      if (!j.driver?.id || map.has(j.driver.id)) continue;
      const fullDriver = driverById.get(j.driver.id);
      const fullVehicle = j.vehicle?.id ? vehicleById.get(j.vehicle.id) : null;
      map.set(j.driver.id, {
        driverId: j.driver.id,
        driverName:
          fullDriver?.user.displayName ?? j.driver.user.displayName ?? 'Driver',
        verificationStatus:
          fullDriver?.verificationStatus ?? j.driver.verificationStatus,
        vehicleReg:
          fullVehicle?.registrationNumber ??
          j.vehicle?.registrationNumber ??
          'Unassigned',
        vehicleStatus: fullVehicle?.status ?? j.vehicle?.status ?? 'PENDING',
        capacity: fullVehicle?.capacity ?? null,
      });
    }
    return Array.from(map.values());
  }, [portfolioJourneys, driverById, vehicleById]);

  if (!principal || !accessToken) return null;

  const canManageChildren = hasPermission(principal.role, Permission.CHILD_MANAGE);
  const canManageGuardians = hasPermission(
    principal.role,
    Permission.GUARDIAN_MANAGE,
  );

  async function handleCreateChild(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    try {
      const created = await adminApi.createChild(accessToken, {
        displayCode: childCode.trim(),
        fullName: childName.trim(),
        gradeOrGroup: childZone.trim() || undefined,
      });
      if (initialParentUserId && canManageGuardians) {
        await adminApi.linkGuardian(accessToken, created.id, {
          guardianUserId: initialParentUserId,
          relationship: initialRelationship.trim() || 'Parent',
        });
      }
      setChildCode('');
      setChildName('');
      setChildZone('');
      setInitialParentUserId('');
      setShowAddChild(false);
      setBanner(
        initialParentUserId
          ? 'Child registered and linked to parent.'
          : 'Child registered (name encrypted at rest).',
      );
      await Promise.all([reloadAll(), loadBilling()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add child.');
    }
  }

  async function handleLinkGuardian(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !linkChildTargetId || !linkGuardianUserId) return;
    setError(null);
    try {
      await adminApi.linkGuardian(accessToken, linkChildTargetId, {
        guardianUserId: linkGuardianUserId,
        relationship: linkRelationship.trim() || 'Parent',
      });
      setLinkChildTargetId(null);
      setLinkGuardianUserId('');
      setBanner('Parent verified and linked to child.');
      await Promise.all([reloadAll(), loadBilling()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link parent.');
    }
  }

  async function handleRevokeGuardian(childId: string, linkId: string) {
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.revokeGuardian(accessToken, childId, linkId);
      setBanner('Parent-child link revoked.');
      await Promise.all([reloadAll(), loadBilling()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke link.');
    }
  }

  function openPortfolio(parentUserId: string, tab: PortfolioTab = 'overview') {
    setPortfolioParentId(parentUserId);
    setPortfolioTab(tab);
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Registered Parents"
          value={parents.length}
          hint={`${parents.filter((p) => p.status === 'ACTIVE').length} active accounts`}
          tone="plum"
          icon={<ParentsIcon className="h-5 w-5 text-[#26043A]" />}
        />
        <StatCard
          label="Registered Children"
          value={childrenList.length}
          hint={`${childrenList.length - unlinkedChildren.length} linked to verified parents`}
          tone="emerald"
          icon={<ChildrenIcon className="h-5 w-5 text-[#059669]" />}
        />
        <StatCard
          label="Unlinked Children"
          value={unlinkedChildren.length}
          hint={
            unlinkedChildren.length > 0
              ? 'Requires parent verification link'
              : 'All children linked'
          }
          tone={unlinkedChildren.length > 0 ? 'amber' : 'default'}
        />
        <StatCard
          label="Active Subscriptions"
          value={
            (billingMonitor?.summary.activeCount ?? 0) +
            (billingMonitor?.summary.expiringSoonCount ?? 0)
          }
          hint={`MRR ₹${billingMonitor?.summary.mrrInr ?? 0} · ₹${billingMonitor?.summary.totalRevenueInr ?? 0} collected`}
          tone="emerald"
          icon={<CreditCardIcon className="h-5 w-5 text-[#059669]" />}
          onClick={() => navigateTo('payments')}
        />
      </div>

      {/* Unlinked Children Quick Action Strip */}
      {unlinkedChildren.length > 0 && canManageGuardians && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-amber-900">
                Unlinked Children ({unlinkedChildren.length})
              </p>
              <p className="text-[11px] text-amber-700">
                Link these children to a verified parent so they appear in a parent portfolio and can be subscribed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {unlinkedChildren.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setLinkChildTargetId(c.id);
                    setLinkGuardianUserId(parents[0]?.user.id ?? '');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <AvatarBadge name={c.fullName} size="xs" />
                  <span>
                    {c.fullName} ({c.displayCode}) · Link Parent →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Merged Parents & Children Table */}
      <SectionCard
        title="Parents & Linked Children"
        subtitle="Click View on any parent to inspect their full portfolio (children, auto driver, routes, stops, ride history, subscriptions, transactions & referrals)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ExportButton
              disabled={filteredParents.length === 0}
              onExport={() =>
                exportRowsToCsv(
                  'kid-t-parents-and-children',
                  ['Parent Name', 'Children', 'Status', 'Member Since'],
                  filteredParents.map((p) => {
                    const kids = childrenByParentId.get(p.user.id) ?? [];
                    return [
                      p.user.displayName,
                      kids.map((c) => `${c.fullName} (${c.displayCode})`).join('; '),
                      p.status,
                      new Date(p.createdAt).toLocaleDateString(),
                    ];
                  }),
                )
              }
            />
            {canManageChildren && (
              <button
                type="button"
                onClick={() => setShowAddChild((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Add Child</span>
              </button>
            )}
          </div>
        }
      >
        {/* Add Child Inline Form */}
        {showAddChild && canManageChildren && (
          <form
            onSubmit={handleCreateChild}
            className="mb-5 grid grid-cols-1 items-end gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4 sm:grid-cols-5"
          >
            <div>
              <FieldLabel required>Child Code</FieldLabel>
              <input
                required
                placeholder="KID-002"
                value={childCode}
                onChange={(e) => setChildCode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <FieldLabel required>Child Full Name</FieldLabel>
              <input
                required
                placeholder="Child Full Name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <FieldLabel>Pickup Zone</FieldLabel>
              <input
                placeholder="e.g. East Zone"
                value={childZone}
                onChange={(e) => setChildZone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <FieldLabel>Link to Parent</FieldLabel>
              <select
                value={initialParentUserId}
                onChange={(e) => setInitialParentUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="">Link later...</option>
                {parents.map((p) => (
                  <option key={p.user.id} value={p.user.id}>
                    {p.user.displayName}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="h-[34px] rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Save Child
            </button>
          </form>
        )}

        {/* Link Guardian Inline Form */}
        {linkChildTargetId && canManageGuardians && (
          <form
            onSubmit={handleLinkGuardian}
            className="mb-5 grid grid-cols-1 items-end gap-3 rounded-xl border border-purple-200 bg-purple-50/60 p-4 sm:grid-cols-4"
          >
            <div>
              <FieldLabel required>Verified Parent</FieldLabel>
              <select
                required
                value={linkGuardianUserId}
                onChange={(e) => setLinkGuardianUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="">Select Verified Parent...</option>
                {parents.map((p) => (
                  <option key={p.user.id} value={p.user.id}>
                    {p.user.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel required>Relationship</FieldLabel>
              <input
                required
                value={linkRelationship}
                onChange={(e) => setLinkRelationship(e.target.value)}
                placeholder="e.g. Mother"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="h-[34px] rounded-lg bg-[#26043A] px-3 py-2 text-xs font-semibold text-white"
            >
              Verify &amp; Link Parent
            </button>
            <button
              type="button"
              onClick={() => setLinkChildTargetId(null)}
              className="h-[34px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
          </form>
        )}

        <FilterBar
          searchValue={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search parent, child name, child code, or zone..."
          filters={[
            {
              label: 'Status',
              value: statusFilter,
              onChange: (v) => {
                setStatusFilter(v);
                setPage(1);
              },
              options: [
                { label: 'All Status', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Revoked', value: 'REVOKED' },
              ],
            },
          ]}
        />

        <DataTable
          rows={filteredParents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
          rowKey={(p) => p.id}
          emptyMessage="No parents match the current filters."
          onRowClick={(p) => openPortfolio(p.user.id, 'overview')}
          pagination={{
            totalItems: filteredParents.length,
            page,
            pageSize: PAGE_SIZE,
            onPageChange: setPage,
          }}
          columns={[
            {
              key: 'parent',
              header: 'Parent',
              sortValue: (p) => p.user.displayName,
              render: (p) => (
                <div className="flex items-center gap-2.5">
                  <AvatarBadge name={p.user.displayName} />
                  <div>
                    <p className="font-semibold text-[#111315]">
                      {p.user.displayName}
                    </p>
                    <p className="text-[10px] text-[#8C939D]">
                      Joined {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              key: 'children',
              header: 'Children Profiles',
              sortValue: (p) => (childrenByParentId.get(p.user.id) ?? []).length,
              render: (p) => {
                const kids = childrenByParentId.get(p.user.id) ?? [];
                if (kids.length === 0) {
                  return (
                    <span className="text-[11px] text-slate-400">
                      No child linked
                    </span>
                  );
                }
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Overlapping Child Profile Pics */}
                    <div className="flex -space-x-2">
                      {kids.slice(0, 4).map((c) => (
                        <div
                          key={c.id}
                          title={`${c.fullName} (${c.displayCode})`}
                          className="rounded-full ring-2 ring-white"
                        >
                          <AvatarBadge name={c.fullName} size="xs" />
                        </div>
                      ))}
                      {kids.length > 4 && (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700 ring-2 ring-white">
                          +{kids.length - 4}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {kids.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPortfolio(p.user.id, 'children');
                          }}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 transition hover:border-[#26043A]/40 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                        >
                          {c.fullName}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              },
            },
            {
              key: 'driver',
              header: 'Linked Auto Driver',
              render: (p) => {
                const kids = childrenByParentId.get(p.user.id) ?? [];
                const kidIds = new Set(kids.map((k) => k.id));
                const matchedJourney = journeys.find((j) =>
                  (j.passengers ?? []).some((ps) => kidIds.has(ps.childId)),
                );
                if (!matchedJourney) {
                  return (
                    <span className="text-[11px] text-slate-400">
                      Not assigned
                    </span>
                  );
                }
                return (
                  <div>
                    <p className="font-semibold text-slate-800">
                      {matchedJourney.driver?.user?.displayName ?? 'Driver'}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      Auto {matchedJourney.vehicle?.registrationNumber ?? '—'}
                    </p>
                  </div>
                );
              },
            },
            {
              key: 'billing',
              header: 'Plans & LTV',
              sortValue: (p) =>
                billingMonitor?.customers.find(
                  (c) => c.parentUserId === p.user.id,
                )?.totalPaidInr ?? 0,
              render: (p) => {
                const cust = billingMonitor?.customers.find(
                  (c) => c.parentUserId === p.user.id,
                );
                if (!cust) {
                  return <span className="text-[11px] text-[#8C939D]">—</span>;
                }
                return (
                  <div>
                    <p className="font-mono font-bold text-[#15803D]">
                      ₹{cust.totalPaidInr}
                    </p>
                    <p className="text-[10px] text-[#5C626B]">
                      {cust.activeSubscriptions}/{cust.totalChildren} active
                    </p>
                  </div>
                );
              },
            },
            {
              key: 'status',
              header: 'Status',
              sortValue: (p) => p.status,
              render: (p) => <StatusBadge value={p.status} />,
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              hideable: false,
              render: (p) => (
                <TableActions>
                  <TableActionButton
                    label="View Portfolio"
                    tone="primary"
                    icon={<EyeIcon className="h-3.5 w-3.5" />}
                    onClick={() => openPortfolio(p.user.id, 'overview')}
                  />
                </TableActions>
              ),
            },
          ]}
        />
      </SectionCard>

      {/* FULL PARENT PORTFOLIO SLIDE-OVER DRAWER */}
      {portfolioParent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Parent portfolio for ${portfolioParent.user.displayName}`}
          className="fixed inset-0 z-50 flex justify-end bg-[#26043A]/50 backdrop-blur-xs"
          onClick={() => setPortfolioParentId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-3xl flex-col bg-[#F8F9FB] shadow-2xl"
          >
            {/* Portfolio Header */}
            <div className="shrink-0 border-b border-slate-200 bg-white px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <AvatarBadge
                    name={portfolioParent.user.displayName}
                    size="md"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#26043A]">
                        {portfolioParent.user.displayName}
                      </h2>
                      <StatusBadge value={portfolioParent.status} />
                      {portfolioCustomerBilling && (
                        <StatusBadge
                          value={
                            portfolioCustomerBilling.billingHealth ===
                            'GOOD_STANDING'
                              ? 'ACTIVE'
                              : portfolioCustomerBilling.billingHealth ===
                                  'EXPIRING_SOON'
                                ? 'PENDING'
                                : 'EXPIRED'
                          }
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Parent Portfolio · Joined{' '}
                      {new Date(portfolioParent.createdAt).toLocaleDateString()}{' '}
                      · ID{' '}
                      <span className="font-mono">
                        {portfolioParent.user.id.slice(0, 8)}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPortfolioParentId(null)}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  ✕ Close
                </button>
              </div>

              {/* Quick Portfolio Metrics */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Children
                  </p>
                  <p className="text-base font-extrabold text-[#26043A]">
                    {portfolioChildren.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Subscriptions
                  </p>
                  <p className="text-base font-extrabold text-[#059669]">
                    {portfolioCustomerBilling?.activeSubscriptions ??
                      portfolioSubscriptions.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Total Paid
                  </p>
                  <p className="font-mono text-base font-extrabold text-[#059669]">
                    ₹{portfolioCustomerBilling?.totalPaidInr ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Referrals
                  </p>
                  <p className="text-base font-extrabold text-[#26043A]">
                    {portfolioReferrals.length}{' '}
                    <span className="text-[10px] font-semibold text-slate-500">
                      ({portfolioCustomerBilling?.referralPoints ?? 0} pts)
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Ride History
                  </p>
                  <p className="text-base font-extrabold text-[#26043A]">
                    {portfolioJourneys.length}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <Tabs
                  activeTab={portfolioTab}
                  onChange={setPortfolioTab}
                  tabs={[
                    { key: 'overview', label: 'Overview & Driver' },
                    {
                      key: 'children',
                      label: 'Children, Routes & History',
                      count: portfolioChildren.length,
                    },
                    {
                      key: 'billing',
                      label: 'Subscriptions & Transactions',
                      count:
                        portfolioSubscriptions.length +
                        portfolioTransactions.length,
                    },
                    {
                      key: 'referrals',
                      label: 'Referrals',
                      count: portfolioReferrals.length,
                    },
                  ]}
                />
              </div>
            </div>

            {/* Scrollable Portfolio Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* TAB 1: OVERVIEW & LINKED AUTO DRIVER */}
              {portfolioTab === 'overview' && (
                <>
                  <SectionCard title="Parent Account Details">
                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Full Name
                        </p>
                        <p className="mt-0.5 font-bold text-slate-900">
                          {portfolioParent.user.displayName}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Membership Status
                        </p>
                        <div className="mt-1">
                          <StatusBadge value={portfolioParent.status} />
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Member Since
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-800">
                          {new Date(portfolioParent.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          Billing Health &amp; Referral Balance
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-800">
                          {portfolioCustomerBilling?.billingHealth.replace(
                            /_/g,
                            ' ',
                          ) ?? 'Standard'}{' '}
                          · {portfolioCustomerBilling?.referralPoints ?? 0} pts
                        </p>
                      </div>
                    </div>
                  </SectionCard>

                  <SectionCard
                    title={`Linked Auto Driver Profile (${portfolioDrivers.length})`}
                    subtitle="Verified auto driver(s) and vehicle(s) assigned to this parent's children"
                  >
                    {portfolioDrivers.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                        No auto driver assigned to this parent&apos;s children yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {portfolioDrivers.map((drv) => (
                          <div
                            key={drv.driverId}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <AvatarBadge name={drv.driverName} size="md" />
                              <div>
                                <p className="font-bold text-slate-900">
                                  {drv.driverName}
                                </p>
                                <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-600">
                                  <AutoRickshawIcon className="h-3.5 w-3.5 text-[#059669]" />
                                  <span>
                                    Auto {drv.vehicleReg}
                                    {drv.capacity
                                      ? ` · ${drv.capacity} seats`
                                      : ''}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge value={drv.verificationStatus} />
                              <StatusBadge value={drv.vehicleStatus} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </SectionCard>

                  <SectionCard
                    title={`Linked Children (${portfolioChildren.length})`}
                    actions={
                      <button
                        type="button"
                        onClick={() => setPortfolioTab('children')}
                        className="text-xs font-semibold text-[#059669] hover:underline"
                      >
                        Inspect Routes &amp; Ride History →
                      </button>
                    }
                  >
                    {portfolioChildren.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No children linked to this parent yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {portfolioChildren.map((c) => {
                          const sub = portfolioSubscriptions.find(
                            (s) => s.childId === c.id,
                          );
                          return (
                            <div
                              key={c.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                            >
                              <div className="flex items-center gap-2.5">
                                <AvatarBadge name={c.fullName} size="sm" />
                                <div>
                                  <p className="font-bold text-slate-900">
                                    {c.fullName}
                                  </p>
                                  <p className="font-mono text-[10px] text-slate-500">
                                    {c.displayCode} ·{' '}
                                    {c.gradeOrGroup ?? 'Unassigned'}
                                  </p>
                                </div>
                              </div>
                              <StatusBadge
                                value={sub?.status ?? 'UNSUBSCRIBED'}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </SectionCard>
                </>
              )}

              {/* TAB 2: CHILDREN, ROUTES, STOPS & RIDE HISTORY */}
              {portfolioTab === 'children' && (
                <div className="space-y-5">
                  {portfolioChildren.length === 0 ? (
                    <SectionCard>
                      <p className="py-8 text-center text-xs text-slate-400">
                        No children linked to this parent yet.
                      </p>
                    </SectionCard>
                  ) : (
                    portfolioChildren.map((child) => {
                      const childJourneys = getChildJourneys(child.id);
                      const childSub = portfolioSubscriptions.find(
                        (s) => s.childId === child.id,
                      );
                      const guardianLink = (child.guardianLinks ?? []).find(
                        (g) =>
                          g.guardianUserId === portfolioParent.user.id &&
                          g.status === 'VERIFIED',
                      );

                      // Unique routes for this child
                      const childRoutes: RouteRecord[] = [];
                      const seenRouteIds = new Set<string>();
                      for (const j of childJourneys) {
                        if (!j.route?.id || seenRouteIds.has(j.route.id))
                          continue;
                        seenRouteIds.add(j.route.id);
                        const fullRoute = routeById.get(j.route.id);
                        if (fullRoute) {
                          childRoutes.push(fullRoute);
                        } else {
                          childRoutes.push({
                            id: j.route.id,
                            code: j.route.code,
                            name: j.route.name,
                            isActive: true,
                            stops: j.route.stops ?? [],
                          });
                        }
                      }

                      const latestJourney = childJourneys[0] ?? null;

                      return (
                        <SectionCard
                          key={child.id}
                          title={
                            <div className="flex items-center gap-2.5">
                              <AvatarBadge name={child.fullName} size="sm" />
                              <span>{child.fullName}</span>
                              <span className="rounded bg-[#F3E8FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#26043A]">
                                {child.displayCode}
                              </span>
                            </div>
                          }
                          subtitle={`Pickup Zone: ${child.gradeOrGroup ?? 'Unassigned'} · Relationship: ${guardianLink?.relationship ?? 'Parent'}`}
                          actions={
                            <div className="flex items-center gap-2">
                              <StatusBadge
                                value={childSub?.status ?? 'UNSUBSCRIBED'}
                              />
                              {canManageGuardians && guardianLink && (
                                <TableActionButton
                                  label="Revoke Link"
                                  tone="danger"
                                  onClick={() =>
                                    void handleRevokeGuardian(
                                      child.id,
                                      guardianLink.id,
                                    )
                                  }
                                />
                              )}
                            </div>
                          }
                        >
                          <div className="space-y-4 text-xs">
                            {/* Linked Auto Driver for this Child */}
                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Assigned Auto Driver &amp; Vehicle
                              </p>
                              {latestJourney ? (
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <AvatarBadge
                                      name={
                                        latestJourney.driver?.user
                                          ?.displayName ?? 'Driver'
                                      }
                                      size="xs"
                                    />
                                    <div>
                                      <p className="font-bold text-slate-900">
                                        {latestJourney.driver?.user
                                          ?.displayName ?? 'Assigned Driver'}
                                      </p>
                                      <p className="font-mono text-[11px] text-slate-500">
                                        Auto{' '}
                                        {latestJourney.vehicle
                                          ?.registrationNumber ?? '—'}
                                      </p>
                                    </div>
                                  </div>
                                  <StatusBadge
                                    value={
                                      latestJourney.driver
                                        ?.verificationStatus ?? 'PENDING'
                                    }
                                  />
                                </div>
                              ) : (
                                <p className="mt-1 text-slate-400">
                                  No auto driver assigned yet.
                                </p>
                              )}
                            </div>

                            {/* Routes & Ordered Stops */}
                            <div>
                              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                <RoutesIcon className="h-3.5 w-3.5 text-[#059669]" />
                                <span>
                                  Routes &amp; Ordered Stops (
                                  {childRoutes.length})
                                </span>
                              </p>
                              {childRoutes.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-slate-400">
                                  No routes assigned to this child yet.
                                </p>
                              ) : (
                                <div className="space-y-2.5">
                                  {childRoutes.map((rt) => (
                                    <div
                                      key={rt.id}
                                      className="rounded-xl border border-slate-200 bg-white p-3"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="font-bold text-[#26043A]">
                                          <span className="mr-1.5 font-mono text-[#059669]">
                                            {rt.code}
                                          </span>
                                          {rt.name}
                                        </p>
                                        <StatusBadge
                                          value={
                                            rt.isActive ? 'ACTIVE' : 'INACTIVE'
                                          }
                                        />
                                      </div>
                                      {rt.stops.length > 0 && (
                                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                          {rt.stops
                                            .slice()
                                            .sort(
                                              (a, b) => a.sequence - b.sequence,
                                            )
                                            .map((stop, idx) => (
                                              <React.Fragment key={stop.id}>
                                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                                                  <span className="font-mono font-bold text-[#059669]">
                                                    {stop.sequence}.
                                                  </span>
                                                  {stop.name}
                                                </span>
                                                {idx < rt.stops.length - 1 && (
                                                  <span className="text-slate-300">
                                                    →
                                                  </span>
                                                )}
                                              </React.Fragment>
                                            ))}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Child Ride / Journey History */}
                            <div>
                              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Ride &amp; Journey History (
                                {childJourneys.length})
                              </p>
                              {childJourneys.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-slate-400">
                                  No journeys recorded for this child yet.
                                </p>
                              ) : (
                                <div className="space-y-1.5">
                                  {childJourneys.map((j) => (
                                    <div
                                      key={j.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                                    >
                                      <div>
                                        <p className="font-semibold text-slate-800">
                                          <span className="mr-1.5 font-mono text-[#059669]">
                                            {j.route?.code}
                                          </span>
                                          {j.route?.name}
                                        </p>
                                        <p className="text-[10px] text-slate-500">
                                          {new Date(
                                            j.serviceDate,
                                          ).toLocaleDateString()}{' '}
                                          · {j.driver?.user?.displayName} · Auto{' '}
                                          {j.vehicle?.registrationNumber}
                                        </p>
                                      </div>
                                      <StatusBadge value={j.status} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </SectionCard>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 3: SUBSCRIPTIONS & TRANSACTIONS */}
              {portfolioTab === 'billing' && (
                <div className="space-y-5">
                  <SectionCard
                    title={`Subscriptions (${portfolioSubscriptions.length})`}
                    actions={
                      <button
                        type="button"
                        onClick={() => {
                          setPortfolioParentId(null);
                          navigateTo('payments');
                        }}
                        className="text-xs font-semibold text-[#059669] hover:underline"
                      >
                        Manage in Payments Desk →
                      </button>
                    }
                  >
                    {portfolioSubscriptions.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No subscriptions found for this parent.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {portfolioSubscriptions.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                          >
                            <div>
                              <p className="font-bold text-slate-900">
                                {sub.childName}{' '}
                                <span className="font-mono text-[10px] text-slate-500">
                                  ({sub.childCode})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {sub.planCode} · ₹{sub.amountInr} ·{' '}
                                {sub.source.replace(/_/g, ' ')} · Expires{' '}
                                {new Date(sub.expiresAt).toLocaleDateString()} (
                                {sub.daysRemaining}d left)
                              </p>
                            </div>
                            <StatusBadge value={sub.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </SectionCard>

                  <SectionCard
                    title={`Payment Transactions (${portfolioTransactions.length})`}
                  >
                    {portfolioTransactions.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No payment transactions recorded for this parent.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {portfolioTransactions.map((tx) => (
                          <div
                            key={tx.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-mono font-bold text-slate-900">
                                {tx.receipt} · ₹{tx.amountInr}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {tx.childName} ·{' '}
                                {tx.provider.replace(/_/g, ' ')} ·{' '}
                                {new Date(
                                  tx.paidAt ?? tx.createdAt,
                                ).toLocaleString()}
                              </p>
                            </div>
                            <StatusBadge
                              value={
                                tx.status === 'PAID' ? 'SUCCESS' : tx.status
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </SectionCard>
                </div>
              )}

              {/* TAB 4: REFERRALS */}
              {portfolioTab === 'referrals' && (
                <SectionCard
                  title={`Referrals (${portfolioReferrals.length})`}
                  subtitle={`Reward balance: ${portfolioCustomerBilling?.referralPoints ?? 0} points`}
                >
                  {portfolioReferrals.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      This parent has not referred any other parents yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {portfolioReferrals.map((ref) => (
                        <div
                          key={ref.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {ref.referredName}
                            </p>
                            <p className="font-mono text-[10px] text-slate-500">
                              {ref.referredContactMasked} · Invited{' '}
                              {new Date(ref.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-bold text-[#059669]">
                              +{ref.pointsAwarded} pts
                            </span>
                            <StatusBadge value={ref.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionCard>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
