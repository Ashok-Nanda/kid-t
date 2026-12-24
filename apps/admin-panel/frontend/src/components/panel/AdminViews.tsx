'use client';

import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  hasPermission,
  OrganizationRole,
  Permission,
  type AuthenticatedPrincipal,
} from '@kid-t/shared';
import {
  adminApi,
  type AdminAnalyticsResponse,
  type AuditEventRecord,
  type ChildRecord,
  type ClientMapConfig,
  type DriverRecord,
  type IncidentRecord,
  type JourneyRecord,
  type OrganizationMember,
  type OrganizationSummary,
  type ReferralRecord,
  type RouteRecord,
  type VehicleRecord,
} from '@/lib/api-client';
import {
  AutoRideOverviewChart,
  OnTimeDonutGauge,
  PerformanceTrendBarChart,
} from '@/components/Charts';
import { LiveMapCanvas } from '@/components/LiveMapCanvas';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  CheckCircleIcon,
  ChildrenIcon,
  DownloadIcon,
  EyeIcon,
  PlusIcon,
  ShieldIcon,
} from '@/components/Icons';
import {
  AvatarBadge,
  StatusBadge,
  TableFilterBar,
  TablePaginationFooter,
} from '@/components/TablePrimitives';

export type AdminNavKey =
  | 'dashboard'
  | 'children'
  | 'parents'
  | 'drivers'
  | 'autos'
  | 'routes'
  | 'tracking'
  | 'referrals'
  | 'reports'
  | 'staff';

const PAGE_SIZE = 6;

interface AdminViewsProps {
  activeNav: AdminNavKey;
  accessToken: string;
  principal: AuthenticatedPrincipal;
  organization: OrganizationSummary | null;
  analytics: AdminAnalyticsResponse | null;
  reportRange: '7d' | '30d' | '90d';
  onChangeReportRange: (range: '7d' | '30d' | '90d') => Promise<void>;
  members: OrganizationMember[];
  childrenList: ChildRecord[];
  drivers: DriverRecord[];
  autos: VehicleRecord[];
  routes: RouteRecord[];
  journeys: JourneyRecord[];
  incidents: IncidentRecord[];
  referrals: ReferralRecord[];
  auditEvents: AuditEventRecord[];
  mapConfig?: ClientMapConfig | null;
  onReloadAll: () => Promise<void>;
  onSwitchNav: (nav: AdminNavKey) => void;
  onOpenAuditSettings: () => void;
  setBanner: (msg: string | null) => void;
  setError: (msg: string | null) => void;
}

