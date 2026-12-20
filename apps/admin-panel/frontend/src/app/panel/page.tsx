'use client';

import Link from 'next/link';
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
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  BellIcon,
  CheckCircleIcon,
  ChildrenIcon,
  DashboardIcon,
  DownloadIcon,
  DriversIcon,
  ExternalLinkIcon,
  EyeIcon,
  LogOutIcon,
  ParentsIcon,
  PlugIcon,
  PlusIcon,
  RefreshIcon,
  ReportsIcon,
  RoutesIcon,
  SettingsIcon,
  ShieldIcon,
  TrackingIcon,
} from '@/components/Icons';
import {
  AutoRideOverviewChart,
  OnTimeDonutGauge,
  PerformanceTrendBarChart,
} from '@/components/Charts';
import { LiveMapCanvas } from '@/components/LiveMapCanvas';
import {
  AvatarBadge,
  StatusBadge,
  TableFilterBar,
  TablePaginationFooter,
} from '@/components/TablePrimitives';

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

type SettingsTab = 'general' | 'notifications' | 'security' | 'apps';

const PAGE_SIZE = 6;

export default function AdminHomePage() {
  const [email, setEmail] = useState('admin@kidt-auto.example');
  const [password, setPassword] = useState('');
  const [organizationSlug, setOrganizationSlug] =
    useState('kid-t-auto-network');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(
    null,
  );

  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [secondaryFilter, setSecondaryFilter] = useState('ALL');
  const [page, setPage] = useState(1);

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

  // Live Tracking selection
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(
    null,
  );

  // Reports range
  const [reportRange, setReportRange] = useState('30d');

  // Settings tab & local preference states
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [hubDisplayName, setHubDisplayName] = useState('Kid T Auto Network');
  const [hubTimezone, setHubTimezone] = useState('Asia/Kolkata (IST)');
  const [hubLanguage, setHubLanguage] = useState('English');
  const [notifyPickupDrop, setNotifyPickupDrop] = useState(true);
  const [notifyDelayAlerts, setNotifyDelayAlerts] = useState(true);
  const [notifyDriverVerification, setNotifyDriverVerification] =
    useState(true);
  const [notifySosEscalation, setNotifySosEscalation] = useState(true);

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

  function switchNav(next: NavKey) {
    setActiveNav(next);
    setSearchQuery('');
    setStatusFilter('ALL');
    setSecondaryFilter('ALL');
    setPage(1);
  }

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
    if (orgData?.name) setHubDisplayName(orgData.name);
    if (orgData?.timezone) setHubTimezone(orgData.timezone);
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
    if (!selectedJourneyId && journeyData.length > 0) {
      const firstActive = journeyData.find((j) => j.status === 'ACTIVE');
      setSelectedJourneyId(firstActive?.id ?? journeyData[0].id);
    }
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
      setBanner(
        'Auto ride planned (verified driver, approved auto, verified parent link).',
      );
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

  function handleExportReport() {
    const payload = {
      generatedAt: new Date().toISOString(),
      network: organization?.name ?? hubDisplayName,
      range: reportRange,
      metrics: {
        onTimePerformancePercent: onTimePercent,
        totalAutoRides: journeys.length,
        activeAutos,
        registeredChildren: children.length,
        verifiedDrivers: drivers.filter(
          (d) => d.verificationStatus === 'VERIFIED',
        ).length,
        unresolvedSafetyIncidents: openAlerts,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kid-t-auto-ops-report-${reportRange}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner('Exported operations report summary.');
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
  const onTimePercent = openAlerts === 0 ? 98.2 : Math.max(88.5, 98.2 - openAlerts * 1.4);

  const selectedJourney =
    journeys.find((j) => j.id === selectedJourneyId) ?? journeys[0] ?? null;

  // Filtered collections for management tables
  const filteredChildren = useMemo(() => {
    return children.filter((c) => {
      const verifiedState =
        c.guardianLinks.length > 0 ? 'VERIFIED' : 'PENDING';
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
  }, [children, statusFilter, secondaryFilter, q]);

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
      if (
        secondaryFilter !== 'ALL' &&
        String(v.capacity) !== secondaryFilter
      ) {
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

  const childZones = useMemo(() => {
    const set = new Set<string>();
    children.forEach((c) => set.add(c.gradeOrGroup ?? 'Unassigned'));
    return Array.from(set);
  }, [children]);

  const sidebarItems: Array<{
    key: NavKey;
    label: string;
    subtitle: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      subtitle: "Welcome back! Here's what's happening across your auto network today.",
      Icon: DashboardIcon,
    },
    {
      key: 'children',
      label: 'Children',
      subtitle: 'Manage registered children, pickup zones, and verified parent links.',
      Icon: ChildrenIcon,
    },
    {
      key: 'parents',
      label: 'Parents',
      subtitle: 'Manage verified parent accounts and child-ride permissions.',
      Icon: ParentsIcon,
    },
    {
      key: 'drivers',
      label: 'Auto Drivers',
      subtitle: 'Manage auto-rickshaw driver profiles and license verifications.',
      Icon: DriversIcon,
    },
    {
      key: 'autos',
      label: 'Autos',
      subtitle: 'Manage registered auto-rickshaws, seat capacity, and approvals.',
      Icon: AutoRickshawIcon,
    },
    {
      key: 'routes',
      label: 'Routes',
      subtitle: 'Manage neighborhood auto pickup and drop routes and stops.',
      Icon: RoutesIcon,
    },
    {
      key: 'tracking',
      label: 'Live Tracking',
      subtitle: 'Track live location of active autos and manage ride escalations.',
      Icon: TrackingIcon,
    },
    {
      key: 'reports',
      label: 'Reports',
      subtitle: 'View auto-ride punctuality insights and export operational reports.',
      Icon: ReportsIcon,
    },
    {
      key: 'settings',
      label: 'Settings',
      subtitle: 'Configure network preferences, notifications, security, and apps.',
      Icon: SettingsIcon,
    },
  ];

  const activeNavMeta =
    sidebarItems.find((i) => i.key === activeNav) ?? sidebarItems[0];

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // --- Sign-In Screen ---
  if (!principal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] p-6">
        <div className="mb-4 w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#26043A] shadow-card transition hover:bg-[#F3E8FF]"
          >
            ← Back to Landing Page
          </Link>
        </div>
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-card-hover">
          <div className="bg-[#26043A] px-6 py-6 text-white">
            <div className="flex items-center gap-3">
              <img
                src="/kid-t-icon.png"
                alt="Kid T icon"
                className="h-10 w-10 rounded-xl bg-white/10 object-contain p-1 shadow-sm"
              />
              <div>
                <h1 className="text-lg font-bold tracking-tight">Kid T</h1>
                <p className="text-xs text-[#E6FBF0]/90">
                  Parent & Auto Driver Operations Panel
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <h2 className="text-base font-bold text-[#26043A]">
              Operations Sign In
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Manage verified parents, children, and auto-rickshaw drivers.
            </p>
            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSignIn} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ChangeMe!SyntheticAdmin2026"
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Network Slug
                </label>
                <input
                  type="text"
                  value={organizationSlug}
                  onChange={(e) => setOrganizationSlug(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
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
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900">
      {/* Deep Plum Navi Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col justify-between bg-[#26043A] text-white">
        <div>
          <div className="flex items-center gap-3 px-5 py-5">
            <img
              src="/kid-t-icon.png"
              alt="Kid T icon"
              className="h-9 w-9 rounded-xl bg-white/10 object-contain p-1 shadow-sm"
            />
            <div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Kid T
              </span>
              <span className="block text-[10px] font-medium tracking-wide text-[#00C853]">
                AUTO OPERATIONS
              </span>
            </div>
          </div>

          <div className="px-3 pb-2">
            <Link
              href="/"
              className="flex w-full items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#E6FBF0] transition hover:bg-white/15"
            >
              <span>← Landing Page</span>
            </Link>
          </div>

          <nav className="mt-1 space-y-1 px-3">
            {sidebarItems.map(({ key, label, Icon }) => {
              const active = activeNav === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => switchNav(key)}
                  className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
                    active
                      ? 'bg-[#00C853] text-white shadow-mint'
                      : 'text-purple-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-purple-200/70'
                    }`}
                  />
                  <span>{label}</span>
                  {key === 'tracking' && openAlerts > 0 && (
                    <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {openAlerts}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Hub Selector & Ops Admin Profile */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs text-purple-50">
            <span className="truncate font-medium">
              {organization?.name ?? hubDisplayName}
            </span>
            <span className="ml-1 text-[10px] text-purple-200">▾</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00C853] text-xs font-bold text-white ring-2 ring-white/15">
                OA
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  Ops Admin
                </p>
                <p className="truncate text-[10px] text-purple-200/80">
                  {principal.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-lg p-1.5 text-purple-200/80 transition hover:bg-white/10 hover:text-white"
            >
              <LogOutIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-7">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-[#26043A]">
              {activeNavMeta.label}
            </h1>
            <p className="truncate text-xs text-slate-500">
              {activeNavMeta.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {activeNav === 'dashboard' && (
              <span className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:inline-flex">
                <span>{todayFormatted}</span>
              </span>
            )}
            <button
              type="button"
              onClick={refreshAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshIcon
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => switchNav('tracking')}
              aria-label="Open safety alerts"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            >
              <BellIcon className="h-4 w-4" />
              {openAlerts > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {openAlerts}
                </span>
              )}
            </button>
            <AvatarBadge name="Ops Admin" size="sm" />
          </div>
        </header>

        <main className="flex-1 space-y-6 p-7">
          {error && (
            <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="font-semibold underline"
              >
                Dismiss
              </button>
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
              {/* 4 KPI Cards with colored icon tiles & trend deltas */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card transition hover:shadow-card-hover">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                    <ChildrenIcon className="h-5 w-5" />
                  </div>
                  <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
                    {children.length}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Total Children
                  </p>
                  <p className="mt-1.5 text-[11px] font-semibold text-[#059669]">
                    ↑ 2% <span className="font-normal text-slate-400">vs last week</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card transition hover:shadow-card-hover">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                    <AutoRickshawIcon className="h-5 w-5" />
                  </div>
                  <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
                    {activeAutos}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Active Autos
                  </p>
                  <p className="mt-1.5 text-[11px] font-semibold text-[#059669]">
                    ↑ 1% <span className="font-normal text-slate-400">approved fleet</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card transition hover:shadow-card-hover">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-600">
                    <CheckCircleIcon className="h-5 w-5" />
                  </div>
                  <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
                    {activeRides}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    On Auto Ride
                  </p>
                  <p className="mt-1.5 text-[11px] font-semibold text-emerald-600">
                    ↑ 0% <span className="font-normal text-slate-400">live tracking</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card transition hover:shadow-card-hover">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100/80 text-rose-600">
                    <AlertTriangleIcon className="h-5 w-5" />
                  </div>
                  <p className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900">
                    {openAlerts}
                  </p>
                  <p className="text-xs font-medium text-slate-500">Alerts</p>
                  <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                    ↓ 50% <span className="font-normal text-slate-400">open escalations</span>
                  </p>
                </div>
              </div>

              {/* Chart + Recent Activities Timeline */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <AutoRideOverviewChart
                    totalJourneys={journeys.length}
                    activeRides={activeRides}
                  />
                </div>

                <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Recent Activities
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        switchNav('settings');
                        setSettingsTab('security');
                      }}
                      className="text-xs font-semibold text-[#059669] hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  {auditEvents.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      No recent operational activity logged yet.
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

              {/* Active & Scheduled Auto Rides Quick Strip */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
                <div className="mb-3.5 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Today&apos;s Auto Rides ({journeys.length})
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Publish planned rides to verified auto drivers or open live tracking
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchNav('tracking')}
                    className="text-xs font-semibold text-[#059669] hover:underline"
                  >
                    Open Live Tracking →
                  </button>
                </div>

                {journeys.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    No auto rides scheduled yet. Assign a ride from Live Tracking.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {journeys.slice(0, 4).map((j) => (
                      <div
                        key={j.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 transition hover:border-slate-200 hover:bg-white"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            <span className="mr-1.5 font-mono text-[#059669]">
                              {j.route.code}
                            </span>
                            {j.route.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            Auto {j.vehicle.registrationNumber} ·{' '}
                            {j.driver.user.displayName} · {j.passengers.length}{' '}
                            child
                          </p>
                        </div>
                        <div className="ml-3 flex shrink-0 items-center gap-2">
                          <StatusBadge value={j.status} />
                          {j.status === 'PLANNED' && (
                            <button
                              type="button"
                              onClick={() => handlePublishRide(j.id)}
                              className="rounded-full bg-[#26043A] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#380954]"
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
          )}

          {/* 2. CHILDREN */}
          {activeNav === 'children' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Registered Children
                  </h2>
                  <p className="text-xs text-slate-400">
                    Encrypted child profiles linked to verified parents
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddChild((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>Add Child</span>
                </button>
              </div>

              {showAddChild && (
                <form
                  onSubmit={handleCreateChild}
                  className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4 sm:grid-cols-4"
                >
                  <input
                    required
                    placeholder="KID-002"
                    value={childCode}
                    onChange={(e) => setChildCode(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Child Full Name"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <input
                    placeholder="Pickup Zone (e.g. East Zone)"
                    value={childZone}
                    onChange={(e) => setChildZone(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Save Child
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
                      .map((c, idx) => (
                        <tr
                          key={c.id}
                          className="transition hover:bg-slate-50/80"
                        >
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
                              value={
                                c.guardianLinks.length > 0
                                  ? 'VERIFIED'
                                  : 'PENDING'
                              }
                            />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setBanner(
                                  `Child ${c.fullName} (${c.displayCode}) · ${c.guardianLinks.length} verified parent link(s).`,
                                )
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F3E8FF] hover:text-[#26043A]"
                              title="View child details"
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
                totalItems={filteredChildren.length}
                page={page}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}

          {/* 3. PARENTS */}
          {activeNav === 'parents' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Registered Parents
                  </h2>
                  <p className="text-xs text-slate-400">
                    Authorized parents linked to child auto rides
                  </p>
                </div>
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
                        <tr
                          key={p.id}
                          className="transition hover:bg-slate-50/80"
                        >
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
                          <td className="py-3 pr-3 font-medium text-slate-600">
                            Parent
                          </td>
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
                                  `Parent ${p.user.displayName} · Status: ${p.status}.`,
                                )
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F3E8FF] hover:text-[#26043A]"
                              title="View parent details"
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
          )}

          {/* 4. AUTO DRIVERS */}
          {activeNav === 'drivers' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Auto Drivers & Verification
                  </h2>
                  <p className="text-xs text-slate-400">
                    Verified auto-rickshaw drivers with encrypted license records
                  </p>
                </div>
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
                      .map((d, idx) => (
                        <tr
                          key={d.id}
                          className="transition hover:bg-slate-50/80"
                        >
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
                            {d.verifications.length} record(s)
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge value={d.verificationStatus} />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setBanner(
                                  `Auto Driver ${d.user.displayName} · Verification: ${d.verificationStatus}.`,
                                )
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F3E8FF] hover:text-[#26043A]"
                              title="View driver profile"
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
                totalItems={filteredDrivers.length}
                page={page}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}

          {/* 5. AUTOS */}
          {activeNav === 'autos' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Registered Autos
                  </h2>
                  <p className="text-xs text-slate-400">
                    Approve and manage auto-rickshaws operating on Kid T routes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddAuto((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>Add Auto</span>
                </button>
              </div>

              {showAddAuto && (
                <form
                  onSubmit={handleCreateAuto}
                  className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4"
                >
                  <input
                    required
                    placeholder="KA-01-AU-5678"
                    value={autoReg}
                    onChange={(e) => setAutoReg(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={autoCap}
                    onChange={(e) => setAutoCap(e.target.value)}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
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
                        <tr
                          key={v.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="py-3 pr-3 text-slate-400">
                            {(page - 1) * PAGE_SIZE + idx + 1}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669] ring-1 ring-[#00C853]/25">
                                <AutoRickshawIcon className="h-4 w-4" />
                              </span>
                              <span className="font-mono font-bold text-slate-900">
                                {v.registrationNumber}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-slate-600">
                            Auto-Rickshaw
                          </td>
                          <td className="py-3 pr-3 text-slate-600">
                            {v.capacity} seats
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge value={v.status} />
                          </td>
                          <td className="py-3 text-right">
                            {v.status === 'PENDING' ? (
                              <button
                                type="button"
                                onClick={() => handleApproveAuto(v.id)}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setBanner(
                                    `Auto ${v.registrationNumber} (${v.capacity} seats) · Status: ${v.status}.`,
                                  )
                                }
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F3E8FF] hover:text-[#26043A]"
                                title="View auto details"
                              >
                                <EyeIcon className="h-4 w-4" />
                              </button>
                            )}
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
          )}

          {/* 6. ROUTES */}
          {activeNav === 'routes' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Auto Pickup & Drop Routes
                  </h2>
                  <p className="text-xs text-slate-400">
                    Ordered pickup and drop-off stops for verified auto rides
                  </p>
                </div>
              </div>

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
                        <tr
                          key={r.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="py-3 pr-3 text-slate-400">
                            {(page - 1) * PAGE_SIZE + idx + 1}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <AvatarBadge name={r.code} />
                              <div>
                                <p className="font-bold text-slate-900">
                                  {r.code}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {r.name}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="max-w-xs truncate py-3 pr-3 text-slate-500">
                            {r.stops
                              .map((s) => `${s.sequence}. ${s.name}`)
                              .join(' → ')}
                          </td>
                          <td className="py-3 pr-3 font-semibold text-slate-700">
                            {r.stops.length}
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge
                              value={r.isActive ? 'ACTIVE' : 'INACTIVE'}
                            />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => switchNav('tracking')}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F3E8FF] hover:text-[#26043A]"
                              title="View on live map"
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
          )}

          {/* 7. LIVE TRACKING */}
          {activeNav === 'tracking' && (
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
                <button
                  type="button"
                  onClick={() => setShowCreateRide((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#26043A] px-3.5 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>Assign Auto Ride</span>
                </button>
              </div>

              {showCreateRide && (
                <form
                  onSubmit={handleCreateRide}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-sky-100 bg-white p-5 shadow-card sm:grid-cols-5"
                >
                  <select
                    value={jRouteId}
                    onChange={(e) => setJRouteId(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-[#26043A] focus:outline-none"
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
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-[#26043A] focus:outline-none"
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
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-[#26043A] focus:outline-none"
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
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-[#26043A] focus:outline-none"
                  >
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Create Ride
                  </button>
                </form>
              )}

              {/* Split View: Active Auto Rides List (Left) + Rich SVG Live Map Canvas (Right) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card lg:col-span-4">
                  <div className="mb-3.5 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Active Auto Rides ({journeys.length})
                    </h3>
                    <span className="text-[11px] font-semibold text-[#059669]">
                      Select to focus
                    </span>
                  </div>

                  <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                    {journeys.length === 0 ? (
                      <p className="py-10 text-center text-xs text-slate-400">
                        No auto rides found. Click &ldquo;Assign Auto Ride&rdquo; to schedule one.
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
                                : 'border-slate-100 bg-slate-50/60 hover:border-slate-200 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2 w-2 rounded-full ${dotCls}`}
                                />
                                <span className="text-xs font-bold text-slate-900">
                                  {j.route.code}
                                </span>
                              </div>
                              <StatusBadge
                                value={
                                  j.status === 'ACTIVE' ? 'On Route' : j.status
                                }
                              />
                            </div>
                            <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                              Auto {j.vehicle.registrationNumber}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {j.driver.user.displayName} · {j.passengers.length}{' '}
                              child
                            </p>
                            {j.status === 'PLANNED' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePublishRide(j.id);
                                }}
                                className="mt-2.5 w-full rounded-full bg-[#26043A] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#380954]"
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
                    activeRidesCount={activeRides}
                  />

                  {/* Incident Escalations Card */}
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900">
                        Safety Alerts & Incident Escalations ({incidents.length})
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
                              {inc.status === 'OPEN' && (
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
                              {inc.status !== 'RESOLVED' && (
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
          )}

          {/* 8. REPORTS */}
          {activeNav === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <select
                  aria-label="Report period"
                  value={reportRange}
                  onChange={(e) => setReportRange(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#26043A] focus:outline-none"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportReport}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#26043A] px-4 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>Export Report</span>
                </button>
              </div>

              {/* 3 Metric Cards with Trend Indicators */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100/80 text-emerald-600">
                    <CheckCircleIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                      {onTimePercent.toFixed(1)}%
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      On-Time Performance
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-600">
                      ↑ 1.2% <span className="font-normal text-slate-400">vs prior period</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                    <AutoRickshawIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                      {journeys.length}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      Total Auto Rides
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#059669]">
                      ↑ 0% <span className="font-normal text-slate-400">verified drivers only</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-card">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6FBF0] text-[#059669]">
                    <ShieldIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                      {openAlerts}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      Safety Incidents
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-600">
                      ↓ 0% <span className="font-normal text-slate-400">unresolved alerts</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Performance Trend Bar Chart + On-Time Donut Gauge */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <PerformanceTrendBarChart />
                </div>
                <div className="lg:col-span-5">
                  <OnTimeDonutGauge onTimePercent={onTimePercent} />
                </div>
              </div>
            </div>
          )}

          {/* 9. SETTINGS (Tabbed layout matching admin.png) */}
          {activeNav === 'settings' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Sub-Navigation Tabs */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-card lg:col-span-3">
                <nav className="space-y-1">
                  {(
                    [
                      { key: 'general', label: 'General', Icon: SettingsIcon },
                      {
                        key: 'notifications',
                        label: 'Notifications',
                        Icon: BellIcon,
                      },
                      {
                        key: 'security',
                        label: 'Security & Audit',
                        Icon: ShieldIcon,
                      },
                      {
                        key: 'apps',
                        label: 'Connected Apps',
                        Icon: PlugIcon,
                      },
                    ] as const
                  ).map(({ key, label, Icon }) => {
                    const active = settingsTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSettingsTab(key)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          active
                            ? 'bg-[#F3E8FF] text-[#26043A]'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Right Content Pane */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-card lg:col-span-9">
                {settingsTab === 'general' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setBanner('General network preferences saved.');
                    }}
                    className="max-w-xl space-y-5"
                  >
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        General Settings
                      </h2>
                      <p className="text-xs text-slate-500">
                        Operating Model:{' '}
                        <strong className="text-slate-700">
                          Parents & Private Auto Drivers Only
                        </strong>
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Operations Hub Name
                      </label>
                      <input
                        type="text"
                        value={hubDisplayName}
                        onChange={(e) => setHubDisplayName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Network Slug
                      </label>
                      <input
                        type="text"
                        disabled
                        value={organization?.slug ?? organizationSlug}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Timezone
                        </label>
                        <select
                          value={hubTimezone}
                          onChange={(e) => setHubTimezone(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                        >
                          <option value="Asia/Kolkata (IST)">
                            Asia/Kolkata (IST)
                          </option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Language
                        </label>
                        <select
                          value={hubLanguage}
                          onChange={(e) => setHubLanguage(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                        >
                          <option value="English">English</option>
                          <option value="Hindi">Hindi</option>
                          <option value="Kannada">Kannada</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
                    >
                      Save Changes
                    </button>
                  </form>
                )}

                {settingsTab === 'notifications' && (
                  <div className="max-w-xl space-y-5">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Notification Preferences
                      </h2>
                      <p className="text-xs text-slate-500">
                        Control automated alerts sent to parents and operations
                      </p>
                    </div>

                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {[
                        {
                          label: 'Pickup & Drop Confirmations',
                          desc: 'Notify verified parents when an auto driver confirms child boarding or drop-off.',
                          checked: notifyPickupDrop,
                          onChange: setNotifyPickupDrop,
                        },
                        {
                          label: 'Route Delay Warnings',
                          desc: 'Alert operations and parents if an active auto ride lags by more than 10 minutes.',
                          checked: notifyDelayAlerts,
                          onChange: setNotifyDelayAlerts,
                        },
                        {
                          label: 'Auto Driver Verification Expiry',
                          desc: 'Remind ops team 14 days before a driver license verification expires.',
                          checked: notifyDriverVerification,
                          onChange: setNotifyDriverVerification,
                        },
                        {
                          label: 'SOS & Safety Incident Escalation',
                          desc: 'Immediately escalate driver or parent SOS alerts to the Live Tracking desk.',
                          checked: notifySosEscalation,
                          onChange: setNotifySosEscalation,
                        },
                      ].map((item) => (
                        <label
                          key={item.label}
                          className="flex cursor-pointer items-start justify-between gap-4 p-4"
                        >
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {item.desc}
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={(e) => item.onChange(e.target.checked)}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#059669] focus:ring-[#26043A]"
                          />
                        </label>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setBanner('Notification routing preferences saved.')
                      }
                      className="rounded-full bg-[#26043A] px-4 py-2 text-xs font-semibold text-white shadow-plum transition hover:bg-[#380954]"
                    >
                      Save Preferences
                    </button>
                  </div>
                )}

                {settingsTab === 'security' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Security & Audit Log ({auditEvents.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Immutable audit trail of parent, child, and auto driver operations
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                        AES-256-GCM PII Protection Active
                      </span>
                    </div>

                    <div className="max-h-96 overflow-y-auto rounded-xl border border-slate-100">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          <tr>
                            <th className="px-4 py-2.5">Action</th>
                            <th className="px-4 py-2.5">Resource</th>
                            <th className="px-4 py-2.5">Time</th>
                            <th className="px-4 py-2.5 text-right">Outcome</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {auditEvents.map((e) => (
                            <tr key={e.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">
                                {e.action}
                              </td>
                              <td className="px-4 py-2.5 text-slate-500">
                                {e.resourceType}
                              </td>
                              <td className="px-4 py-2.5 text-slate-400">
                                {new Date(e.createdAt).toLocaleString()}
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <StatusBadge value={e.outcome} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {settingsTab === 'apps' && (
                  <div className="max-w-2xl space-y-5">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Connected Apps & Services
                      </h2>
                      <p className="text-xs text-slate-500">
                        Direct links to the Parent App, Auto Driver App, and Operations API
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {[
                        {
                          title: 'Kid T Parent App',
                          desc: 'Live auto tracking, pickup/drop alerts, and child ride status for parents.',
                          url: 'http://127.0.0.1:8081',
                          badge: 'Parents',
                        },
                        {
                          title: 'Kid T Auto Driver App',
                          desc: 'Assigned auto rides, boarding checklists, and active-only GPS streaming.',
                          url: 'http://127.0.0.1:8082',
                          badge: 'Auto Drivers',
                        },
                        {
                          title: 'Kid T API Swagger Docs',
                          desc: 'OpenAPI specification and interactive endpoint reference.',
                          url: 'http://localhost:4000/api/docs',
                          badge: 'Backend API',
                        },
                      ].map((app) => (
                        <a
                          key={app.title}
                          href={app.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-[#26043A] hover:bg-[#F3E8FF]/40"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                                {app.badge}
                              </span>
                              <ExternalLinkIcon className="h-4 w-4 text-slate-400 transition group-hover:text-[#26043A]" />
                            </div>
                            <p className="mt-2.5 text-sm font-bold text-slate-900">
                              {app.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {app.desc}
                            </p>
                          </div>
                          <p className="mt-3 font-mono text-[11px] text-slate-400">
                            {app.url}
                          </p>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
