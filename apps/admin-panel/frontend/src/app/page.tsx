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

type TabKey =
  | 'overview'
  | 'journeys'
  | 'children'
  | 'drivers'
  | 'fleet'
  | 'incidents'
  | 'audit';

function StatusPill({ value }: { value: string }) {
  const upper = value.toUpperCase();
  const styles =
    upper === 'ACTIVE' ||
    upper === 'APPROVED' ||
    upper === 'VERIFIED' ||
    upper === 'PUBLISHED' ||
    upper === 'RESOLVED' ||
    upper === 'SUCCESS'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : upper === 'PENDING' || upper === 'PLANNED' || upper === 'ACKNOWLEDGED'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-rose-50 text-rose-700 border-rose-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles}`}
    >
      {value}
    </span>
  );
}

export default function AdminHomePage() {
  const [email, setEmail] = useState('admin@demo-school-alpha.example');
  const [password, setPassword] = useState('');
  const [organizationSlug, setOrganizationSlug] = useState('demo-school-alpha');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(
    null,
  );

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [dispatchMode, setDispatchMode] = useState<'ACTIVE' | 'QUIET'>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');

  const [organization, setOrganization] = useState<OrganizationSummary | null>(
    null,
  );
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverRecord[]>([]);
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);

  // Inline CRUD form states
  const [childCode, setChildCode] = useState('');
  const [childName, setChildName] = useState('');
  const [childGrade, setChildGrade] = useState('');
  const [vehReg, setVehReg] = useState('');
  const [vehCap, setVehCap] = useState('24');
  const [jRouteId, setJRouteId] = useState('');
  const [jDriverId, setJDriverId] = useState('');
  const [jVehicleId, setJVehicleId] = useState('');
  const [jChildId, setJChildId] = useState('');

  const [loading, setLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard(token: string, me: AuthenticatedPrincipal) {
    const [
      orgData,
      memberData,
      childData,
      driverData,
      vehicleData,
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
    setVehicles(vehicleData);
    setRoutes(routeData);
    setJourneys(journeyData);
    setIncidents(incidentData);
    setAuditEvents(auditData);

    if (!jRouteId && routeData.length > 0) setJRouteId(routeData[0].id);
    if (!jDriverId && driverData.length > 0) setJDriverId(driverData[0].id);
    if (!jVehicleId && vehicleData.length > 0) setJVehicleId(vehicleData[0].id);
    if (!jChildId && childData.length > 0) setJChildId(childData[0].id);
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setBannerMsg(null);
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
    setError(null);
    try {
      await loadDashboard(accessToken, principal);
      setBannerMsg('Synced latest organization data.');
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
        gradeOrGroup: childGrade || undefined,
      });
      setChildCode('');
      setChildName('');
      setChildGrade('');
      setBannerMsg('Child created (full name encrypted at rest).');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create child.');
    }
  }

  async function handleCreateVehicle(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.createVehicle(accessToken, {
        registrationNumber: vehReg,
        capacity: Number(vehCap) || 20,
      });
      setVehReg('');
      setBannerMsg('Vehicle registered (Pending approval).');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create vehicle.');
    }
  }

  async function handleApproveVehicle(vehicleId: string) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.approveVehicle(accessToken, vehicleId);
      setBannerMsg('Vehicle approved for journeys.');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve vehicle.');
    }
  }

  async function handleCreateJourney(e: FormEvent) {
    e.preventDefault();
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.createJourney(accessToken, {
        routeId: jRouteId,
        driverId: jDriverId,
        vehicleId: jVehicleId,
        serviceDate: new Date().toISOString(),
        passengerChildIds: [jChildId],
      });
      setBannerMsg('Planned journey created (all safety gates passed).');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create journey.');
    }
  }

  async function handlePublishJourney(journeyId: string) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.publishJourney(accessToken, journeyId);
      setBannerMsg('Journey published to assigned driver.');
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish journey.');
    }
  }

  async function handleUpdateIncident(
    incidentId: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.updateIncident(
        accessToken,
        incidentId,
        status,
        status === 'RESOLVED' ? 'Reviewed and resolved via Admin Panel.' : undefined,
      );
      setBannerMsg(`Incident marked ${status}.`);
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update incident.');
    }
  }

  async function handleSignOut() {
    if (accessToken) {
      try {
        await adminApi.logout(accessToken);
      } catch {
        // ignore expired token on logout
      }
    }
    setAccessToken(null);
    setPrincipal(null);
    setOrganization(null);
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredChildren = useMemo(
    () =>
      children.filter(
        (c) =>
          !q ||
          c.displayCode.toLowerCase().includes(q) ||
          c.fullName.toLowerCase().includes(q),
      ),
    [children, q],
  );
  const filteredJourneys = useMemo(
    () =>
      journeys.filter(
        (j) =>
          !q ||
          j.route.code.toLowerCase().includes(q) ||
          j.driver.user.displayName.toLowerCase().includes(q) ||
          j.vehicle.registrationNumber.toLowerCase().includes(q),
      ),
    [journeys, q],
  );

  const openIncidentsCount = incidents.filter((i) => i.status !== 'RESOLVED').length;
  const activeJourneysCount = journeys.filter((j) => j.status === 'ACTIVE').length;
  const approvedDriversCount = drivers.filter(
    (d) => d.verificationStatus === 'APPROVED',
  ).length;
  const fleetVerifiedPct =
    vehicles.length > 0
      ? Math.round(
          (vehicles.filter((v) => v.status === 'APPROVED').length / vehicles.length) *
            100,
        )
      : 0;

  const navItems: Array<{ key: TabKey; label: string; short: string; count?: number }> = [
    { key: 'overview', label: 'Overview Cockpit', short: 'OV' },
    { key: 'journeys', label: 'Live Journeys', short: 'JR', count: journeys.length },
    { key: 'children', label: 'Children & Guardians', short: 'CH', count: children.length },
    { key: 'drivers', label: 'Drivers & Verification', short: 'DR', count: drivers.length },
    { key: 'fleet', label: 'Vehicles & Routes', short: 'FL', count: vehicles.length },
    { key: 'incidents', label: 'Incidents & Safety', short: 'IN', count: openIncidentsCount },
    { key: 'audit', label: 'Audit & Security', short: 'AU', count: auditEvents.length },
  ];

  // --- Sign-In View (Clean Enterprise Card) ---
  if (!principal) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-brand-forest px-6 py-6 text-white">
              <div className="flex items-center gap-3">
                <img
                  src="/kid-t-logo.svg"
                  alt="Kid T logo"
                  className="h-10 w-10 rounded-lg"
                />
                <div>
                  <h1 className="text-lg font-semibold tracking-tight">
                    Kid T — School Control Plane
                  </h1>
                  <p className="text-xs text-emerald-100/80">
                    Trust. Tracking. Transport.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Authorized Staff Sign In
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Role-scoped access with Argon2id authentication and full audit logging.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSignIn} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Work Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-teal focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="password"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="ChangeMe!SyntheticAdmin2026"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-teal focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="orgSlug"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Organization Slug
                  </label>
                  <input
                    id="orgSlug"
                    type="text"
                    value={organizationSlug}
                    onChange={(e) => setOrganizationSlug(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-teal focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-brand-forest py-2.5 text-sm font-medium text-white transition hover:bg-brand-green disabled:opacity-50"
                >
                  {loading ? 'Signing in...' : 'Sign in to Control Plane'}
                </button>
              </form>
            </div>
          </div>
        </div>
        <footer className="border-t border-slate-200 bg-white px-6 py-3 text-center text-xs text-slate-500">
          © 2026 Kid T — Trust. Tracking. Transport. · Child Safety & Privacy First
        </footer>
      </div>
    );
  }

  // --- Authenticated 4-Zone Enterprise Control Plane ---
  const activeNav = navItems.find((n) => n.key === activeTab) ?? navItems[0];

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Zone 1: Far-Left Deep Forest Icon Rail (56px) */}
      <aside className="flex w-14 shrink-0 flex-col items-center justify-between bg-brand-forest py-3 text-white">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/kid-t-logo.svg"
            alt="Kid T logo"
            className="h-8 w-8 rounded-md"
          />
          <div className="my-1 h-px w-7 bg-white/15" />
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                title={item.label}
                onClick={() => setActiveTab(item.key)}
                className={`relative flex h-9 w-9 items-center justify-center rounded-lg text-[11px] font-semibold transition ${
                  active
                    ? 'bg-white text-brand-forest shadow-sm'
                    : 'text-emerald-100/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.short}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          title="Toggle sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-xs text-emerald-100/70 hover:bg-white/10 hover:text-white"
        >
          {sidebarCollapsed ? '»' : '«'}
        </button>
      </aside>

      {/* Zone 2: Secondary White Context Sidebar (236px) */}
      {!sidebarCollapsed && (
        <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white">
          <div>
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-sm font-semibold text-slate-900">
                Kid T Control Plane
              </span>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-500 hover:bg-slate-50"
              >
                [
              </button>
            </div>

            <div className="p-3">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {organization?.name ?? 'Demo School Alpha'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    School Transport · Tenant Scoped
                  </p>
                </div>
                <span className="ml-2 text-xs text-slate-400" title="Tenant isolated">
                  🔒
                </span>
              </div>

              <p className="mt-5 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Transport & Safety
              </p>
              <nav className="mt-2 space-y-0.5">
                {navItems.map((item) => {
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveTab(item.key)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                        active
                          ? 'bg-emerald-50 text-brand-forest'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeof item.count === 'number' && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                            active
                              ? 'bg-brand-teal/15 text-brand-forest'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="border-t border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-teal/15 text-xs font-semibold text-brand-forest">
                  OA
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Org Admin
                  </p>
                  <p className="text-[10px] text-slate-500">{principal.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
              >
                Sign out
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main Column: Top Utility Bar + 3-Column Workspace + Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Zone 3: Top Utility Bar (56px) */}
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-5">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold text-slate-900">
              {activeNav.label}
            </h1>
            <div className="relative hidden md:block">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search journeys, children, drivers..."
                className="w-72 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-3 pr-10 text-xs text-slate-700 placeholder:text-slate-400 focus:border-brand-teal focus:bg-white focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2.5 top-1.5 rounded border border-slate-200 bg-white px-1 text-[10px] text-slate-400">
                ⌘K
              </span>
            </div>
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 sm:inline-flex">
              🛡 {principal.role}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={refreshAll}
              disabled={loading}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {loading ? 'Syncing...' : '↻ Refresh'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('incidents')}
              className="relative rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              🔔
              {openIncidentsCount > 0 && (
                <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {openIncidentsCount}
                </span>
              )}
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-teal text-xs font-semibold text-white">
              OA
            </div>
          </div>
        </header>

        {error && (
          <div className="mx-5 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        {bannerMsg && (
          <div className="mx-5 mt-3 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-emerald-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Zone 4: 3-Column Operational Cockpit */}
        <div className="grid flex-1 grid-cols-1 gap-0 lg:grid-cols-12">
          {/* Left Profile & Operations Status Rail */}
          <section className="border-r border-slate-200 bg-white p-4 lg:col-span-3">
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="h-16 bg-gradient-to-r from-brand-forest via-brand-green to-brand-teal" />
              <div className="px-4 pb-4 text-center">
                <div className="-mt-7 mx-auto flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-brand-teal text-base font-bold text-white shadow-sm">
                  OA
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Org Admin
                </p>
                <p className="text-[11px] text-slate-500">{principal.role}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {organization?.slug ?? 'demo-school-alpha'}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Dispatch Status
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  ● {dispatchMode}
                </span>
              </div>
              <div className="space-y-1.5 rounded-xl border border-slate-200 p-2">
                <button
                  type="button"
                  onClick={() => setDispatchMode('ACTIVE')}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                    dispatchMode === 'ACTIVE'
                      ? 'border border-emerald-200 bg-emerald-50/70 font-medium text-emerald-900'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p>Active Dispatch</p>
                    <p className="text-[10px] text-slate-500">
                      Monitoring active journeys
                    </p>
                  </div>
                  {dispatchMode === 'ACTIVE' && (
                    <span className="text-emerald-600">✓</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDispatchMode('QUIET')}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                    dispatchMode === 'QUIET'
                      ? 'border border-amber-200 bg-amber-50/70 font-medium text-amber-900'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p>Quiet Alerts</p>
                    <p className="text-[10px] text-slate-500">
                      Pause non-critical notices
                    </p>
                  </div>
                  {dispatchMode === 'QUIET' && (
                    <span className="text-amber-600">✓</span>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-lg font-bold tabular-nums text-slate-900">
                  {activeJourneysCount}
                </p>
                <p className="text-[11px] text-slate-500">Active Journeys</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-lg font-bold tabular-nums text-slate-900">
                  {approvedDriversCount}
                </p>
                <p className="text-[11px] text-slate-500">Verified Drivers</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-lg font-bold tabular-nums text-slate-900">
                  {children.length}
                </p>
                <p className="text-[11px] text-slate-500">Linked Children</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-lg font-bold tabular-nums text-slate-900">
                  {openIncidentsCount}
                </p>
                <p className="text-[11px] text-slate-500">Open Incidents</p>
              </div>
            </div>
          </section>

          {/* Center Operational Feed & Interactive CRUD Workspace */}
          <main className="flex flex-col bg-white lg:col-span-6">
            {/* Horizontal Underline Tab Strip */}
            <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-4 pt-3">
              {navItems.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`whitespace-nowrap border-b-2 px-3 pb-2.5 text-xs font-medium transition ${
                      active
                        ? 'border-brand-teal text-brand-forest'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 space-y-5 p-5">
              {activeTab === 'overview' && (
                <>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900">
                          Operations Quick Actions
                        </h2>
                        <p className="text-xs text-slate-500">
                          All actions enforce server-side tenant scope, verified guardians, and audit logs.
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('journeys')}
                        className="rounded-lg bg-brand-teal px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-green"
                      >
                        + Create Journey
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('children')}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        + Add Child
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('fleet')}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        + Register Vehicle
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Current Journeys ({journeys.length})
                    </h3>
                    <div className="space-y-2.5">
                      {filteredJourneys.map((j) => (
                        <div
                          key={j.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {j.route.code} · {j.route.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              Driver: {j.driver.user.displayName} · Vehicle:{' '}
                              <span className="font-mono">
                                {j.vehicle.registrationNumber}
                              </span>{' '}
                              · {j.passengers.length} passenger(s)
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusPill value={j.status} />
                            {j.status === 'PLANNED' && (
                              <button
                                type="button"
                                onClick={() => handlePublishJourney(j.id)}
                                className="rounded-md bg-brand-forest px-2.5 py-1 text-[11px] font-medium text-white hover:bg-brand-green"
                              >
                                Publish
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Organization Team ({members.length})
                    </h3>
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {members.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-medium text-slate-900">
                            {m.user.displayName}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-500">
                              {m.role}
                            </span>
                            <StatusPill value={m.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'journeys' && (
                <>
                  {hasPermission(principal.role, Permission.JOURNEY_MANAGE) && (
                    <form
                      onSubmit={handleCreateJourney}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                        Create Planned Journey
                      </h3>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <select
                          value={jRouteId}
                          onChange={(e) => setJRouteId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          required
                        >
                          {routes.map((r) => (
                            <option key={r.id} value={r.id}>
                              Route: {r.code} — {r.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={jDriverId}
                          onChange={(e) => setJDriverId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          required
                        >
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              Driver: {d.user.displayName} ({d.verificationStatus})
                            </option>
                          ))}
                        </select>
                        <select
                          value={jVehicleId}
                          onChange={(e) => setJVehicleId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          required
                        >
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              Vehicle: {v.registrationNumber} ({v.status})
                            </option>
                          ))}
                        </select>
                        <select
                          value={jChildId}
                          onChange={(e) => setJChildId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          required
                        >
                          {children.map((c) => (
                            <option key={c.id} value={c.id}>
                              Child: {c.displayCode} — {c.fullName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="mt-3 rounded-lg bg-brand-teal px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-green"
                      >
                        Create Planned Journey
                      </button>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {filteredJourneys.map((j) => (
                      <div
                        key={j.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {j.route.code} · {j.route.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {j.driver.user.displayName} · {j.vehicle.registrationNumber} ·{' '}
                            {j.passengers.length} passenger(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusPill value={j.status} />
                          {j.status === 'PLANNED' && (
                            <button
                              type="button"
                              onClick={() => handlePublishJourney(j.id)}
                              className="rounded-md bg-brand-forest px-2.5 py-1 text-[11px] font-medium text-white"
                            >
                              Publish
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {activeTab === 'children' && (
                <>
                  {hasPermission(principal.role, Permission.CHILD_MANAGE) && (
                    <form
                      onSubmit={handleCreateChild}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                        Add Child Record (AES-256-GCM Encrypted)
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          required
                          placeholder="SYN-CHILD-002"
                          value={childCode}
                          onChange={(e) => setChildCode(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Full Name"
                          value={childName}
                          onChange={(e) => setChildName(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Grade 4A"
                          value={childGrade}
                          onChange={(e) => setChildGrade(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="mt-3 rounded-lg bg-brand-teal px-3 py-1.5 text-xs font-medium text-white"
                      >
                        + Add Child
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {filteredChildren.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {c.fullName}{' '}
                            <span className="font-mono text-[11px] font-normal text-slate-400">
                              ({c.displayCode})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {c.gradeOrGroup ?? 'Unassigned grade'} ·{' '}
                            {c.guardianLinks.length > 0
                              ? `${c.guardianLinks.length} verified guardian(s)`
                              : 'No verified guardian (blocked from journeys)'}
                          </p>
                        </div>
                        <StatusPill
                          value={
                            c.guardianLinks.length > 0 ? 'VERIFIED' : 'PENDING'
                          }
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}

              {activeTab === 'drivers' && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {drivers.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {d.user.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          License encrypted at rest · Active: {d.isActive ? 'Yes' : 'No'}
                        </p>
                      </div>
                      <StatusPill value={d.verificationStatus} />
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'fleet' && (
                <div className="space-y-4">
                  {hasPermission(principal.role, Permission.VEHICLE_MANAGE) && (
                    <form
                      onSubmit={handleCreateVehicle}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <input
                        type="text"
                        required
                        placeholder="SYN-BUS-102"
                        value={vehReg}
                        onChange={(e) => setVehReg(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={vehCap}
                        onChange={(e) => setVehCap(e.target.value)}
                        className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-brand-teal px-3 py-1.5 text-xs font-medium text-white"
                      >
                        + Register Vehicle
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {vehicles.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-900">
                            {v.registrationNumber}
                          </span>
                          <span className="ml-2 text-slate-500">
                            Capacity: {v.capacity}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusPill value={v.status} />
                          {v.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleApproveVehicle(v.id)}
                              className="rounded bg-brand-forest px-2 py-1 text-[11px] text-white"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {routes.map((r) => (
                      <div key={r.id} className="px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-900">
                          <span className="mr-2 font-mono text-brand-teal">
                            {r.code}
                          </span>
                          {r.name}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {r.stops
                            .map((s) => `${s.sequence}. ${s.name}`)
                            .join(' → ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'incidents' && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {incidents.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">
                      No operational incidents reported.
                    </p>
                  ) : (
                    incidents.map((inc) => (
                      <div
                        key={inc.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-mono text-[11px] font-semibold text-slate-700">
                            {inc.category}
                          </p>
                          <p className="mt-0.5 text-slate-900">{inc.summary}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusPill value={inc.status} />
                          {inc.status === 'OPEN' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateIncident(inc.id, 'ACKNOWLEDGED')
                              }
                              className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50"
                            >
                              Acknowledge
                            </button>
                          )}
                          {inc.status !== 'RESOLVED' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateIncident(inc.id, 'RESOLVED')
                              }
                              className="rounded bg-brand-forest px-2 py-1 text-[11px] text-white"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'audit' && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {auditEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-medium text-slate-900">
                          {evt.action}
                        </span>
                        <span className="ml-2 text-slate-500">
                          ({evt.resourceType})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusPill value={evt.outcome} />
                        <span className="text-[10px] text-slate-400">
                          {new Date(evt.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>

          {/* Right Insights & Live Safety Telemetry Rail */}
          <aside className="border-l border-slate-200 bg-white p-4 lg:col-span-3">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-3xl font-bold tabular-nums text-slate-900">
                  {journeys.length}
                </p>
                <p className="text-xs text-slate-500">Total Journeys</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {fleetVerifiedPct}% fleet approved
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-base font-bold tabular-nums">
                  {vehicles.length}
                </p>
                <p className="text-[11px] text-slate-500">Vehicles</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-base font-bold tabular-nums">
                  {routes.length}
                </p>
                <p className="text-[11px] text-slate-500">Routes</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-base font-bold tabular-nums">
                  {auditEvents.length}
                </p>
                <p className="text-[11px] text-slate-500">Audit Events</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="text-base font-bold tabular-nums">
                  {members.length}
                </p>
                <p className="text-[11px] text-slate-500">Staff & Users</p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Safety & Privacy Gates
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                <li className="flex items-center justify-between">
                  <span>Argon2id + Rotating JWT</span>
                  <span className="text-emerald-600">● Active</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>AES-256-GCM PII Encryption</span>
                  <span className="text-emerald-600">● Active</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Active-Journey GPS Only</span>
                  <span className="text-emerald-600">● Active</span>
                </li>
              </ul>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Connected Surfaces
              </p>
              <div className="mt-2 space-y-1.5 text-xs">
                <a
                  href="http://localhost:4000/api/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <span>API OpenAPI / Swagger</span>
                  <span>↗</span>
                </a>
                <a
                  href="http://127.0.0.1:8081"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <span>Parent App Preview</span>
                  <span>↗</span>
                </a>
                <a
                  href="http://127.0.0.1:8082"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <span>Driver App Preview</span>
                  <span>↗</span>
                </a>
              </div>
            </div>
          </aside>
        </div>

        {/* Footer Bar */}
        <footer className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-2.5 text-[11px] text-slate-400">
          <span>© 2026 Kid T — Trust. Tracking. Transport.</span>
          <span>Tenant-Scoped · Child Safety & Privacy First</span>
        </footer>
      </div>
    </div>
  );
}
