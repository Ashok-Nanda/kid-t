'use client';

import React, { FormEvent, useMemo, useState } from 'react';
import { hasPermission, Permission } from '@kid-t/shared';
import {
  adminApi,
  type ChildRecord,
  type DriverRecord,
  type JourneyRecord,
  type RouteRecord,
  type VehicleRecord,
} from '@/lib/api-client';
import {
  AutoRickshawIcon,
  CheckCircleIcon,
  ChildrenIcon,
  DriversIcon,
  EyeIcon,
  PlusIcon,
  RoutesIcon,
  TrackingIcon,
} from '@/components/Icons';
import {
  AvatarBadge,
  DataTable,
  ExportButton,
  exportRowsToCsv,
  FieldLabel,
  FilterBar,
  MapView,
  SectionCard,
  StatCard,
  StatusBadge,
  TableActionButton,
  TableActions,
  Tabs,
} from '@/components/common';
import { usePanel } from '@/features/panel/context/PanelContext';

const PAGE_SIZE = 7;
const DRIVER_BONUS_PER_CHILD_INR = 11;

type MainHubTab = 'drivers' | 'autos' | 'routes';
type DriverPortfolioTab = 'overview' | 'routes' | 'children' | 'trips';

export default function DriversAutosRoutesPage() {
  const {
    accessToken,
    principal,
    drivers,
    autos,
    routes,
    journeys,
    childrenList,
    members,
    mapConfig,
    reloadAll,
    navigateTo,
    setBanner,
    setError,
  } = usePanel();

  // Main hub tabs
  const [mainTab, setMainTab] = useState<MainHubTab>('drivers');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [capacityFilter, setCapacityFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Add Auto form
  const [showAddAuto, setShowAddAuto] = useState(false);
  const [autoReg, setAutoReg] = useState('');
  const [autoCap, setAutoCap] = useState('4');

  // Add Route form
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [routeCode, setRouteCode] = useState('');
  const [routeName, setRouteName] = useState('');
  const [stop1Name, setStop1Name] = useState('');
  const [stop1Lat, setStop1Lat] = useState('');
  const [stop1Lng, setStop1Lng] = useState('');
  const [stop2Name, setStop2Name] = useState('');
  const [stop2Lat, setStop2Lat] = useState('');
  const [stop2Lng, setStop2Lng] = useState('');

  // Driver Full Portfolio Drawer + Trip Filters
  const [portfolioDriverId, setPortfolioDriverId] = useState<string | null>(
    null,
  );
  const [portfolioTab, setPortfolioTab] =
    useState<DriverPortfolioTab>('overview');
  const [tripSearch, setTripSearch] = useState('');
  const [tripStatusFilter, setTripStatusFilter] = useState('ALL');
  const [tripDateRange, setTripDateRange] = useState<
    'ALL' | 'TODAY' | '7D' | '30D'
  >('ALL');
  const [tripExactDate, setTripExactDate] = useState('');

  function handleMainTabChange(next: MainHubTab) {
    setMainTab(next);
    setSearchQuery('');
    setStatusFilter('ALL');
    setCapacityFilter('ALL');
    setPage(1);
  }

  const routeById = useMemo(() => {
    const m = new Map<string, RouteRecord>();
    routes.forEach((r) => m.set(r.id, r));
    return m;
  }, [routes]);

  const vehicleById = useMemo(() => {
    const m = new Map<string, VehicleRecord>();
    autos.forEach((v) => m.set(v.id, v));
    return m;
  }, [autos]);

  const childById = useMemo(() => {
    const m = new Map<string, ChildRecord>();
    childrenList.forEach((c) => m.set(c.id, c));
    return m;
  }, [childrenList]);

  const parentNameByUserId = useMemo(() => {
    const m = new Map<string, string>();
    members.forEach((mem) => m.set(mem.user.id, mem.user.displayName));
    return m;
  }, [members]);

  const journeysByDriverId = useMemo(() => {
    const map = new Map<string, JourneyRecord[]>();
    for (const j of journeys) {
      if (!j.driver?.id) continue;
      const arr = map.get(j.driver.id) ?? [];
      arr.push(j);
      map.set(j.driver.id, arr);
    }
    return map;
  }, [journeys]);

  const q = searchQuery.trim().toLowerCase();

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      if (
        statusFilter !== 'ALL' &&
        d.verificationStatus.toUpperCase() !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      if (d.user.displayName.toLowerCase().includes(q)) return true;
      const dJourneys = journeysByDriverId.get(d.id) ?? [];
      return dJourneys.some(
        (j) =>
          (j.vehicle?.registrationNumber ?? '').toLowerCase().includes(q) ||
          (j.route?.code ?? '').toLowerCase().includes(q) ||
          (j.route?.name ?? '').toLowerCase().includes(q),
      );
    });
  }, [drivers, statusFilter, q, journeysByDriverId]);

  const filteredAutos = useMemo(() => {
    return autos.filter((v) => {
      if (statusFilter !== 'ALL' && v.status.toUpperCase() !== statusFilter) {
        return false;
      }
      if (capacityFilter !== 'ALL' && String(v.capacity) !== capacityFilter) {
        return false;
      }
      if (q && !v.registrationNumber.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [autos, statusFilter, capacityFilter, q]);

  const filteredRoutes = useMemo(() => {
    return routes.filter((r) => {
      const st = r.isActive ? 'ACTIVE' : 'INACTIVE';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (
        q &&
        !r.code.toLowerCase().includes(q) &&
        !r.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [routes, statusFilter, q]);

  // Portfolio computed data
  const portfolioDriver: DriverRecord | null = useMemo(() => {
    if (!portfolioDriverId) return null;
    return drivers.find((d) => d.id === portfolioDriverId) ?? null;
  }, [portfolioDriverId, drivers]);

  const portfolioJourneys = useMemo(() => {
    if (!portfolioDriver) return [];
    return journeysByDriverId.get(portfolioDriver.id) ?? [];
  }, [portfolioDriver, journeysByDriverId]);

  const portfolioActiveJourney: JourneyRecord | null = useMemo(() => {
    return portfolioJourneys.find((j) => j.status === 'ACTIVE') ?? null;
  }, [portfolioJourneys]);

  const filteredPortfolioTrips = useMemo(() => {
    const tq = tripSearch.trim().toLowerCase();
    const now = Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);

    return portfolioJourneys.filter((j) => {
      if (
        tripStatusFilter !== 'ALL' &&
        j.status.toUpperCase() !== tripStatusFilter
      ) {
        return false;
      }
      const serviceDateStr = new Date(j.serviceDate).toISOString().slice(0, 10);
      if (tripExactDate && serviceDateStr !== tripExactDate) {
        return false;
      }
      if (!tripExactDate && tripDateRange !== 'ALL') {
        const diffDays =
          (now - new Date(j.serviceDate).getTime()) / (24 * 60 * 60 * 1000);
        if (tripDateRange === 'TODAY' && serviceDateStr !== todayStr)
          return false;
        if (tripDateRange === '7D' && diffDays > 7) return false;
        if (tripDateRange === '30D' && diffDays > 30) return false;
      }
      if (
        tq &&
        !(j.route?.code ?? '').toLowerCase().includes(tq) &&
        !(j.route?.name ?? '').toLowerCase().includes(tq) &&
        !(j.vehicle?.registrationNumber ?? '').toLowerCase().includes(tq)
      ) {
        return false;
      }
      return true;
    });
  }, [
    portfolioJourneys,
    tripSearch,
    tripStatusFilter,
    tripDateRange,
    tripExactDate,
  ]);

  const portfolioVehicles = useMemo(() => {
    const seen = new Map<string, VehicleRecord>();
    for (const j of portfolioJourneys) {
      if (!j.vehicle?.id || seen.has(j.vehicle.id)) continue;
      const full = vehicleById.get(j.vehicle.id);
      seen.set(
        j.vehicle.id,
        full ?? {
          id: j.vehicle.id,
          registrationNumber: j.vehicle.registrationNumber,
          capacity: 4,
          status: j.vehicle.status,
        },
      );
    }
    return Array.from(seen.values());
  }, [portfolioJourneys, vehicleById]);

  const portfolioRoutes = useMemo(() => {
    const seen = new Map<string, RouteRecord>();
    for (const j of portfolioJourneys) {
      if (!j.route?.id || seen.has(j.route.id)) continue;
      const full = routeById.get(j.route.id);
      seen.set(
        j.route.id,
        full ?? {
          id: j.route.id,
          code: j.route.code,
          name: j.route.name,
          isActive: true,
          stops: j.route.stops ?? [],
        },
      );
    }
    return Array.from(seen.values());
  }, [portfolioJourneys, routeById]);

  const portfolioChildren = useMemo(() => {
    const seen = new Map<string, ChildRecord>();
    for (const j of portfolioJourneys) {
      for (const p of j.passengers ?? []) {
        if (seen.has(p.childId)) continue;
        const child = childById.get(p.childId);
        if (child) seen.set(child.id, child);
      }
    }
    return Array.from(seen.values());
  }, [portfolioJourneys, childById]);

  if (!principal || !accessToken) return null;

  const canVerifyDrivers = hasPermission(
    principal.role,
    Permission.DRIVER_VERIFY,
  );
  const canManageVehicles = hasPermission(
    principal.role,
    Permission.VEHICLE_MANAGE,
  );
  const canManageRoutes = hasPermission(principal.role, Permission.ROUTE_MANAGE);

  async function handleReviewDriverVerification(
    driverId: string,
    verificationId: string,
    decision: 'APPROVED' | 'REJECTED',
  ) {
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.reviewDriverVerification(
        accessToken,
        driverId,
        verificationId,
        {
          decision,
          reviewNotes: `Reviewed via Admin Panel (${decision}).`,
        },
      );
      setBanner(`Driver verification marked ${decision}.`);
      await reloadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to review verification.',
      );
    }
  }

  async function handleCreateAuto(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.createVehicle(accessToken, {
        registrationNumber: autoReg.trim(),
        capacity: Number(autoCap) || 4,
      });
      setAutoReg('');
      setShowAddAuto(false);
      setBanner('Auto registered (pending approval).');
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add auto.');
    }
  }

  async function handleVehicleStatus(
    vehicleId: string,
    status: 'APPROVED' | 'SUSPENDED' | 'RETIRED',
  ) {
    if (!accessToken) return;
    setError(null);
    try {
      await adminApi.updateVehicleStatus(accessToken, vehicleId, status);
      setBanner(`Auto status updated to ${status}.`);
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update auto.');
    }
  }

  async function handleCreateRoute(e: FormEvent) {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    try {
      const lat1 = Number(stop1Lat);
      const lng1 = Number(stop1Lng);
      const lat2 = Number(stop2Lat);
      const lng2 = Number(stop2Lng);
      if (
        !Number.isFinite(lat1) ||
        !Number.isFinite(lng1) ||
        !Number.isFinite(lat2) ||
        !Number.isFinite(lng2)
      ) {
        throw new Error(
          'Enter valid numeric latitude and longitude for both stops.',
        );
      }
      await adminApi.createRoute(accessToken, {
        code: routeCode.trim().toUpperCase(),
        name: routeName.trim(),
        stops: [
          { sequence: 1, name: stop1Name.trim(), latitude: lat1, longitude: lng1 },
          { sequence: 2, name: stop2Name.trim(), latitude: lat2, longitude: lng2 },
        ],
      });
      setRouteCode('');
      setRouteName('');
      setStop1Name('');
      setStop1Lat('');
      setStop1Lng('');
      setStop2Name('');
      setStop2Lat('');
      setStop2Lng('');
      setShowAddRoute(false);
      setBanner('Route and stops saved to database.');
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create route.');
    }
  }

  function openPortfolio(driverId: string, tab: DriverPortfolioTab = 'overview') {
    setPortfolioDriverId(driverId);
    setPortfolioTab(tab);
    setTripSearch('');
    setTripStatusFilter('ALL');
    setTripDateRange('ALL');
    setTripExactDate('');
  }

  const liveDriversCount = drivers.filter((d) =>
    (journeysByDriverId.get(d.id) ?? []).some((j) => j.status === 'ACTIVE'),
  ).length;
  const approvedDriversCount = drivers.filter(
    (d) => d.verificationStatus === 'APPROVED',
  ).length;
  const pendingDriversCount = drivers.filter(
    (d) => d.verificationStatus === 'PENDING',
  ).length;

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Auto Drivers"
          value={drivers.length}
          hint={`${liveDriversCount} currently on live route · ${pendingDriversCount} pending`}
          tone="plum"
          icon={<DriversIcon className="h-5 w-5 text-[#26043A]" />}
          onClick={() => handleMainTabChange('drivers')}
        />
        <StatCard
          label="Verified Drivers"
          value={approvedDriversCount}
          hint="Approved for active pickup & drop"
          tone="emerald"
          icon={<CheckCircleIcon className="h-5 w-5 text-[#059669]" />}
          onClick={() => handleMainTabChange('drivers')}
        />
        <StatCard
          label="Approved Autos"
          value={autos.filter((v) => v.status === 'APPROVED').length}
          hint={`${autos.length} total registered auto-rickshaws`}
          tone="emerald"
          icon={<AutoRickshawIcon className="h-5 w-5 text-[#059669]" />}
          onClick={() => handleMainTabChange('autos')}
        />
        <StatCard
          label="Active Routes"
          value={routes.filter((r) => r.isActive).length}
          hint={`${routes.length} total neighborhood routes`}
          tone="default"
          icon={<RoutesIcon className="h-5 w-5 text-[#26043A]" />}
          onClick={() => handleMainTabChange('routes')}
        />
      </div>

      {/* Unified Tabbed Workspace */}
      <SectionCard
        title="Drivers, Autos & Routes Hub"
        subtitle="Manage auto drivers, inspect live running routes & GPS map, approve auto-rickshaws, and configure neighborhood routes"
        actions={
          mainTab === 'autos' && canManageVehicles ? (
            <button
              type="button"
              onClick={() => setShowAddAuto((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Auto</span>
            </button>
          ) : mainTab === 'routes' && canManageRoutes ? (
            <button
              type="button"
              onClick={() => setShowAddRoute((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Route</span>
            </button>
          ) : undefined
        }
      >
        <div className="mb-5">
          <Tabs
            activeTab={mainTab}
            onChange={handleMainTabChange}
            tabs={[
              { key: 'drivers', label: 'Auto Drivers', count: drivers.length },
              { key: 'autos', label: 'Autos', count: autos.length },
              { key: 'routes', label: 'Routes', count: routes.length },
            ]}
          />
        </div>

        {/* TAB 1: AUTO DRIVERS */}
        {mainTab === 'drivers' && (
          <>
            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search by driver name, auto reg, or route..."
              filters={[
                {
                  label: 'Verification Status',
                  value: statusFilter,
                  onChange: (v) => {
                    setStatusFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Status', value: 'ALL' },
                    { label: 'Approved', value: 'APPROVED' },
                    { label: 'Pending', value: 'PENDING' },
                    { label: 'Rejected', value: 'REJECTED' },
                    { label: 'Suspended', value: 'SUSPENDED' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredDrivers.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-drivers',
                      [
                        'Driver Name',
                        'Current Running Route',
                        'Assigned Auto',
                        'Trips',
                        'Verification Status',
                      ],
                      filteredDrivers.map((d) => {
                        const dJourneys = journeysByDriverId.get(d.id) ?? [];
                        const active = dJourneys.find(
                          (j) => j.status === 'ACTIVE',
                        );
                        return [
                          d.user.displayName,
                          active
                            ? `${active.route?.code} (${active.route?.name})`
                            : 'Idle',
                          (active ?? dJourneys[0])?.vehicle
                            ?.registrationNumber ?? 'Unassigned',
                          dJourneys.length,
                          d.verificationStatus,
                        ];
                      }),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredDrivers.slice(
                (page - 1) * PAGE_SIZE,
                page * PAGE_SIZE,
              )}
              rowKey={(d) => d.id}
              emptyMessage="No drivers match the current filters."
              onRowClick={(d) => openPortfolio(d.id, 'overview')}
              pagination={{
                totalItems: filteredDrivers.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'driver',
                  header: 'Auto Driver',
                  sortValue: (d) => d.user.displayName,
                  render: (d) => (
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge name={d.user.displayName} />
                      <div>
                        <p className="font-semibold text-[#111315]">
                          {d.user.displayName}
                        </p>
                        <p className="font-mono text-[10px] text-[#8C939D]">
                          AES-256-GCM License Vault
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'running',
                  header: 'Current Running Route',
                  render: (d) => {
                    const dJourneys = journeysByDriverId.get(d.id) ?? [];
                    const active = dJourneys.find((j) => j.status === 'ACTIVE');
                    if (active) {
                      return (
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                          <div>
                            <p className="font-bold text-[#059669]">
                              {active.route?.code} · {active.route?.name}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Live GPS active ·{' '}
                              {(active.passengers ?? []).length} child(ren)
                            </p>
                          </div>
                        </div>
                      );
                    }
                    const latest = dJourneys[0];
                    return latest ? (
                      <div>
                        <p className="font-medium text-slate-700">
                          {latest.route?.code} · {latest.route?.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Idle · Last {latest.status.toLowerCase()}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Idle · No route assigned
                      </span>
                    );
                  },
                },
                {
                  key: 'auto',
                  header: 'Assigned Auto',
                  render: (d) => {
                    const dJourneys = journeysByDriverId.get(d.id) ?? [];
                    const reg = (
                      dJourneys.find((j) => j.status === 'ACTIVE') ??
                      dJourneys[0]
                    )?.vehicle?.registrationNumber;
                    return reg ? (
                      <span className="font-mono font-semibold text-slate-800">
                        {reg}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Unassigned
                      </span>
                    );
                  },
                },
                {
                  key: 'trips',
                  header: 'Trips',
                  sortValue: (d) => (journeysByDriverId.get(d.id) ?? []).length,
                  render: (d) => (
                    <span className="font-semibold text-[#111315]">
                      {(journeysByDriverId.get(d.id) ?? []).length}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  header: 'Verification',
                  sortValue: (d) => d.verificationStatus,
                  render: (d) => <StatusBadge value={d.verificationStatus} />,
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  hideable: false,
                  render: (d) => {
                    const latestPending = (d.verifications ?? []).find(
                      (v) => v.status === 'PENDING',
                    );
                    const hasActive = (journeysByDriverId.get(d.id) ?? []).some(
                      (j) => j.status === 'ACTIVE',
                    );
                    return (
                      <TableActions>
                        {hasActive && (
                          <TableActionButton
                            label="Live Map"
                            tone="success"
                            icon={<TrackingIcon className="h-3.5 w-3.5" />}
                            onClick={() => openPortfolio(d.id, 'overview')}
                          />
                        )}
                        {canVerifyDrivers && latestPending && (
                          <>
                            <TableActionButton
                              label="Approve"
                              tone="success"
                              onClick={() =>
                                void handleReviewDriverVerification(
                                  d.id,
                                  latestPending.id,
                                  'APPROVED',
                                )
                              }
                            />
                            <TableActionButton
                              label="Reject"
                              tone="danger"
                              onClick={() =>
                                void handleReviewDriverVerification(
                                  d.id,
                                  latestPending.id,
                                  'REJECTED',
                                )
                              }
                            />
                          </>
                        )}
                        <TableActionButton
                          label="View Portfolio"
                          tone="primary"
                          icon={<EyeIcon className="h-3.5 w-3.5" />}
                          onClick={() => openPortfolio(d.id, 'overview')}
                        />
                      </TableActions>
                    );
                  },
                },
              ]}
            />
          </>
        )}

        {/* TAB 2: AUTOS */}
        {mainTab === 'autos' && (
          <>
            {showAddAuto && canManageVehicles && (
              <form
                onSubmit={handleCreateAuto}
                className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4"
              >
                <div>
                  <FieldLabel required>Auto Registration Number</FieldLabel>
                  <input
                    required
                    placeholder="KA-01-AU-5678"
                    value={autoReg}
                    onChange={(e) => setAutoReg(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <FieldLabel required>Seats</FieldLabel>
                  <input
                    type="number"
                    required
                    min={1}
                    max={6}
                    value={autoCap}
                    onChange={(e) => setAutoCap(e.target.value)}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="h-[34px] rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Save Auto
                </button>
              </form>
            )}

            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search by auto registration number..."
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
                    { label: 'Approved', value: 'APPROVED' },
                    { label: 'Pending', value: 'PENDING' },
                    { label: 'Suspended', value: 'SUSPENDED' },
                  ],
                },
                {
                  label: 'Seat Capacity',
                  value: capacityFilter,
                  onChange: (v) => {
                    setCapacityFilter(v);
                    setPage(1);
                  },
                  options: [
                    { label: 'All Seats', value: 'ALL' },
                    { label: '3 Seats', value: '3' },
                    { label: '4 Seats', value: '4' },
                    { label: '5 Seats', value: '5' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredAutos.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-autos',
                      ['Registration Number', 'Vehicle Type', 'Seats', 'Status'],
                      filteredAutos.map((v) => [
                        v.registrationNumber,
                        'Auto-Rickshaw',
                        v.capacity,
                        v.status,
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredAutos.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
              rowKey={(v) => v.id}
              emptyMessage="No autos match the current filters."
              pagination={{
                totalItems: filteredAutos.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'registration',
                  header: 'Auto Number',
                  render: (v) => (
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                        <AutoRickshawIcon className="h-4 w-4" />
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {v.registrationNumber}
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'type',
                  header: 'Vehicle Type',
                  cellClassName: 'text-slate-600',
                  render: () => 'Auto-Rickshaw',
                },
                {
                  key: 'seats',
                  header: 'Seats',
                  cellClassName: 'text-slate-600',
                  render: (v) => `${v.capacity} seats`,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (v) => <StatusBadge value={v.status} />,
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (v) => (
                    <TableActions>
                      {canManageVehicles && v.status !== 'APPROVED' && (
                        <TableActionButton
                          label="Approve"
                          tone="success"
                          onClick={() => void handleVehicleStatus(v.id, 'APPROVED')}
                        />
                      )}
                      {canManageVehicles && v.status === 'APPROVED' && (
                        <TableActionButton
                          label="Suspend"
                          tone="warning"
                          onClick={() => void handleVehicleStatus(v.id, 'SUSPENDED')}
                        />
                      )}
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}

        {/* TAB 3: ROUTES */}
        {mainTab === 'routes' && (
          <>
            {showAddRoute && canManageRoutes && (
              <form
                onSubmit={handleCreateRoute}
                className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4 sm:grid-cols-4"
              >
                <div>
                  <FieldLabel required>Route Code</FieldLabel>
                  <input
                    required
                    placeholder="e.g. RT-201"
                    value={routeCode}
                    onChange={(e) => setRouteCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <FieldLabel required>Route Name</FieldLabel>
                  <input
                    required
                    placeholder="Route Name"
                    value={routeName}
                    onChange={(e) => setRouteName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel required>Stop 1 Name</FieldLabel>
                  <input
                    required
                    placeholder="Stop 1 Name"
                    value={stop1Name}
                    onChange={(e) => setStop1Name(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <FieldLabel required>Stop 1 Lat</FieldLabel>
                  <input
                    required
                    type="number"
                    step="any"
                    placeholder="Stop 1 Lat"
                    value={stop1Lat}
                    onChange={(e) => setStop1Lat(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <FieldLabel required>Stop 1 Lng</FieldLabel>
                  <input
                    required
                    type="number"
                    step="any"
                    placeholder="Stop 1 Lng"
                    value={stop1Lng}
                    onChange={(e) => setStop1Lng(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel required>Stop 2 Name</FieldLabel>
                  <input
                    required
                    placeholder="Stop 2 Name"
                    value={stop2Name}
                    onChange={(e) => setStop2Name(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <FieldLabel required>Stop 2 Lat</FieldLabel>
                  <input
                    required
                    type="number"
                    step="any"
                    placeholder="Stop 2 Lat"
                    value={stop2Lat}
                    onChange={(e) => setStop2Lat(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <FieldLabel required>Stop 2 Lng</FieldLabel>
                  <input
                    required
                    type="number"
                    step="any"
                    placeholder="Stop 2 Lng"
                    value={stop2Lng}
                    onChange={(e) => setStop2Lng(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 sm:col-span-4"
                >
                  Save Route &amp; Stops
                </button>
              </form>
            )}

            <FilterBar
              searchValue={searchQuery}
              onSearchChange={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchPlaceholder="Search by route code or corridor name..."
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
                    { label: 'Inactive', value: 'INACTIVE' },
                  ],
                },
              ]}
              rightSlot={
                <ExportButton
                  disabled={filteredRoutes.length === 0}
                  onExport={() =>
                    exportRowsToCsv(
                      'kid-t-routes',
                      [
                        'Route Code',
                        'Route Name',
                        'Stops Count',
                        'Stops Sequence',
                        'Status',
                      ],
                      filteredRoutes.map((r) => [
                        r.code,
                        r.name,
                        r.stops.length,
                        r.stops.map((s) => `${s.sequence}. ${s.name}`).join(' -> '),
                        r.isActive ? 'ACTIVE' : 'INACTIVE',
                      ]),
                    )
                  }
                />
              }
            />

            <DataTable
              rows={filteredRoutes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
              rowKey={(r) => r.id}
              emptyMessage="No routes match the current filters."
              pagination={{
                totalItems: filteredRoutes.length,
                page,
                pageSize: PAGE_SIZE,
                onPageChange: setPage,
              }}
              columns={[
                {
                  key: 'route',
                  header: 'Route',
                  render: (r) => (
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge name={r.code} />
                      <div>
                        <p className="font-bold text-slate-900">{r.code}</p>
                        <p className="text-[11px] text-slate-500">{r.name}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'sequence',
                  header: 'Stops Sequence',
                  cellClassName: 'max-w-xs truncate text-slate-500',
                  render: (r) =>
                    r.stops.map((s) => `${s.sequence}. ${s.name}`).join(' → '),
                },
                {
                  key: 'stops',
                  header: 'Stops',
                  cellClassName: 'font-semibold text-slate-700',
                  render: (r) => r.stops.length,
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (r) => (
                    <StatusBadge value={r.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: () => (
                    <TableActions>
                      <TableActionButton
                        label="Live Tracking"
                        tone="primary"
                        icon={<EyeIcon className="h-3.5 w-3.5" />}
                        onClick={() => navigateTo('tracking')}
                      />
                    </TableActions>
                  ),
                },
              ]}
            />
          </>
        )}
      </SectionCard>

      {/* FULL DRIVER PORTFOLIO SLIDE-OVER DRAWER */}
      {portfolioDriver && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Driver portfolio for ${portfolioDriver.user.displayName}`}
          className="fixed inset-0 z-50 flex justify-end bg-[#26043A]/50 backdrop-blur-xs"
          onClick={() => setPortfolioDriverId(null)}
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
                    name={portfolioDriver.user.displayName}
                    size="md"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#26043A]">
                        {portfolioDriver.user.displayName}
                      </h2>
                      <StatusBadge value={portfolioDriver.verificationStatus} />
                      {portfolioActiveJourney && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FBF0] px-2.5 py-0.5 text-[10px] font-bold text-[#059669]">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#00C853]" />
                          ON ROUTE NOW
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Auto Driver Portfolio · ID{' '}
                      <span className="font-mono">
                        {portfolioDriver.id.slice(0, 8)}
                      </span>{' '}
                      · License Vault: AES-256-GCM Encrypted
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPortfolioDriverId(null)}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  ✕ Close
                </button>
              </div>

              {/* Quick Portfolio Metrics */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Autos
                  </p>
                  <p className="text-base font-extrabold text-[#26043A]">
                    {portfolioVehicles.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Routes
                  </p>
                  <p className="text-base font-extrabold text-[#26043A]">
                    {portfolioRoutes.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Children
                  </p>
                  <p className="text-base font-extrabold text-[#059669]">
                    {portfolioChildren.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">
                    Trips
                  </p>
                  <p className="text-base font-extrabold text-[#26043A]">
                    {portfolioJourneys.length}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase text-emerald-700">
                    Est. Bonus
                  </p>
                  <p className="font-mono text-base font-extrabold text-[#059669]">
                    ₹{portfolioChildren.length * DRIVER_BONUS_PER_CHILD_INR}/mo
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <Tabs
                  activeTab={portfolioTab}
                  onChange={setPortfolioTab}
                  tabs={[
                    { key: 'overview', label: 'Live Route & Overview' },
                    {
                      key: 'routes',
                      label: 'Routes & Stops',
                      count: portfolioRoutes.length,
                    },
                    {
                      key: 'children',
                      label: 'Linked Children',
                      count: portfolioChildren.length,
                    },
                    {
                      key: 'trips',
                      label: 'Trip History',
                      count: portfolioJourneys.length,
                    },
                  ]}
                />
              </div>
            </div>

            {/* Scrollable Portfolio Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* TAB 1: LIVE RUNNING ROUTE + MAP + AUTOS + VERIFICATION */}
              {portfolioTab === 'overview' && (
                <>
                  {portfolioActiveJourney ? (
                    <MapView
                      title={`Current Running Route: ${portfolioActiveJourney.route?.code} · ${portfolioActiveJourney.route?.name}`}
                      subtitle={`Auto ${portfolioActiveJourney.vehicle?.registrationNumber ?? '—'} · ${(portfolioActiveJourney.passengers ?? []).length} child(ren) onboard · Active-only live GPS`}
                      selectedJourney={portfolioActiveJourney}
                      mapConfig={mapConfig}
                      activeRidesCount={1}
                    />
                  ) : (
                    <SectionCard
                      title="Current Running Route & Live Location"
                      subtitle="Active-only GPS privacy policy"
                    >
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
                        <p className="font-semibold text-slate-700">
                          No active trip currently running for{' '}
                          {portfolioDriver.user.displayName}.
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Live GPS location is shared strictly while an
                          authorized trip is active and stops automatically when
                          the trip ends.
                        </p>
                      </div>
                    </SectionCard>
                  )}

                  <SectionCard
                    title={`Assigned Auto-Rickshaws (${portfolioVehicles.length})`}
                  >
                    {portfolioVehicles.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400">
                        No vehicle assigned to this driver&apos;s journeys yet.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {portfolioVehicles.map((v) => (
                          <div
                            key={v.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                                <AutoRickshawIcon className="h-4 w-4" />
                              </span>
                              <div>
                                <p className="font-mono text-sm font-bold text-slate-900">
                                  {v.registrationNumber}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Auto-Rickshaw · {v.capacity} seats
                                </p>
                              </div>
                            </div>
                            <StatusBadge value={v.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </SectionCard>

                  <SectionCard
                    title={`Identity & License Verification Checks (${(portfolioDriver.verifications ?? []).length})`}
                    subtitle="Driver license and identity documents are encrypted at rest using AES-256-GCM"
                  >
                    {(portfolioDriver.verifications ?? []).length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400">
                        No verification submissions on record.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {(portfolioDriver.verifications ?? []).map((ver) => (
                          <div
                            key={ver.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                          >
                            <div>
                              <p className="font-mono font-bold text-slate-800">
                                Check #{ver.id.slice(0, 8)}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {ver.reviewedAt
                                  ? `Reviewed ${new Date(ver.reviewedAt).toLocaleDateString()}`
                                  : 'Awaiting safety review'}
                                {ver.expiresAt
                                  ? ` · Expires ${new Date(ver.expiresAt).toLocaleDateString()}`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge value={ver.status} />
                              {canVerifyDrivers && ver.status === 'PENDING' && (
                                <>
                                  <TableActionButton
                                    label="Approve"
                                    tone="success"
                                    onClick={() =>
                                      void handleReviewDriverVerification(
                                        portfolioDriver.id,
                                        ver.id,
                                        'APPROVED',
                                      )
                                    }
                                  />
                                  <TableActionButton
                                    label="Reject"
                                    tone="danger"
                                    onClick={() =>
                                      void handleReviewDriverVerification(
                                        portfolioDriver.id,
                                        ver.id,
                                        'REJECTED',
                                      )
                                    }
                                  />
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </SectionCard>
                </>
              )}

              {/* TAB 2: ROUTES & ORDERED STOPS */}
              {portfolioTab === 'routes' && (
                <SectionCard
                  title={`Assigned Routes & Ordered Stops (${portfolioRoutes.length})`}
                  actions={<RoutesIcon className="h-4 w-4 text-[#059669]" />}
                >
                  {portfolioRoutes.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      No routes assigned to this driver yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {portfolioRoutes.map((rt) => (
                        <div
                          key={rt.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-[#26043A]">
                              <span className="mr-1.5 font-mono text-[#059669]">
                                {rt.code}
                              </span>
                              {rt.name}
                            </p>
                            <StatusBadge
                              value={rt.isActive ? 'ACTIVE' : 'INACTIVE'}
                            />
                          </div>
                          {rt.stops.length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              {rt.stops
                                .slice()
                                .sort((a, b) => a.sequence - b.sequence)
                                .map((stop, idx) => (
                                  <React.Fragment key={stop.id}>
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                                      <span className="font-mono font-bold text-[#059669]">
                                        {stop.sequence}.
                                      </span>
                                      {stop.name}
                                    </span>
                                    {idx < rt.stops.length - 1 && (
                                      <span className="text-slate-300">→</span>
                                    )}
                                  </React.Fragment>
                                ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </SectionCard>
              )}

              {/* TAB 3: LINKED CHILDREN & PARENTS */}
              {portfolioTab === 'children' && (
                <SectionCard
                  title={`Linked Children & Parents (${portfolioChildren.length})`}
                  subtitle={`Monthly driver reward: ₹${DRIVER_BONUS_PER_CHILD_INR}/active child (Est. ₹${portfolioChildren.length * DRIVER_BONUS_PER_CHILD_INR}/mo)`}
                  actions={<ChildrenIcon className="h-4 w-4 text-[#059669]" />}
                >
                  {portfolioChildren.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      No children currently assigned to this driver&apos;s rides.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {portfolioChildren.map((c) => {
                        const verifiedLink = (c.guardianLinks ?? []).find(
                          (g) => g.status === 'VERIFIED',
                        );
                        const parentName = verifiedLink
                          ? parentNameByUserId.get(
                              verifiedLink.guardianUserId,
                            ) ?? 'Verified Parent'
                          : 'Unlinked Parent';
                        return (
                          <div
                            key={c.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <AvatarBadge name={c.fullName} size="sm" />
                              <div>
                                <p className="font-bold text-slate-900">
                                  {c.fullName}{' '}
                                  <span className="font-mono text-[10px] text-slate-500">
                                    ({c.displayCode})
                                  </span>
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Parent: <strong>{parentName}</strong> · Zone:{' '}
                                  {c.gradeOrGroup ?? 'Unassigned'}
                                </p>
                              </div>
                            </div>
                            <span className="rounded-full bg-[#E6FBF0] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#059669]">
                              +₹{DRIVER_BONUS_PER_CHILD_INR}/mo
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </SectionCard>
              )}

              {/* TAB 4: TRIP HISTORY WITH FILTERS */}
              {portfolioTab === 'trips' && (
                <SectionCard
                  title={`Driver Trip History (${filteredPortfolioTrips.length} of ${portfolioJourneys.length})`}
                  actions={
                    <ExportButton
                      disabled={filteredPortfolioTrips.length === 0}
                      onExport={() =>
                        exportRowsToCsv(
                          `kid-t-driver-trips-${portfolioDriver.user.displayName.toLowerCase().replace(/\s+/g, '-')}`,
                          ['Date', 'Route Code', 'Route Name', 'Auto Reg', 'Children', 'Status'],
                          filteredPortfolioTrips.map((j) => [
                            new Date(j.serviceDate).toLocaleDateString(),
                            j.route?.code ?? '',
                            j.route?.name ?? '',
                            j.vehicle?.registrationNumber ?? '',
                            (j.passengers ?? []).length,
                            j.status,
                          ]),
                        )
                      }
                    />
                  }
                >
                  <FilterBar
                    searchValue={tripSearch}
                    onSearchChange={setTripSearch}
                    searchPlaceholder="Filter trips by route code, name, or auto..."
                    filters={[
                      {
                        label: 'Trip Status',
                        value: tripStatusFilter,
                        onChange: setTripStatusFilter,
                        options: [
                          { label: 'All Status', value: 'ALL' },
                          { label: 'Active', value: 'ACTIVE' },
                          { label: 'Published', value: 'PUBLISHED' },
                          { label: 'Planned', value: 'PLANNED' },
                          { label: 'Completed', value: 'COMPLETED' },
                          { label: 'Cancelled', value: 'CANCELLED' },
                        ],
                      },
                      {
                        label: 'Date Range',
                        value: tripDateRange,
                        onChange: (v) => {
                          setTripExactDate('');
                          setTripDateRange(v as 'ALL' | 'TODAY' | '7D' | '30D');
                        },
                        options: [
                          { label: 'All Dates', value: 'ALL' },
                          { label: 'Today', value: 'TODAY' },
                          { label: 'Last 7 Days', value: '7D' },
                          { label: 'Last 30 Days', value: '30D' },
                        ],
                      },
                    ]}
                    rightSlot={
                      <input
                        type="date"
                        aria-label="Filter by exact date"
                        value={tripExactDate}
                        onChange={(e) => setTripExactDate(e.target.value)}
                        className="h-9 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#26043A] focus:outline-none"
                      />
                    }
                  />

                  {filteredPortfolioTrips.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      No trips match the selected filters.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredPortfolioTrips.map((j) => (
                        <div
                          key={j.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              <span className="mr-1.5 font-mono text-[#059669]">
                                {j.route?.code}
                              </span>
                              {j.route?.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {new Date(j.serviceDate).toLocaleDateString()} ·
                              Auto {j.vehicle?.registrationNumber ?? '—'} ·{' '}
                              {(j.passengers ?? []).length} child(ren)
                            </p>
                          </div>
                          <StatusBadge value={j.status} />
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