export function AdminViews({
  activeNav,
  accessToken,
  principal,
  organization,
  analytics,
  reportRange,
  onChangeReportRange,
  members,
  childrenList,
  drivers,
  autos,
  routes,
  journeys,
  incidents,
  referrals,
  auditEvents,
  mapConfig,
  onReloadAll,
  onSwitchNav,
  onOpenAuditSettings,
  setBanner,
  setError,
}: AdminViewsProps) {
  const canManageChildren = hasPermission(principal.role, Permission.CHILD_MANAGE);
  const canManageGuardians = hasPermission(principal.role, Permission.GUARDIAN_MANAGE);
  const canVerifyDrivers = hasPermission(principal.role, Permission.DRIVER_VERIFY);
  const canManageVehicles = hasPermission(principal.role, Permission.VEHICLE_MANAGE);
  const canManageRoutes = hasPermission(principal.role, Permission.ROUTE_MANAGE);
  const canManageJourneys = hasPermission(principal.role, Permission.JOURNEY_MANAGE);
  const canManageIncidents = hasPermission(principal.role, Permission.INCIDENT_MANAGE);
  const canManageUsers = hasPermission(principal.role, Permission.USER_MANAGE);
  const canReadAudit = hasPermission(principal.role, Permission.AUDIT_READ);

  // Table Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [secondaryFilter, setSecondaryFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setSecondaryFilter('ALL');
    setPage(1);
  }, [activeNav]);

  // Live tracking selection
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);

  // Add Child
  const [showAddChild, setShowAddChild] = useState(false);
  const [childCode, setChildCode] = useState('');
  const [childName, setChildName] = useState('');
  const [childZone, setChildZone] = useState('');

  // Link Guardian
  const [linkChildTargetId, setLinkChildTargetId] = useState<string | null>(null);
  const [linkGuardianUserId, setLinkGuardianUserId] = useState('');
  const [linkRelationship, setLinkRelationship] = useState('Parent');

  // Add Auto
  const [showAddAuto, setShowAddAuto] = useState(false);
  const [autoReg, setAutoReg] = useState('');
  const [autoCap, setAutoCap] = useState('4');

  // Add Route
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [routeCode, setRouteCode] = useState('');
  const [routeName, setRouteName] = useState('');
  const [stop1Name, setStop1Name] = useState('');
  const [stop1Lat, setStop1Lat] = useState('');
  const [stop1Lng, setStop1Lng] = useState('');
  const [stop2Name, setStop2Name] = useState('');
  const [stop2Lat, setStop2Lat] = useState('');
  const [stop2Lng, setStop2Lng] = useState('');

  // Assign Auto Ride
  const [showCreateRide, setShowCreateRide] = useState(false);
  const [jRouteId, setJRouteId] = useState('');
  const [jDriverId, setJDriverId] = useState('');
  const [jAutoId, setJAutoId] = useState('');
  const [jChildId, setJChildId] = useState('');

  // Add Staff Member
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffRole, setStaffRole] = useState<OrganizationRole>(
    OrganizationRole.SUPPORT_AGENT,
  );

  const q = searchQuery.trim().toLowerCase();
  const parents = useMemo(
    () => members.filter((m) => m.role === 'GUARDIAN'),
    [members],
  );
  const staffMembers = useMemo(
    () =>
      members.filter((m) =>
        [
          'PLATFORM_ADMIN',
          'ORG_ADMIN',
          'SUPPORT_AGENT',
          'SAFETY_REVIEWER',
          'TRANSPORT_COORDINATOR',
        ].includes(m.role),
      ),
    [members],
  );

  const openAlerts = incidents.filter((i) => i.status !== 'RESOLVED').length;
  const activeRides = journeys.filter((j) => j.status === 'ACTIVE').length;
  const approvedAutos = autos.filter((v) => v.status === 'APPROVED').length;
  const pendingAutos = autos.filter((v) => v.status === 'PENDING').length;

  const selectedJourney =
    journeys.find((j) => j.id === selectedJourneyId) ??
    journeys.find((j) => j.status === 'ACTIVE') ??
    journeys[0] ??
    null;

  const childZones = useMemo(() => {
    const set = new Set<string>();
    childrenList.forEach((c) => set.add(c.gradeOrGroup ?? 'Unassigned'));
    return Array.from(set);
  }, [childrenList]);

  const filteredChildren = useMemo(() => {
    return childrenList.filter((c) => {
      const links = c.guardianLinks ?? [];
      const hasVerified = links.some((g) => g.status === 'VERIFIED');
      const verifiedState = hasVerified ? 'VERIFIED' : 'PENDING';
      if (statusFilter !== 'ALL' && verifiedState !== statusFilter) return false;
      if (
        secondaryFilter !== 'ALL' &&
        (c.gradeOrGroup ?? 'Unassigned') !== secondaryFilter
      ) {
        return false;
      }
      if (
        q &&
        !c.fullName.toLowerCase().includes(q) &&
        !c.displayCode.toLowerCase().includes(q) &&
        !(c.gradeOrGroup ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [childrenList, statusFilter, secondaryFilter, q]);

  const filteredParents = useMemo(() => {
    return parents.filter((p) => {
      if (statusFilter !== 'ALL' && p.status.toUpperCase() !== statusFilter) {
        return false;
      }
      if (q && !p.user.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [parents, statusFilter, q]);

  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      if (
        statusFilter !== 'ALL' &&
        d.verificationStatus.toUpperCase() !== statusFilter
      ) {
        return false;
      }
      if (q && !d.user.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [drivers, statusFilter, q]);

  const filteredAutos = useMemo(() => {
    return autos.filter((v) => {
      if (statusFilter !== 'ALL' && v.status.toUpperCase() !== statusFilter) {
        return false;
      }
      if (secondaryFilter !== 'ALL' && String(v.capacity) !== secondaryFilter) {
        return false;
      }
      if (q && !v.registrationNumber.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [autos, statusFilter, secondaryFilter, q]);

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

  async function handleCreateChild(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createChild(accessToken, {
        displayCode: childCode,
        fullName: childName,
        gradeOrGroup: childZone || undefined,
      });
      setChildCode('');
      setChildName('');
      setChildZone('');
      setShowAddChild(false);
      setBanner('Child registered (name encrypted at rest).');
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add child.');
    }
  }

  async function handleLinkGuardian(e: FormEvent) {
    e.preventDefault();
    if (!linkChildTargetId || !linkGuardianUserId) return;
    setError(null);
    try {
      await adminApi.linkGuardian(accessToken, linkChildTargetId, {
        guardianUserId: linkGuardianUserId,
        relationship: linkRelationship.trim() || 'Parent',
      });
      setLinkChildTargetId(null);
      setLinkGuardianUserId('');
      setBanner('Guardian verified and linked to child.');
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link parent.');
    }
  }

  async function handleRevokeGuardian(childId: string, linkId: string) {
    setError(null);
    try {
      await adminApi.revokeGuardian(accessToken, childId, linkId);
      setBanner('Guardian link revoked.');
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke link.');
    }
  }

  async function handleReviewDriverVerification(
    driverId: string,
    verificationId: string,
    decision: 'APPROVED' | 'REJECTED',
  ) {
    setError(null);
    try {
      await adminApi.reviewDriverVerification(accessToken, driverId, verificationId, {
        decision,
        reviewNotes: `Reviewed via Admin Panel (${decision}).`,
      });
      setBanner(`Driver verification marked ${decision}.`);
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review verification.');
    }
  }

  async function handleCreateAuto(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createVehicle(accessToken, {
        registrationNumber: autoReg,
        capacity: Number(autoCap) || 4,
      });
      setAutoReg('');
      setShowAddAuto(false);
      setBanner('Auto registered (pending approval).');
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add auto.');
    }
  }

  async function handleVehicleStatus(
    vehicleId: string,
    status: 'APPROVED' | 'SUSPENDED' | 'RETIRED',
  ) {
    setError(null);
    try {
      await adminApi.updateVehicleStatus(accessToken, vehicleId, status);
      setBanner(`Auto status updated to ${status}.`);
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update auto.');
    }
  }

  async function handleCreateRoute(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const lat1 = Number(stop1Lat);
      const lng1 = Number(stop1Lng);
      const lat2 = Number(stop2Lat);
      const lng2 = Number(stop2Lng);
      if (!Number.isFinite(lat1) || !Number.isFinite(lng1) || !Number.isFinite(lat2) || !Number.isFinite(lng2)) {
        throw new Error('Enter valid numeric latitude and longitude for both stops.');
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
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create route.');
    }
  }

  async function handleCreateRide(e: FormEvent) {
    e.preventDefault();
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
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ride.');
    }
  }

  async function handlePublishRide(id: string) {
    setError(null);
    try {
      await adminApi.publishJourney(accessToken, id);
      setBanner('Auto ride published to assigned driver.');
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish ride.');
    }
  }

  async function handleUpdateIncident(
    id: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    setError(null);
    try {
      await adminApi.updateIncident(
        accessToken,
        id,
        status,
        status === 'RESOLVED' ? 'Resolved by Kid T Admin.' : undefined,
      );
      setBanner(`Alert marked ${status}.`);
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert.');
    }
  }

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createMember(accessToken, {
        displayName: staffName.trim(),
        email: staffEmail.trim(),
        ...(staffPhone.trim() ? { phone: staffPhone.trim() } : {}),
        role: staffRole,
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
      setShowAddStaff(false);
      setBanner(`Added staff member with role ${staffRole}.`);
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add staff member.');
    }
  }

  async function handleUpdateMember(
    membershipId: string,
    payload: { role?: OrganizationRole; status?: 'ACTIVE' | 'REVOKED' },
  ) {
    setError(null);
    try {
      await adminApi.updateMember(accessToken, membershipId, payload);
      setBanner('Staff membership updated.');
      await onReloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update member.');
    }
  }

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

  if (activeNav === 'dashboard') {
    const summary = analytics?.summary;
    return (
      <>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
              <ChildrenIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
              {summary?.totalChildren ?? childrenList.length}
            </p>
            <p className="text-xs font-medium text-slate-500">Registered Children</p>
            <p className="mt-1.5 text-[11px] font-semibold text-[#059669]">
              {summary?.verifiedChildLinks ?? 0} verified guardian links
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
              <AutoRickshawIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
              {summary?.approvedVehicles ?? approvedAutos}
            </p>
            <p className="text-xs font-medium text-slate-500">Approved Autos</p>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              {summary?.pendingVehicles ?? pendingAutos} pending · {summary?.approvedDrivers ?? 0} verified drivers
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-600">
              <CheckCircleIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
              {(summary?.activeJourneys ?? activeRides) +
                (summary?.activeRecurringRides ?? 0) +
                (summary?.activeDirectRides ?? 0)}
            </p>
            <p className="text-xs font-medium text-slate-500">Active Auto Rides</p>
            <p className="mt-1.5 text-[11px] font-semibold text-emerald-600">
              {summary?.totalRidesAll ?? journeys.length} total recorded rides
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100/80 text-rose-600">
              <AlertTriangleIcon className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
              {openAlerts}
            </p>
            <p className="text-xs font-medium text-slate-500">Unresolved Alerts</p>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              {summary?.openSupportTickets ?? 0} open support tickets
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AutoRideOverviewChart
              series={analytics?.dailySeries ?? []}
              range={reportRange}
              onRangeChange={onChangeReportRange}
            />
          </div>

          <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent Audit Activity</h2>
              {canReadAudit && (
                <button
                  type="button"
                  onClick={onOpenAuditSettings}
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  View All →
                </button>
              )}
            </div>

            {auditEvents.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {canReadAudit
                  ? 'No recent operational activity logged yet.'
                  : 'Audit timeline requires AUDIT_READ permission.'}
              </p>
            ) : (
              <div className="relative space-y-4 pl-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-slate-200">
                {auditEvents.slice(0, 5).map((evt, idx) => {
                  const dotColor =
                    evt.outcome === 'SUCCESS'
                      ? idx % 2 === 0
                        ? 'bg-[#00C853]'
                        : 'bg-emerald-500'
                      : 'bg-amber-500';
                  const readableAction = evt.action
                    .replace(/[._]/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase());
                  return (
                    <div
                      key={evt.id}
                      className="relative flex items-start justify-between gap-2 text-xs"
                    >
                      <span
                        className={`absolute -left-4 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${dotColor}`}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">
                          {readableAction}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {evt.resourceType}
                          {evt.actorRole ? ` · ${evt.actorRole}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] font-medium text-slate-400">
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
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Scheduled &amp; Active Journeys ({journeys.length})
              </h2>
              <p className="text-[11px] text-slate-400">
                Publish planned rides to verified auto drivers or open live tracking
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchNav('tracking')}
              className="text-xs font-semibold text-[#059669] hover:underline"
            >
              Open Live Tracking →
            </button>
          </div>

          {journeys.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
              No journeys scheduled yet. Assign one from Live Tracking.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {journeys.slice(0, 4).map((j) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      <span className="mr-1.5 font-mono text-[#059669]">
                        {j.route?.code}
                      </span>
                      {j.route?.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      Auto {j.vehicle?.registrationNumber} · {j.driver?.user?.displayName} ·{' '}
                      {(j.passengers ?? []).length} child
                    </p>
                  </div>
                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    <StatusBadge value={j.status} />
                    {canManageJourneys && j.status === 'PLANNED' && (
                      <button
                        type="button"
                        onClick={() => handlePublishRide(j.id)}
                        className="rounded-full bg-[#26043A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#380954]"
                      >
                        Publish
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    );
  }

  if (activeNav === 'children') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Registered Children</h2>
            <p className="text-xs text-slate-400">
              Encrypted child profiles linked to verified parents
            </p>
          </div>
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

        {showAddChild && canManageChildren && (
          <form
            onSubmit={handleCreateChild}
            className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4 sm:grid-cols-4"
          >
            <input
              required
              placeholder="KID-002"
              value={childCode}
              onChange={(e) => setChildCode(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Child Full Name"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              placeholder="Pickup Zone (e.g. East Zone)"
              value={childZone}
              onChange={(e) => setChildZone(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Save Child
            </button>
          </form>
        )}

        {linkChildTargetId && canManageGuardians && (
          <form
            onSubmit={handleLinkGuardian}
            className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-purple-200 bg-purple-50/60 p-4 sm:grid-cols-4"
          >
            <select
              required
              value={linkGuardianUserId}
              onChange={(e) => setLinkGuardianUserId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="">Select Verified Parent...</option>
              {parents.map((p) => (
                <option key={p.user.id} value={p.user.id}>
                  {p.user.displayName}
                </option>
              ))}
            </select>
            <input
              required
              value={linkRelationship}
              onChange={(e) => setLinkRelationship(e.target.value)}
              placeholder="Relationship (e.g. Mother)"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#26043A] px-3 py-2 text-xs font-semibold text-white"
            >
              Verify &amp; Link Parent
            </button>
            <button
              type="button"
              onClick={() => setLinkChildTargetId(null)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
          </form>
        )}

        <TableFilterBar
          searchValue={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search by child name or code..."
          filters={[
            {
              label: 'Pickup Zone',
              value: secondaryFilter,
              onChange: (v) => {
                setSecondaryFilter(v);
                setPage(1);
              },
              options: [
                { label: 'All Zones', value: 'ALL' },
                ...childZones.map((z) => ({ label: z, value: z })),
              ],
            },
            {
              label: 'Parent Verification',
              value: statusFilter,
              onChange: (v) => {
                setStatusFilter(v);
                setPage(1);
              },
              options: [
                { label: 'All Status', value: 'ALL' },
                { label: 'Verified', value: 'VERIFIED' },
                { label: 'Pending', value: 'PENDING' },
              ],
            },
          ]}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-3">#</th>
                <th className="py-3 pr-3">Child</th>
                <th className="py-3 pr-3">Pickup Zone</th>
                <th className="py-3 pr-3">Child Code</th>
                <th className="py-3 pr-3">Parent Link</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredChildren
                .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                .map((c, idx) => {
                  const verifiedLinks = c.guardianLinks.filter(
                    (g) => g.status === 'VERIFIED',
                  );
                  return (
                    <tr key={c.id} className="transition hover:bg-slate-50/80">
                      <td className="py-3 pr-3 text-slate-400">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge name={c.fullName} />
                          <span className="font-semibold text-slate-900">
                            {c.fullName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {c.gradeOrGroup ?? 'Unassigned'}
                      </td>
                      <td className="py-3 pr-3 font-mono font-semibold text-slate-700">
                        {c.displayCode}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge
                          value={verifiedLinks.length > 0 ? 'VERIFIED' : 'PENDING'}
                        />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canManageGuardians && (
                            <button
                              type="button"
                              onClick={() => setLinkChildTargetId(c.id)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#26043A] hover:bg-[#F3E8FF]"
                            >
                              Link Parent
                            </button>
                          )}
                          {canManageGuardians && verifiedLinks[0] && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRevokeGuardian(c.id, verifiedLinks[0].id)
                              }
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Revoke
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setBanner(
                                `Child ${c.fullName} (${c.displayCode}) · ${verifiedLinks.length} verified parent link(s).`,
                              )
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                            title="View child details"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <TablePaginationFooter
          totalItems={filteredChildren.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    );
  }

  if (activeNav === 'parents') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Registered Parents</h2>
          <p className="text-xs text-slate-400">
            Authorized parents linked to child auto rides
          </p>
        </div>

        <TableFilterBar
          searchValue={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search by parent name..."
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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-3">#</th>
                <th className="py-3 pr-3">Parent</th>
                <th className="py-3 pr-3">Role</th>
                <th className="py-3 pr-3">Member Since</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParents
                .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                .map((p, idx) => (
                  <tr key={p.id} className="transition hover:bg-slate-50/80">
                    <td className="py-3 pr-3 text-slate-400">
                      {(page - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <AvatarBadge name={p.user.displayName} />
                        <span className="font-semibold text-slate-900">
                          {p.user.displayName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-600">Parent</td>
                    <td className="py-3 pr-3 text-slate-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge value={p.status} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setBanner(
                            `Parent ${p.user.displayName} · Membership Status: ${p.status}.`,
                          )
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TablePaginationFooter
          totalItems={filteredParents.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    );
  }

  if (activeNav === 'drivers') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Auto Drivers &amp; Verification Queue
          </h2>
          <p className="text-xs text-slate-400">
            Verified auto-rickshaw drivers with encrypted license records
          </p>
        </div>

        <TableFilterBar
          searchValue={searchQuery}
          onSearchChange={(v) => {
            setSearchQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search by auto driver name..."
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
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-3">#</th>
                <th className="py-3 pr-3">Auto Driver</th>
                <th className="py-3 pr-3">License Vault</th>
                <th className="py-3 pr-3">Checks</th>
                <th className="py-3 pr-3">Verification</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDrivers
                .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                .map((d, idx) => {
                  const verifications = d.verifications ?? [];
                  const latestPending = verifications.find(
                    (v) => v.status === 'PENDING',
                  );
                  return (
                    <tr key={d.id} className="transition hover:bg-slate-50/80">
                      <td className="py-3 pr-3 text-slate-400">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge name={d.user.displayName} />
                          <span className="font-semibold text-slate-900">
                            {d.user.displayName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-slate-500">
                        AES-256-GCM Encrypted
                      </td>
                      <td className="py-3 pr-3 text-slate-600">
                        {(d.verifications ?? []).length} record(s)
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge value={d.verificationStatus} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canVerifyDrivers && latestPending && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewDriverVerification(
                                    d.id,
                                    latestPending.id,
                                    'APPROVED',
                                  )
                                }
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewDriverVerification(
                                    d.id,
                                    latestPending.id,
                                    'REJECTED',
                                  )
                                }
                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setBanner(
                                `Auto Driver ${d.user.displayName} · Status: ${d.verificationStatus}.`,
                              )
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <TablePaginationFooter
          totalItems={filteredDrivers.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    );
  }

  if (activeNav === 'autos') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Registered Autos</h2>
            <p className="text-xs text-slate-400">
              Approve and manage auto-rickshaws operating on Kid T routes
            </p>
          </div>
          {canManageVehicles && (
            <button
              type="button"
              onClick={() => setShowAddAuto((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Auto</span>
            </button>
          )}
        </div>

        {showAddAuto && canManageVehicles && (
          <form
            onSubmit={handleCreateAuto}
            className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4"
          >
            <input
              required
              placeholder="KA-01-AU-5678"
              value={autoReg}
              onChange={(e) => setAutoReg(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={1}
              max={6}
              value={autoCap}
              onChange={(e) => setAutoCap(e.target.value)}
              className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Save Auto
            </button>
          </form>
        )}

        <TableFilterBar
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
              value: secondaryFilter,
              onChange: (v) => {
                setSecondaryFilter(v);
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
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-3">#</th>
                <th className="py-3 pr-3">Auto Number</th>
                <th className="py-3 pr-3">Vehicle Type</th>
                <th className="py-3 pr-3">Seats</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAutos
                .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                .map((v, idx) => (
                  <tr key={v.id} className="transition hover:bg-slate-50/80">
                    <td className="py-3 pr-3 text-slate-400">
                      {(page - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                          <AutoRickshawIcon className="h-4 w-4" />
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {v.registrationNumber}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-slate-600">Auto-Rickshaw</td>
                    <td className="py-3 pr-3 text-slate-600">{v.capacity} seats</td>
                    <td className="py-3 pr-3">
                      <StatusBadge value={v.status} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {canManageVehicles && v.status !== 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => handleVehicleStatus(v.id, 'APPROVED')}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Approve
                          </button>
                        )}
                        {canManageVehicles && v.status === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => handleVehicleStatus(v.id, 'SUSPENDED')}
                            className="rounded-lg border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TablePaginationFooter
          totalItems={filteredAutos.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    );
  }

  if (activeNav === 'routes') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Auto Pickup &amp; Drop Routes
            </h2>
            <p className="text-xs text-slate-400">
              Ordered pickup and drop-off stops for verified auto rides
            </p>
          </div>
          {canManageRoutes && (
            <button
              type="button"
              onClick={() => setShowAddRoute((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Route</span>
            </button>
          )}
        </div>

        {showAddRoute && canManageRoutes && (
          <form
            onSubmit={handleCreateRoute}
            className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4 sm:grid-cols-4"
          >
            <input
              required
              placeholder="Route Code (e.g. RT-201)"
              value={routeCode}
              onChange={(e) => setRouteCode(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Route Name"
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-3"
            />
            <input
              required
              placeholder="Stop 1 Name"
              value={stop1Name}
              onChange={(e) => setStop1Name(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Stop 1 Lat"
              value={stop1Lat}
              onChange={(e) => setStop1Lat(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Stop 1 Lng"
              value={stop1Lng}
              onChange={(e) => setStop1Lng(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Stop 2 Name"
              value={stop2Name}
              onChange={(e) => setStop2Name(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Stop 2 Lat"
              value={stop2Lat}
              onChange={(e) => setStop2Lat(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Stop 2 Lng"
              value={stop2Lng}
              onChange={(e) => setStop2Lng(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 sm:col-span-4"
            >
              Save Route &amp; Stops
            </button>
          </form>
        )}

        <TableFilterBar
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
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-3">#</th>
                <th className="py-3 pr-3">Route</th>
                <th className="py-3 pr-3">Stops Sequence</th>
                <th className="py-3 pr-3">Stops</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoutes
                .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                .map((r, idx) => (
                  <tr key={r.id} className="transition hover:bg-slate-50/80">
                    <td className="py-3 pr-3 text-slate-400">
                      {(page - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <AvatarBadge name={r.code} />
                        <div>
                          <p className="font-bold text-slate-900">{r.code}</p>
                          <p className="text-[11px] text-slate-500">{r.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-xs truncate py-3 pr-3 text-slate-500">
                      {r.stops.map((s) => `${s.sequence}. ${s.name}`).join(' → ')}
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-700">
                      {r.stops.length}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge value={r.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSwitchNav('tracking')}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TablePaginationFooter
          totalItems={filteredRoutes.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    );
  }

  if (activeNav === 'tracking') {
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
          <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card lg:col-span-4">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Journeys ({journeys.length})
              </h3>
              <span className="text-[11px] font-semibold text-[#059669]">
                Select to focus
              </span>
            </div>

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
                        {j.driver?.user?.displayName} · {(j.passengers ?? []).length} child
                      </p>
                      {canManageJourneys && j.status === 'PLANNED' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePublishRide(j.id);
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
          </div>

          <div className="space-y-5 lg:col-span-8">
            <LiveMapCanvas
              selectedJourney={selectedJourney}
              mapConfig={mapConfig}
              activeRidesCount={activeRides}
            />

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">
                  Safety Alerts &amp; Incident Escalations ({incidents.length})
                </h4>
                <span className="text-[11px] font-medium text-slate-400">
                  {openAlerts} unresolved
                </span>
              </div>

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
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateIncident(inc.id, 'ACKNOWLEDGED')
                            }
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                          >
                            Acknowledge
                          </button>
                        )}
                        {canManageIncidents && inc.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateIncident(inc.id, 'RESOLVED')
                            }
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeNav === 'referrals') {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Parent Referrals &amp; Rewards ({referrals.length})
          </h2>
          <p className="text-xs text-slate-400">
            Track parent referral invitations, subscription activations, and reward points
          </p>
        </div>
        {referrals.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
            No parent referrals recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-3">Referrer Parent</th>
                  <th className="py-3 pr-3">Invited Parent</th>
                  <th className="py-3 pr-3">Masked Contact</th>
                  <th className="py-3 pr-3">Points</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {referrals.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-3 font-semibold text-slate-900">
                      {r.referrer.displayName}
                    </td>
                    <td className="py-3 pr-3 text-slate-700">{r.referredName}</td>
                    <td className="py-3 pr-3 font-mono text-slate-500">
                      {r.referredContactMasked}
                    </td>
                    <td className="py-3 pr-3 font-bold text-[#059669]">
                      {r.pointsAwarded} pts
                    </td>
                    <td className="py-3 pr-3">
                      <StatusBadge value={r.status} />
                    </td>
                    <td className="py-3 text-right text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (activeNav === 'reports') {
    const summary = analytics?.summary;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <select
            aria-label="Report period"
            value={reportRange}
            onChange={(e) =>
              onChangeReportRange(e.target.value as '7d' | '30d' | '90d')
            }
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#26043A] px-4 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            <span>Export Report</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100/80 text-emerald-600">
              <CheckCircleIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                {summary?.completionRatePercent !== null &&
                summary?.completionRatePercent !== undefined
                  ? `${summary.completionRatePercent.toFixed(1)}%`
                  : '—'}
              </p>
              <p className="text-xs font-medium text-slate-500">
                Ride Completion Rate
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {summary?.completedRidesAll ?? 0} of {summary?.totalRidesAll ?? 0} rides completed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
              <AutoRickshawIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                {summary?.totalRidesAll ?? 0}
              </p>
              <p className="text-xs font-medium text-slate-500">
                Total Rides Recorded
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {summary?.totalJourneys ?? 0} scheduled · {summary?.totalDirectRides ?? 0} direct
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
              <ShieldIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                {summary?.openIncidents ?? openAlerts}
              </p>
              <p className="text-xs font-medium text-slate-500">
                Open Safety Incidents
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {summary?.resolvedIncidents ?? 0} resolved · {summary?.openSupportTickets ?? 0} open tickets
              </p>
            </div>
          </div>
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

  // staff management
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Staff &amp; Role Management ({staffMembers.length})
          </h2>
          <p className="text-xs text-slate-400">
            Assign Admin, Support Agent, Safety Reviewer, or Transport Coordinator roles
          </p>
        </div>
        {canManageUsers && (
          <button
            type="button"
            onClick={() => setShowAddStaff((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum hover:bg-[#380954]"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Add Staff Member</span>
          </button>
        )}
      </div>

      {showAddStaff && canManageUsers && (
        <form
          onSubmit={handleCreateStaff}
          className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-purple-200 bg-purple-50/50 p-4 sm:grid-cols-5"
        >
          <input
            required
            placeholder="Full Name"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <input
            required
            type="email"
            placeholder="Staff Email"
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <input
            type="tel"
            placeholder="Phone (optional)"
            value={staffPhone}
            onChange={(e) => setStaffPhone(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <select
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value as OrganizationRole)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value={OrganizationRole.SUPPORT_AGENT}>SUPPORT_AGENT</option>
            <option value={OrganizationRole.SAFETY_REVIEWER}>SAFETY_REVIEWER</option>
            <option value={OrganizationRole.TRANSPORT_COORDINATOR}>
              TRANSPORT_COORDINATOR
            </option>
            <option value={OrganizationRole.ORG_ADMIN}>ORG_ADMIN</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Add Staff
          </button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="py-3 pr-3">Staff Member</th>
              <th className="py-3 pr-3">Role</th>
              <th className="py-3 pr-3">Status</th>
              <th className="py-3 pr-3">Joined</th>
              <th className="py-3 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {staffMembers.map((m) => {
              const isSelf = m.user.id === principal.userId;
              return (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <AvatarBadge name={m.user.displayName} />
                      <span className="font-semibold text-slate-900">
                        {m.user.displayName}
                        {isSelf && (
                          <span className="ml-1.5 text-[10px] text-[#059669]">
                            (You)
                          </span>
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    {canManageUsers && !isSelf ? (
                      <select
                        value={m.role}
                        onChange={(e) =>
                          handleUpdateMember(m.id, {
                            role: e.target.value as OrganizationRole,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                      >
                        <option value={OrganizationRole.ORG_ADMIN}>ORG_ADMIN</option>
                        <option value={OrganizationRole.SUPPORT_AGENT}>
                          SUPPORT_AGENT
                        </option>
                        <option value={OrganizationRole.SAFETY_REVIEWER}>
                          SAFETY_REVIEWER
                        </option>
                        <option value={OrganizationRole.TRANSPORT_COORDINATOR}>
                          TRANSPORT_COORDINATOR
                        </option>
                      </select>
                    ) : (
                      <span className="font-mono font-semibold text-slate-700">
                        {m.role}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge value={m.status} />
                  </td>
                  <td className="py-3 pr-3 text-slate-400">
                    {new Date(m.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 text-right">
                    {canManageUsers && !isSelf && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateMember(m.id, {
                            status: m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE',
                          })
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          m.status === 'ACTIVE'
                            ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {m.status === 'ACTIVE' ? 'Revoke' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
