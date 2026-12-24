'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  canAccessPanel,
  getDefaultPanelForRole,
  hasPermission,
  Permission,
  type AuthenticatedPrincipal,
  type PanelKind,
} from '@kid-t/shared';
import {
  adminApi,
  commandCenterApi,
  developerApi,
  supportApi,
  type AdminAnalyticsResponse,
  type AuditEventRecord,
  type ChildRecord,
  type ClientMapConfig,
  type CommandCenterResponse,
  type DeveloperIntegrationRecord,
  type DeveloperOverviewResponse,
  type DriverRecord,
  type IncidentRecord,
  type JourneyRecord,
  type OrganizationMember,
  type OrganizationSummary,
  type ReferralRecord,
  type RouteRecord,
  type StaffAuthResult,
  type SupportLiveRidesResponse,
  type SupportOverviewResponse,
  type SupportTicketDetail,
  type SupportTicketSummary,
  type UserProfileRecord,
  type VehicleRecord,
} from '@/lib/api-client';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  BellIcon,
  BotIcon,
  ChildrenIcon,
  CodeIcon,
  DashboardIcon,
  DriversIcon,
  GiftIcon,
  LogOutIcon,
  ParentsIcon,
  RefreshIcon,
  ReportsIcon,
  RoutesIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  SupportIcon,
  TicketIcon,
  TrackingIcon,
  UserIcon,
  UsersIcon,
} from '@/components/Icons';
import { AvatarBadge } from '@/components/TablePrimitives';
import { AdminViews, type AdminNavKey } from './AdminViews';
import { SupportViews, type SupportNavKey } from './SupportViews';
import { PanelSettingsView } from './PanelSettingsView';
import { DeveloperView } from './DeveloperView';
import { ProfileView } from './ProfileView';
import { CommandCenterView } from './CommandCenterView';

type UnifiedNavKey =
  | 'command-center'
  | AdminNavKey
  | SupportNavKey
  | 'developer'
  | 'profile'
  | 'settings';

