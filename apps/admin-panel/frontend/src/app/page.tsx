'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  hasPermission,
  Permission,
  type AuthenticatedPrincipal,
} from '@kid-t/shared';
import {
  adminApi,
  type AuditEventRecord,
  type ChildRecord,
  type DriverRecord,
  type IncidentRecord,
  type JourneyRecord,
  type OrganizationMember,
  type OrganizationSummary,
  type RouteRecord,
  type VehicleRecord,
} from '@/lib/api-client';

type NavKey =
  | 'dashboard'
  | 'children'
  | 'parents'
  | 'drivers'
  | 'autos'
  | 'routes'
  | 'tracking'
  | 'reports'
  | 'settings';

function StatusBadge({ value }: { value: string }) {
  const upper = value.toUpperCase();
  const cls =
    upper === 'ACTIVE' ||
    upper === 'APPROVED' ||
    upper === 'VERIFIED' ||
    upper === 'PUBLISHED' ||
    upper === 'RESOLVED' ||
    upper === 'COMPLETED' ||
    upper === 'SUCCESS'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : upper === 'PENDING' || upper === 'PLANNED' || upper === 'ACKNOWLEDGED'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-rose-50 text-rose-700 border-rose-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      {value}
    </span>
  );
}

export default function AdminHomePage() {
  const [email, setEmail] = useState('admin@kidt-auto.example');
  const [password, setPassword] = useState('');
  const [organizationSlug, setOrganizationSlug] = useState('kid-t-auto-network');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(
    null,
  );

  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [organization, setOrganization] = useState<OrganizationSummary | null>(
    null,
  );
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverRecord[]>([]);
  const [autos, setAutos] = useState<VehicleRecord[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);

  // Inline Create Forms
  const [showAddChild, setShowAddChild] = useState(false);
  const [childCode, setChildCode] = useState('');
  const [childName, setChildName] = useState('');
  const [childZone, setChildZone] = useState('');

  const [showAddAuto, setShowAddAuto] = useState(false);
  const [autoReg, setAutoReg] = useState('');
  const [autoCap, setAutoCap] = useState('4');

  const [showCreateRide, setShowCreateRide] = useState(false);
  const [jRouteId, setJRouteId] = useState('');
  const [jDriverId, setJDriverId] = useState('');
  const [jAutoId, setJAutoId] = useState('');
  const [jChildId, setJChildId] = useState('');

  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard(token: string, me: AuthenticatedPrincipal) {
    const [
      orgData,
      memberData,
      childData,
      driverData,
      autoData,
      routeData,
      journeyData,
      incidentData,
      auditData,
    ] = await Promise.all([
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.getOrganization(token)
        : Promise.resolve(null),
      hasPermission(me.role, Permission.USER_READ)
        ? adminApi.listMembers(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.CHILD_READ)
        ? adminApi.listChildren(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listDrivers(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listVehicles(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listRoutes(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listJourneys(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listIncidents(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.AUDIT_READ)
        ? adminApi.listAuditEvents(token, 25)
        : Promise.resolve([]),
    ]);

    setOrganization(orgData);
    setMembers(memberData);
    setChildren(childData);
    setDrivers(driverData);
    setAutos(autoData);
    setRoutes(routeData);
    setJourneys(journeyData);
    setIncidents(incidentData);
    setAuditEvents(auditData);

    if (!jRouteId && routeData.length > 0) setJRouteId(routeData[0].id);
    if (!jDriverId && driverData.length > 0) setJDriverId(driverData[0].id);
    if (!jAutoId && autoData.length > 0) setJAutoId(autoData[0].id);
    if (!jChildId && childData.length > 0) setJChildId(childData[0].id);
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.login(
        email,
        password,
        organizationSlug.trim() || undefined,
      );
      setAccessToken(auth.accessToken);
      const me = await adminApi.me(auth.accessToken);
      setPrincipal(me);
      await loadDashboard(auth.accessToken, me);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function refreshAll() {
    if (!accessToken || !principal) return;
    setLoading(true);
    try {
      await loadDashboard(accessToken, principal);
      setBanner('Refreshed live auto-ride operations.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refresh failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateChild(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !principal) return;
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
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add child.');
    }
  }

  async function handleCreateAuto(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.createVehicle(accessToken, {
        registrationNumber: autoReg,
        capacity: Number(autoCap) || 4,
      });
      setAutoReg('');
      setShowAddAuto(false);
      setBanner('Auto registered (pending approval).');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add auto.');
    }
  }

  async function handleApproveAuto(id: string) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.approveVehicle(accessToken, id);
      setBanner('Auto approved for parent-child rides.');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve auto.');
    }
  }

  async function handleCreateRide(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.createJourney(accessToken, {
        routeId: jRouteId,
        driverId: jDriverId,
        vehicleId: jAutoId,
        serviceDate: new Date().toISOString(),
        passengerChildIds: [jChildId],
      });
      setShowCreateRide(false);
      setBanner('Auto ride planned (verified driver, approved auto, verified parent link).');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ride.');
    }
  }

  async function handlePublishRide(id: string) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.publishJourney(accessToken, id);
      setBanner('Auto ride published to assigned driver.');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish ride.');
    }
  }

  async function handleUpdateIncident(
    id: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.updateIncident(
        accessToken,
        id,
        status,
        status === 'RESOLVED' ? 'Resolved by Kid T Operations.' : undefined,
      );
      setBanner(`Alert marked ${status}.`);
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert.');
    }
  }

  async function handleSignOut() {
    if (accessToken) {
      try {
        await adminApi.logout(accessToken);
      } catch {
        // ignore
      }
    }
    setAccessToken(null);
    setPrincipal(null);
  }

  const q = searchQuery.trim().toLowerCase();
  const parents = useMemo(
    () => members.filter((m) => m.role === 'GUARDIAN'),
    [members],
  );
  const openAlerts = incidents.filter((i) => i.status !== 'RESOLVED').length;
  const activeRides = journeys.filter((j) => j.status === 'ACTIVE').length;
  const activeAutos = autos.filter((v) => v.status === 'APPROVED').length;

  const sidebarItems: Array<{ key: NavKey; label: string; icon: string }> = [
    { key: 'dashboard', label: 'Dashboard', icon: '▦' },
    { key: 'children', label: 'Children', icon: '👧' },
    { key: 'parents', label: 'Parents', icon: '👪' },
    { key: 'drivers', label: 'Auto Drivers', icon: '🪪' },
    { key: 'autos', label: 'Autos', icon: '🛺' },
    { key: 'routes', label: 'Routes', icon: '🗺' },
    { key: 'tracking', label: 'Live Tracking', icon: '📍' },
    { key: 'reports', label: 'Reports', icon: '📊' },
    { key: 'settings', label: 'Settings', icon: '⚙' },
  ];

  // --- Sign-In Screen ---
  if (!principal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F6FA] p-6">
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-[#12344D] px-6 py-6 text-white">
            <div className="flex items-center gap-3">
              <img
                src="/kid-t-logo.svg"
                alt="Kid T logo"
                className="h-10 w-10 rounded-lg"
              />
              <div>
                <h1 className="text-lg font-bold tracking-tight">Kid T Admin</h1>
                <p className="text-xs text-sky-200">
                  Parent & Auto Driver Operations Panel
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Operations Sign In
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Manage verified parents, children, and auto-rickshaw drivers.
            </p>
            {error && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSignIn} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1479B8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ChangeMe!SyntheticAdmin2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1479B8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Network Slug
                </label>
                <input
                  type="text"
                  value={organizationSlug}
                  onChange={(e) => setOrganizationSlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1479B8] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#1479B8] py-2.5 text-sm font-semibold text-white transition hover:bg-[#105F93] disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F3F6FA] text-slate-900">
      {/* Left Deep Navy-Teal Sidebar (matching admin.png) */}
      <aside className="flex w-60 shrink-0 flex-col justify-between bg-[#12344D] text-white">
        <div>
          <div className="flex items-center gap-3 px-5 py-5">
            <img
              src="/kid-t-logo.svg"
              alt="Kid T logo"
              className="h-9 w-9 rounded-lg"
            />
            <span className="text-xl font-bold tracking-tight">Kid T</span>
          </div>

          <nav className="mt-1 space-y-1 px-3">
            {sidebarItems.map((item) => {
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveNav(item.key)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    active
                      ? 'bg-[#1785C6] text-white shadow-sm'
                      : 'text-slate-200/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="text-base leading-none">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-lg bg-white/10 px-3 py-2 text-xs text-sky-100">
            {organization?.name ?? 'Kid T Auto Network'}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1785C6] text-xs font-bold">
                OA
              </div>
              <div>
                <p className="text-xs font-semibold">Ops Admin</p>
                <p className="text-[10px] text-slate-300">{principal.role}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded bg-white/10 px-2 py-1 text-[11px] hover:bg-white/20"
            >
              Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-7">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {sidebarItems.find((i) => i.key === activeNav)?.label}
            </h1>
            <p className="text-xs text-slate-500">
              Parent & Auto Driver live safety operations
            </p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search children, parents, autos..."
              className="hidden w-64 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-[#1785C6] focus:bg-white focus:outline-none md:block"
            />
            <button
              type="button"
              onClick={refreshAll}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('tracking')}
              className="relative rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs hover:bg-slate-50"
            >
              🔔
              {openAlerts > 0 && (
                <span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                  {openAlerts}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-7">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}
          {banner && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
              <span>{banner}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* 1. DASHBOARD */}
          {activeNav === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-lg">
                    👧
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {children.length}
                  </p>
                  <p className="text-xs text-slate-500">Total Children</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg">
                    🛺
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {activeAutos}
                  </p>
                  <p className="text-xs text-slate-500">Active Autos</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
                    ✅
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {activeRides}
                  </p>
                  <p className="text-xs text-slate-500">Autos On Trip</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-lg">
                    ⚠️
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {openAlerts}
                  </p>
                  <p className="text-xs text-slate-500">Open Alerts</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Auto Ride Overview
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveNav('tracking')}
                      className="text-xs font-semibold text-[#1785C6] hover:underline"
                    >
                      Open Live Tracking →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {journeys.map((j) => (
                      <div
                        key={j.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {j.route.code} · {j.route.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Auto {j.vehicle.registrationNumber} · Driver:{' '}
                            {j.driver.user.displayName} · {j.passengers.length} child
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={j.status} />
                          {j.status === 'PLANNED' && (
                            <button
                              type="button"
                              onClick={() => handlePublishRide(j.id)}
                              className="rounded-lg bg-[#1785C6] px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Publish
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="mb-4 text-sm font-bold text-slate-900">
                    Recent Activities
                  </h2>
                  <div className="space-y-3">
                    {auditEvents.slice(0, 6).map((evt) => (
                      <div key={evt.id} className="flex items-start gap-2.5 text-xs">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                        <div>
                          <p className="font-mono font-semibold text-slate-800">
                            {evt.action}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(evt.createdAt).toLocaleTimeString()} ·{' '}
                            {evt.resourceType}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. CHILDREN */}
          {activeNav === 'children' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Registered Children ({children.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddChild((v) => !v)}
                  className="rounded-lg bg-[#1785C6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#126EA5]"
                >
                  + Add Child
                </button>
              </div>

              {showAddChild && (
                <form
                  onSubmit={handleCreateChild}
                  className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4"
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
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Save Child
                  </button>
                </form>
              )}

              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-400">
                  <tr>
                    <th className="py-2.5">Code</th>
                    <th className="py-2.5">Child Name</th>
                    <th className="py-2.5">Pickup Zone</th>
                    <th className="py-2.5">Parent Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {children
                    .filter(
                      (c) =>
                        !q ||
                        c.fullName.toLowerCase().includes(q) ||
                        c.displayCode.toLowerCase().includes(q),
                    )
                    .map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 font-mono font-semibold text-slate-700">
                          {c.displayCode}
                        </td>
                        <td className="py-3 font-semibold text-slate-900">
                          {c.fullName}
                        </td>
                        <td className="py-3 text-slate-500">
                          {c.gradeOrGroup ?? '—'}
                        </td>
                        <td className="py-3">
                          <StatusBadge
                            value={
                              c.guardianLinks.length > 0 ? 'VERIFIED' : 'PENDING'
                            }
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. PARENTS */}
          {activeNav === 'parents' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">
                Registered Parents ({parents.length})
              </h2>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-400">
                  <tr>
                    <th className="py-2.5">Parent Name</th>
                    <th className="py-2.5">Role</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parents.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 font-semibold text-slate-900">
                        {p.user.displayName}
                      </td>
                      <td className="py-3 font-mono text-slate-500">PARENT</td>
                      <td className="py-3">
                        <StatusBadge value={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. AUTO DRIVERS */}
          {activeNav === 'drivers' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">
                Auto Drivers & Verification ({drivers.length})
              </h2>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-400">
                  <tr>
                    <th className="py-2.5">Driver Name</th>
                    <th className="py-2.5">License Protection</th>
                    <th className="py-2.5">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {drivers.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 font-semibold text-slate-900">
                        {d.user.displayName}
                      </td>
                      <td className="py-3 text-slate-500">
                        AES-256-GCM Encrypted
                      </td>
                      <td className="py-3">
                        <StatusBadge value={d.verificationStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. AUTOS */}
          {activeNav === 'autos' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Registered Autos ({autos.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddAuto((v) => !v)}
                  className="rounded-lg bg-[#1785C6] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  + Add Auto
                </button>
              </div>
              {showAddAuto && (
                <form
                  onSubmit={handleCreateAuto}
                  className="mb-5 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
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
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    Save Auto
                  </button>
                </form>
              )}
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-400">
                  <tr>
                    <th className="py-2.5">Auto Number</th>
                    <th className="py-2.5">Type</th>
                    <th className="py-2.5">Seats</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {autos.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 font-mono font-semibold text-slate-900">
                        {v.registrationNumber}
                      </td>
                      <td className="py-3 text-slate-600">Auto-Rickshaw</td>
                      <td className="py-3 text-slate-600">{v.capacity}</td>
                      <td className="py-3">
                        <StatusBadge value={v.status} />
                      </td>
                      <td className="py-3">
                        {v.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleApproveAuto(v.id)}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 6. ROUTES */}
          {activeNav === 'routes' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">
                Auto Pickup & Drop Routes ({routes.length})
              </h2>
              <div className="space-y-3">
                {routes.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 p-4 text-xs"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      <span className="mr-2 font-mono text-[#1785C6]">
                        {r.code}
                      </span>
                      {r.name}
                    </p>
                    <p className="mt-1.5 text-slate-500">
                      {r.stops
                        .map((s) => `${s.sequence}. ${s.name}`)
                        .join('  →  ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. LIVE TRACKING */}
          {activeNav === 'tracking' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Live Auto Ride Tracking & Dispatch
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateRide((v) => !v)}
                  className="rounded-lg bg-[#1785C6] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  + Assign Auto Ride
                </button>
              </div>

              {showCreateRide && (
                <form
                  onSubmit={handleCreateRide}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-5"
                >
                  <select
                    value={jRouteId}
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
                    value={jDriverId}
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
                    value={jAutoId}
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
                    value={jChildId}
                    onChange={(e) => setJChildId(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                  >
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Create Ride
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Active & Planned Auto Rides ({journeys.length})
                  </h3>
                  {journeys.map((j) => (
                    <div
                      key={j.id}
                      className="rounded-xl border border-slate-200 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {j.route.code}
                        </span>
                        <StatusBadge value={j.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Auto {j.vehicle.registrationNumber} ·{' '}
                        {j.driver.user.displayName}
                      </p>
                      {j.status === 'PLANNED' && (
                        <button
                          type="button"
                          onClick={() => handlePublishRide(j.id)}
                          className="mt-2 rounded bg-[#1785C6] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Publish to Driver
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Live Auto Map & Incident Escalations
                    </h3>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      ● Active-Only GPS Policy
                    </span>
                  </div>
                  <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-sky-200 bg-gradient-to-br from-sky-50 to-emerald-50 text-center">
                    <span className="text-3xl">🛺📍</span>
                    <p className="mt-2 text-sm font-semibold text-slate-800">
                      {activeRides > 0
                        ? `${activeRides} Auto Ride(s) Streaming Live GPS`
                        : 'No Active Auto Ride Streaming Right Now'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Start a ride from the Driver App (127.0.0.1:8082) to stream live location.
                    </p>
                  </div>

                  {incidents.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-xs font-bold text-slate-700">
                        Safety Alerts ({incidents.length})
                      </h4>
                      {incidents.map((inc) => (
                        <div
                          key={inc.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        >
                          <span>
                            <strong className="font-mono">{inc.category}</strong>:{' '}
                            {inc.summary}
                          </span>
                          <div className="flex items-center gap-2">
                            <StatusBadge value={inc.status} />
                            {inc.status !== 'RESOLVED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateIncident(inc.id, 'RESOLVED')
                                }
                                className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] text-white"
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
          )}

          {/* 8. REPORTS */}
          {activeNav === 'reports' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-3xl font-bold text-emerald-600">100%</p>
                <p className="mt-1 text-xs text-slate-500">
                  Verified Auto Drivers Only
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-3xl font-bold text-[#1785C6]">
                  {journeys.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">Total Auto Rides</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-3xl font-bold text-slate-900">
                  {openAlerts}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Unresolved Safety Alerts
                </p>
              </div>
            </div>
          )}

          {/* 9. SETTINGS & AUDIT */}
          {activeNav === 'settings' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-3 text-base font-bold text-slate-900">
                  Platform Settings
                </h2>
                <p className="text-xs text-slate-500">
                  Operating Model: <strong>Parents & Private Auto Drivers Only</strong>
                </p>
                <div className="mt-4 space-y-2 text-xs">
                  <a
                    href="http://127.0.0.1:8081"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50"
                  >
                    <span>Open Parent App Preview</span>
                    <span>↗</span>
                  </a>
                  <a
                    href="http://127.0.0.1:8082"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50"
                  >
                    <span>Open Auto Driver App Preview</span>
                    <span>↗</span>
                  </a>
                  <a
                    href="http://localhost:4000/api/docs"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50"
                  >
                    <span>Open API Swagger Docs</span>
                    <span>↗</span>
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-3 text-base font-bold text-slate-900">
                  Security Audit Log ({auditEvents.length})
                </h2>
                <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                  {auditEvents.map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center justify-between border-b border-slate-100 pb-2"
                    >
                      <span className="font-mono font-medium">{e.action}</span>
                      <StatusBadge value={e.outcome} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