interface NavModuleItem {
  key: UnifiedNavKey;
  label: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const SESSION_STORAGE_KEY = 'kidt_panel_session_v1';

function getRoleModules(
  panel: PanelKind,
  principal: AuthenticatedPrincipal,
  counts: {
    openAlerts: number;
    openTickets: number;
    actionRequired: number;
  },
): NavModuleItem[] {
  const r = principal.role;
  const items: NavModuleItem[] = [];

  // Pre-dashboard Action Center & Personal Assistant page (first module)
  if (hasPermission(r, Permission.ORG_READ) || hasPermission(r, Permission.SUPPORT_READ)) {
    items.push({
      key: 'command-center',
      label: 'Action Center & Bot',
      subtitle:
        'Pre-dashboard flow diagnostics, admin actions required, and your personal ops assistant.',
      Icon: BotIcon,
      badge: counts.actionRequired,
    });
  }

  if (panel === 'support') {
    if (hasPermission(r, Permission.SUPPORT_READ)) {
      items.push({
        key: 'support-overview',
        label: 'Support Overview',
        subtitle: 'Live ticket queue, safety escalations, and active auto ride health.',
        Icon: SupportIcon,
      });
      items.push({
        key: 'support-tickets',
        label: 'Support Tickets',
        subtitle: 'Respond to parent and auto driver tickets with encrypted threads.',
        Icon: TicketIcon,
        badge: counts.openTickets,
      });
    }
    if (hasPermission(r, Permission.ORG_READ)) {
      items.push({
        key: 'support-incidents',
        label: 'Incidents & SOS',
        subtitle: 'Triage breakdown, missed pickup, GPS outage, and safety alerts.',
        Icon: AlertTriangleIcon,
        badge: counts.openAlerts,
      });
    }
    if (hasPermission(r, Permission.SUPPORT_READ)) {
      items.push({
        key: 'support-lookup',
        label: 'Parent & Ride Lookup',
        subtitle: 'Audited data-minimized lookup across parents, children, drivers, and rides.',
        Icon: SearchIcon,
      });
      items.push({
        key: 'support-live-monitor',
        label: 'Live Ride Monitor',
        subtitle: 'Track active rides and GPS freshness for real-time support calls.',
        Icon: TrackingIcon,
      });
      items.push({
        key: 'support-trips',
        label: 'Driver Trip History',
        subtitle:
          'Filter driver trips by calendar date, inspect 3-column pick-up & drop tables, and verify actual record-created GPS locations.',
        Icon: AutoRickshawIcon,
      });
    }
    if (hasPermission(r, Permission.DRIVER_VERIFY)) {
      items.push({
        key: 'drivers',
        label: 'Driver Verification',
        subtitle: 'Review pending auto driver license and safety verification checks.',
        Icon: DriversIcon,
      });
    }
    items.push({
      key: 'profile',
      label: 'Profile & 2FA',
      subtitle: 'Personal profile settings, Two-Factor Authentication, and active sessions.',
      Icon: UserIcon,
    });
    items.push({
      key: 'settings',
      label: 'Settings',
      subtitle: 'Active device sessions, role permissions, and connected apps.',
      Icon: SettingsIcon,
    });
    return items;
  }

  // Admin panel modules dynamically filtered by role permissions
  if (hasPermission(r, Permission.ORG_READ)) {
    items.push({
      key: 'dashboard',
      label: 'Dashboard',
      subtitle: 'Real-time overview of children, verified auto drivers, rides, and alerts.',
      Icon: DashboardIcon,
    });
  }
  if (hasPermission(r, Permission.CHILD_READ)) {
    items.push({
      key: 'children',
      label: 'Children',
      subtitle: 'Manage encrypted child profiles and verified parent authorizations.',
      Icon: ChildrenIcon,
    });
  }
  if (hasPermission(r, Permission.USER_READ)) {
    items.push({
      key: 'parents',
      label: 'Parents',
      subtitle: 'View verified parent accounts in your organization.',
      Icon: ParentsIcon,
    });
  }
  if (hasPermission(r, Permission.ORG_READ)) {
    items.push({
      key: 'drivers',
      label: 'Auto Drivers',
      subtitle: 'Manage auto driver profiles and review verification submissions.',
      Icon: DriversIcon,
    });
    items.push({
      key: 'autos',
      label: 'Autos',
      subtitle: 'Manage registered auto-rickshaws, seat capacities, and approvals.',
      Icon: AutoRickshawIcon,
    });
    items.push({
      key: 'routes',
      label: 'Routes',
      subtitle: 'Manage neighborhood auto pickup and drop routes and ordered stops.',
      Icon: RoutesIcon,
    });
    items.push({
      key: 'tracking',
      label: 'Live Tracking',
      subtitle: 'Assign rides, monitor live GPS telemetry, and resolve safety incidents.',
      Icon: TrackingIcon,
      badge: counts.openAlerts,
    });
    items.push({
      key: 'referrals',
      label: 'Referrals & Rewards',
      subtitle: 'Monitor parent referral invitations and subscription rewards.',
      Icon: GiftIcon,
    });
    items.push({
      key: 'reports',
      label: 'Reports & Analytics',
      subtitle: 'Database-backed ride completion, incident trends, and exports.',
      Icon: ReportsIcon,
    });
  }
  if (hasPermission(r, Permission.USER_MANAGE)) {
    items.push({
      key: 'staff',
      label: 'Staff & Roles',
      subtitle: 'Manage Admin, Support Agent, Safety Reviewer, and Coordinator access.',
      Icon: UsersIcon,
    });
  }
  if (hasPermission(r, Permission.DEVELOPER_READ)) {
    items.push({
      key: 'developer',
      label: 'Developer',
      subtitle:
        'Control Payment, SMS/OTP, Mail, Firebase, Maps, Templates, and Platform flags.',
      Icon: CodeIcon,
    });
  }
  items.push({
    key: 'profile',
    label: 'Profile & 2FA',
    subtitle: 'Personal profile settings, Two-Factor Authentication, and active sessions.',
    Icon: UserIcon,
  });
  items.push({
    key: 'settings',
    label: 'Settings',
    subtitle: 'Organization configuration, device sessions, security audit log, and apps.',
    Icon: SettingsIcon,
  });
  return items;
}

export function OperationsPanelWorkspace({
  initialPanel,
}: {
  initialPanel?: PanelKind;
}) {
  const [loginPanelChoice, setLoginPanelChoice] = useState<PanelKind>(
    initialPanel ?? 'admin',
  );
  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isNewStaffUser, setIsNewStaffUser] = useState(false);

  // 2FA login challenge state
  const [twoFactorChallengeToken, setTwoFactorChallengeToken] = useState<string | null>(
    null,
  );
  const [twoFactorCode, setTwoFactorCode] = useState('');

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>('');
  const [activePanel, setActivePanel] = useState<PanelKind>(
    initialPanel ?? 'admin',
  );
  const [activeNav, setActiveNav] = useState<UnifiedNavKey>('command-center');
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  // Live data states
  const [organization, setOrganization] = useState<OrganizationSummary | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [reportRange, setReportRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [childrenList, setChildrenList] = useState<ChildRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverRecord[]>([]);
  const [autos, setAutos] = useState<VehicleRecord[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);
  const [activeSessions, setActiveSessions] = useState<
    Array<{
      id: string;
      deviceLabel: string;
      userAgent: string | null;
      ipAddress: string | null;
      createdAt: string;
      expiresAt: string;
      isCurrent: boolean;
    }>
  >([]);

  // Support data states
  const [supportOverview, setSupportOverview] = useState<SupportOverviewResponse | null>(
    null,
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicketSummary[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketDetail | null>(null);
  const [supportLiveRides, setSupportLiveRides] =
    useState<SupportLiveRidesResponse | null>(null);

  // Developer & Command Center states
  const [devOverview, setDevOverview] = useState<DeveloperOverviewResponse | null>(null);
  const [devIntegrations, setDevIntegrations] = useState<DeveloperIntegrationRecord[]>([]);
  const [mapConfig, setMapConfig] = useState<ClientMapConfig | null>(null);
  const [commandCenter, setCommandCenter] = useState<CommandCenterResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAllData = useCallback(
    async (
      token: string,
      me: AuthenticatedPrincipal,
      rangeOverride: '7d' | '30d' | '90d' = reportRange,
      panelOverride: PanelKind = activePanel,
    ) => {
      const canOrgRead = hasPermission(me.role, Permission.ORG_READ);
      const canUserRead = hasPermission(me.role, Permission.USER_READ);
      const canChildRead = hasPermission(me.role, Permission.CHILD_READ);
      const canAuditRead = hasPermission(me.role, Permission.AUDIT_READ);
      const canSupportRead = hasPermission(me.role, Permission.SUPPORT_READ);
      const canDeveloperRead = hasPermission(me.role, Permission.DEVELOPER_READ);
      const canDriverOps =
        hasPermission(me.role, Permission.DRIVER_MANAGE) ||
        hasPermission(me.role, Permission.DRIVER_VERIFY) ||
        hasPermission(me.role, Permission.JOURNEY_MANAGE);

      const [
        profileData,
        orgData,
        analyticsData,
        memberData,
        childData,
        driverData,
        autoData,
        routeData,
        journeyData,
        incidentData,
        referralData,
        auditData,
        sessionData,
        supOverview,
        supTickets,
        supLive,
        devOvData,
        devIntData,
        mapCfgData,
        cmdCenterData,
      ] = await Promise.all([
        adminApi.getProfile(token).catch(() => null),
        canOrgRead ? adminApi.getOrganization(token).catch(() => null) : Promise.resolve(null),
        canOrgRead ? adminApi.getAnalytics(token, rangeOverride).catch(() => null) : Promise.resolve(null),
        canUserRead ? adminApi.listMembers(token).catch(() => []) : Promise.resolve([]),
        canChildRead ? adminApi.listChildren(token).catch(() => []) : Promise.resolve([]),
        canDriverOps || canOrgRead ? adminApi.listDrivers(token).catch(() => []) : Promise.resolve([]),
        canOrgRead ? adminApi.listVehicles(token).catch(() => []) : Promise.resolve([]),
        canOrgRead ? adminApi.listRoutes(token).catch(() => []) : Promise.resolve([]),
        canOrgRead ? adminApi.listJourneys(token).catch(() => []) : Promise.resolve([]),
        canOrgRead ? adminApi.listIncidents(token).catch(() => []) : Promise.resolve([]),
        canOrgRead ? adminApi.listReferrals(token).catch(() => []) : Promise.resolve([]),
        canAuditRead ? adminApi.listAuditEvents(token, 40).catch(() => []) : Promise.resolve([]),
        adminApi.listSessions(token).catch(() => []),
        canSupportRead ? supportApi.getOverview(token).catch(() => null) : Promise.resolve(null),
        supportApi.listTickets(token).catch(() => []),
        canSupportRead ? supportApi.listLiveRides(token).catch(() => null) : Promise.resolve(null),
        canDeveloperRead ? developerApi.getOverview(token).catch(() => null) : Promise.resolve(null),
        canDeveloperRead ? developerApi.listIntegrations(token).catch(() => []) : Promise.resolve([]),
        canOrgRead ? developerApi.getMapConfig(token).catch(() => null) : Promise.resolve(null),
        canOrgRead
          ? commandCenterApi.getAdminCommandCenter(token, panelOverride).catch(() => null)
          : canSupportRead
            ? commandCenterApi.getSupportCommandCenter(token).catch(() => null)
            : Promise.resolve(null),
      ]);

      setUserProfile(profileData);
      if (profileData?.displayName) {
        setUserDisplayName(profileData.displayName);
      }
      setOrganization(orgData);
      setAnalytics(analyticsData);
      setMembers(memberData);
      setChildrenList(childData);
      setDrivers(driverData);
      setAutos(autoData);
      setRoutes(routeData);
      setJourneys(journeyData);
      setIncidents(incidentData);
      setReferrals(referralData);
      setAuditEvents(auditData);
      setActiveSessions(sessionData);
      setSupportOverview(supOverview);
      setSupportTickets(supTickets);
      setSupportLiveRides(supLive);
      setDevOverview(devOvData);
      setDevIntegrations(devIntData);
      setMapConfig(mapCfgData);
      setCommandCenter(cmdCenterData);
    },
    [reportRange, activePanel],
  );

  const applyAuthenticatedSession = useCallback(
    async (token: string, displayName: string) => {
      const me = await adminApi.me(token);
      if (
        !canAccessPanel(me.role, 'admin') &&
        !canAccessPanel(me.role, 'support')
      ) {
        throw new Error(
          `Role ${me.role} is not authorized for Kid T Admin or Support panels.`,
        );
      }

      const targetPanel: PanelKind =
        initialPanel && canAccessPanel(me.role, initialPanel)
          ? initialPanel
          : getDefaultPanelForRole(me.role);

      if (initialPanel && !canAccessPanel(me.role, initialPanel)) {
        setBanner(
          `Your role (${me.role}) is scoped to the ${targetPanel === 'support' ? 'Support Panel' : 'Admin Panel'}. Modules updated automatically.`,
        );
      }

      setTwoFactorChallengeToken(null);
      setTwoFactorCode('');
      setAccessToken(token);
      setPrincipal(me);
      setUserDisplayName(displayName);
      setActivePanel(targetPanel);
      setActiveNav('command-center');

      try {
        window.sessionStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ token, displayName }),
        );
      } catch {
        // ignore storage restrictions
      }

      await loadAllData(token, me, reportRange, targetPanel);
    },
    [initialPanel, loadAllData, reportRange],
  );

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      raw = null;
    }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { token?: string; displayName?: string };
      if (parsed.token) {
        setLoading(true);
        applyAuthenticatedSession(parsed.token, parsed.displayName ?? '')
          .catch(() => {
            try {
              window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
            } catch {
              // ignore
            }
          })
          .finally(() => setLoading(false));
      }
    } catch {
      // ignore
    }
  }, [applyAuthenticatedSession]);

  const requestedAuthRole =
    loginPanelChoice === 'support' ? 'SUPPORT_AGENT' : 'ORG_ADMIN';

  async function processAuthResult(res: StaffAuthResult) {
    if ('requiresTwoFactor' in res && res.requiresTwoFactor) {
      setTwoFactorChallengeToken(res.challengeToken);
      setTwoFactorCode('');
      return;
    }
    if ('accessToken' in res && res.accessToken) {
      await applyAuthenticatedSession(res.accessToken, res.user.displayName);
    }
  }

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const normalized = phone.replace(/\D/g, '').slice(-10);
      if (normalized.length < 10) {
        throw new Error('Enter a valid 10-digit mobile number.');
      }
      const res = await adminApi.sendOtp(`+91${normalized}`, requestedAuthRole);
      setIsNewStaffUser(res.isNewUser);
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const normalized = phone.replace(/\D/g, '').slice(-10);
      const auth = await adminApi.verifyOtp(
        `+91${normalized}`,
        otp.trim(),
        requestedAuthRole,
      );
      await processAuthResult(auth);
      setOtp('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.login(email.trim(), password);
      await processAuthResult(auth);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid Google email address.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.loginWithGoogle(trimmed, requestedAuthRole);
      await processAuthResult(auth);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTwoFactorLogin(e: FormEvent) {
    e.preventDefault();
    if (!twoFactorChallengeToken) return;
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.completeTwoFactorChallenge(
        twoFactorChallengeToken,
        twoFactorCode.trim(),
      );
      await applyAuthenticatedSession(auth.accessToken, auth.user.displayName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid 2FA code.');
    } finally {
      setLoading(false);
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
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHeaderMenuOpen(false);
    setAccessToken(null);
    setPrincipal(null);
    setUserProfile(null);
    setUserDisplayName('');
    setSelectedTicket(null);
  }

  const openAlerts = incidents.filter((i) => i.status !== 'RESOLVED').length;
  const openTickets = supportTickets.filter(
    (t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS',
  ).length;
  const actionRequired = commandCenter?.actionRequiredCount ?? 0;

  const sidebarItems = useMemo(() => {
    if (!principal) return [];
    return getRoleModules(activePanel, principal, {
      openAlerts,
      openTickets,
      actionRequired,
    });
  }, [activePanel, principal, openAlerts, openTickets, actionRequired]);

  const activeNavMeta =
    sidebarItems.find((i) => i.key === activeNav) ?? sidebarItems[0];

  function handleSwitchPanel(nextPanel: PanelKind, targetNav?: UnifiedNavKey) {
    if (!principal || !accessToken) return;
    if (!canAccessPanel(principal.role, nextPanel)) {
      setError(
        `Role ${principal.role} is not authorized to open the ${nextPanel === 'admin' ? 'Admin' : 'Support'} Panel.`,
      );
      return;
    }
    setHeaderMenuOpen(false);
    setActivePanel(nextPanel);
    if (targetNav) {
      setActiveNav(targetNav);
    } else {
      setActiveNav('command-center');
    }
    void loadAllData(accessToken, principal, reportRange, nextPanel);
  }

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // --- Sign-In Screen (No landing page redirection) ---
  if (!principal || !accessToken) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] p-6">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-card-hover">
          <div
            className={`px-6 py-6 text-white ${
              loginPanelChoice === 'support' ? 'bg-[#064E3B]' : 'bg-[#26043A]'
            }`}
          >
            <div className="flex items-center gap-3">
              <img
                src="/kid-t-icon.png"
                alt="Kid T icon"
                className="h-10 w-10 rounded-xl bg-white/10 object-contain p-1 shadow-sm"
              />
              <div>
                <h1 className="text-lg font-bold tracking-tight">Kid T</h1>
                <p className="text-xs text-[#E6FBF0]/90">
                  {loginPanelChoice === 'support'
                    ? 'Support & Safety Triage Panel'
                    : 'Admin & Operations Panel'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {twoFactorChallengeToken ? (
              <form onSubmit={handleVerifyTwoFactorLogin} className="space-y-4">
                <div className="flex items-center gap-2 text-[#26043A]">
                  <ShieldIcon className="h-5 w-5 text-[#059669]" />
                  <h2 className="text-base font-bold">
                    Two-Factor Authentication
                  </h2>
                </div>
                <p className="text-xs text-slate-500">
                  Enter the 6-digit code from your authenticator app or a single-use backup recovery code.
                </p>
                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                    {error}
                  </div>
                )}
                <input
                  type="text"
                  required
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="6-digit TOTP or XXXX-XXXX"
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 font-mono text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum hover:bg-[#380954] disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTwoFactorChallengeToken(null);
                    setTwoFactorCode('');
                    setError(null);
                  }}
                  className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#26043A]"
                >
                  Cancel &amp; return to sign in
                </button>
              </form>
            ) : (
              <>
                <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginPanelChoice('admin');
                      setError(null);
                    }}
                    className={`rounded-lg py-2 transition ${
                      loginPanelChoice === 'admin'
                        ? 'bg-white text-[#26043A] shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Admin Panel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginPanelChoice('support');
                      setError(null);
                    }}
                    className={`rounded-lg py-2 transition ${
                      loginPanelChoice === 'support'
                        ? 'bg-white text-[#059669] shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Support Panel
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#26043A]">
                    {loginPanelChoice === 'support'
                      ? 'Support Desk Sign In'
                      : 'Admin Operations Sign In'}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setAuthMode((m) => (m === 'otp' ? 'password' : 'otp'))
                    }
                    className="text-[11px] font-semibold text-[#059669] hover:underline"
                  >
                    {authMode === 'otp' ? 'Use Email & Password' : 'Use Mobile OTP'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Modules and permissions adapt automatically to your authenticated role.
                </p>

                {error && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                {authMode === 'otp' ? (
                  <form
                    onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
                    className="mt-5 space-y-4"
                  >
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Mobile Number
                      </label>
                      <div className="flex items-center rounded-xl border border-[#E5E7EB] px-3 py-2 focus-within:border-[#26043A]">
                        <span className="mr-2 text-sm font-semibold text-slate-500">
                          +91
                        </span>
                        <input
                          type="tel"
                          required
                          disabled={otpSent}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Enter 10-digit mobile number"
                          className="w-full text-sm text-slate-800 focus:outline-none disabled:opacity-60"
                        />
                      </div>
                    </div>
                    {otpSent && (
                      <div>
                        <div className="mb-2 rounded-lg bg-[#F5EFFB] px-3 py-1.5 text-[11px] font-semibold text-[#26043A]">
                          {isNewStaffUser
                            ? `New number — account will be created as ${requestedAuthRole}.`
                            : 'Enter the 6-digit OTP sent to your mobile.'}
                        </div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          6-digit OTP
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          placeholder="Enter OTP"
                          className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
                        />
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
                    >
                      {loading
                        ? 'Please wait...'
                        : otpSent
                          ? 'Verify OTP & Continue'
                          : 'Send OTP'}
                    </button>
                    {otpSent && (
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtp('');
                        }}
                        className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#26043A]"
                      >
                        Change mobile number
                      </button>
                    )}
                  </form>
                ) : (
                  <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-3.5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Staff Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="staff@kidt-auto.example"
                        className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
                    >
                      {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                  </form>
                )}

                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-bold text-slate-400">OR</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <div className="space-y-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your Google email"
                    className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs text-slate-700 focus:border-[#26043A] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <span className="font-black text-[#EA4335]">G</span>
                    Continue with Google
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const canSwitchToAdmin = canAccessPanel(principal.role, 'admin');
  const canSwitchToSupport = canAccessPanel(principal.role, 'support');
  const displayStaffName =
    userProfile?.displayName ||
    userDisplayName ||
    members.find((m) => m.user.id === principal.userId)?.user.displayName ||
    principal.role;

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900">
      {/* Role-Themed Sidebar (No landing link, no role toggle) */}
      <aside
        className={`flex w-64 shrink-0 flex-col justify-between text-white ${
          activePanel === 'support' ? 'bg-[#0B3B2E]' : 'bg-[#26043A]'
        }`}
      >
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
                {activePanel === 'support' ? 'SUPPORT DESK' : 'ADMIN PANEL'}
              </span>
            </div>
          </div>

          <nav className="mt-1 space-y-1 px-3">
            {sidebarItems.map(({ key, label, Icon, badge }) => {
              const active = activeNav === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveNav(key)}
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
                  <span className="truncate">{label}</span>
                  {badge !== undefined && badge > 0 && (
                    <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/10 px-3 py-2 text-xs text-purple-50">
            <p className="truncate font-semibold">
              {organization?.name ?? userProfile?.organization?.name ?? 'Kid T Auto Network'}
            </p>
            <p className="text-[10px] text-purple-200/80">
              {activePanel === 'support' ? 'Support Desk Mode' : 'Admin Operations Mode'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveNav('profile')}
              className="flex min-w-0 items-center gap-2.5 text-left hover:opacity-90"
            >
              <AvatarBadge name={displayStaffName} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {displayStaffName}
                </p>
                <p className="truncate text-[10px] text-purple-200/80">
                  {principal.role}
                </p>
              </div>
            </button>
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

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header with Role/Panel Switcher Dropdown & Profile Menu */}
        <header className="relative z-20 flex h-16 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-7">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-bold tracking-tight text-[#26043A]">
                {activeNavMeta?.label ?? 'Panel'}
              </h1>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  activePanel === 'support'
                    ? 'bg-[#E6FBF0] text-[#059669]'
                    : 'bg-[#F3E8FF] text-[#26043A]'
                }`}
              >
                {principal.role}
              </span>
            </div>
            <p className="truncate text-xs text-slate-500">
              {activeNavMeta?.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 lg:inline-flex">
              {todayFormatted}
            </span>

            {/* Header Role / Panel Switch Dropdown */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="header-panel-switch" className="sr-only">
                Switch panel mode
              </label>
              <select
                id="header-panel-switch"
                aria-label="Switch panel mode"
                value={activePanel}
                onChange={(e) => handleSwitchPanel(e.target.value as PanelKind)}
                className="h-8 rounded-full border border-[#E5E7EB] bg-[#FAF7FD] px-3 text-xs font-bold text-[#26043A] focus:border-[#26043A] focus:outline-none"
              >
                {canSwitchToAdmin && (
                  <option value="admin">Admin Panel ({principal.role})</option>
                )}
                {canSwitchToSupport && (
                  <option value="support">Support Panel ({principal.role})</option>
                )}
              </select>
            </div>

            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await loadAllData(accessToken, principal);
                  setBanner('Refreshed live panel data.');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshIcon className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveNav(
                  activePanel === 'support' ? 'support-incidents' : 'tracking',
                )
              }
              aria-label="Open safety alerts"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <BellIcon className="h-4 w-4" />
              {openAlerts > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {openAlerts}
                </span>
              )}
            </button>

            {/* Profile Dropdown Menu in Header */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setHeaderMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1 pl-1 pr-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <AvatarBadge name={displayStaffName} size="xs" />
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {displayStaffName}
                </span>
                <span className="text-[10px] text-slate-400">▾</span>
              </button>

              {headerMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E5E7EB] bg-white p-2 shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {displayStaffName}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {userProfile?.email ?? principal.role}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-[#059669]">
                      2FA: {userProfile?.twoFactorEnabled ? 'Enabled' : 'Not enabled'}
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        setActiveNav('profile');
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                    >
                      <UserIcon className="h-3.5 w-3.5" />
                      <span>Profile &amp; 2FA Settings</span>
                    </button>

                    {canSwitchToAdmin && (
                      <button
                        type="button"
                        onClick={() => handleSwitchPanel('admin')}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F3E8FF] hover:text-[#26043A]"
                      >
                        <span>Switch to Admin Panel</span>
                        {activePanel === 'admin' && (
                          <span className="text-[10px] font-bold text-[#059669]">
                            Active
                          </span>
                        )}
                      </button>
                    )}

                    {canSwitchToSupport && (
                      <button
                        type="button"
                        onClick={() => handleSwitchPanel('support')}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#E6FBF0] hover:text-[#059669]"
                      >
                        <span>Switch to Support Panel</span>
                        {activePanel === 'support' && (
                          <span className="text-[10px] font-bold text-[#059669]">
                            Active
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOutIcon className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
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

          {activeNav === 'command-center' ? (
            <CommandCenterView
              accessToken={accessToken}
              activePanel={activePanel}
              commandCenter={commandCenter}
              onNavigateTarget={(targetNav, targetPanel) => {
                if (
                  targetPanel &&
                  targetPanel !== activePanel &&
                  canAccessPanel(principal.role, targetPanel)
                ) {
                  handleSwitchPanel(targetPanel, targetNav as UnifiedNavKey);
                } else {
                  setActiveNav(targetNav as UnifiedNavKey);
                }
              }}
              onRefreshCommandCenter={() =>
                loadAllData(accessToken, principal, reportRange, activePanel)
              }
              setError={setError}
            />
          ) : activeNav === 'profile' ? (
            <ProfileView
              accessToken={accessToken}
              principal={principal}
              profile={userProfile}
              activeSessions={activeSessions}
              onProfileUpdated={(p) => {
                setUserProfile(p);
                setUserDisplayName(p.displayName);
              }}
              onSessionsChange={setActiveSessions}
              setBanner={setBanner}
              setError={setError}
            />
          ) : activeNav === 'developer' ? (
            <DeveloperView
              accessToken={accessToken}
              principal={principal}
              overview={devOverview}
              integrations={devIntegrations}
              onRefreshDeveloper={() => loadAllData(accessToken, principal)}
              setBanner={setBanner}
              setError={setError}
            />
          ) : activeNav === 'settings' ? (
            <PanelSettingsView
              accessToken={accessToken}
              principal={principal}
              organization={organization}
              auditEvents={auditEvents}
              activeSessions={activeSessions}
              onOrganizationUpdated={setOrganization}
              onSessionsChange={setActiveSessions}
              setBanner={setBanner}
              setError={setError}
            />
          ) : activeNav.startsWith('support-') ? (
            <SupportViews
              activeNav={activeNav as SupportNavKey}
              accessToken={accessToken}
              principal={principal}
              overview={supportOverview}
              tickets={supportTickets}
              selectedTicket={selectedTicket}
              incidents={incidents}
              members={members}
              liveRides={supportLiveRides}
              mapConfig={mapConfig}
              onSelectTicket={async (ticketId) => {
                const detail = await supportApi.getTicketDetail(accessToken, ticketId);
                setSelectedTicket(detail);
              }}
              onReloadSupport={() => loadAllData(accessToken, principal)}
              onSwitchNav={(nav) => setActiveNav(nav)}
              setBanner={setBanner}
              setError={setError}
            />
          ) : (
            <AdminViews
              activeNav={activeNav as AdminNavKey}
              accessToken={accessToken}
              principal={principal}
              organization={organization}
              analytics={analytics}
              reportRange={reportRange}
              onChangeReportRange={async (next) => {
                setReportRange(next);
                await loadAllData(accessToken, principal, next);
              }}
              members={members}
              childrenList={childrenList}
              drivers={drivers}
              autos={autos}
              routes={routes}
              journeys={journeys}
              incidents={incidents}
              referrals={referrals}
              auditEvents={auditEvents}
              mapConfig={mapConfig}
              onReloadAll={() => loadAllData(accessToken, principal)}
              onSwitchNav={(nav) => setActiveNav(nav)}
              onOpenAuditSettings={() => setActiveNav('settings')}
              setBanner={setBanner}
              setError={setError}
            />
          )}
        </main>
      </div>
    </div>
  );
}
