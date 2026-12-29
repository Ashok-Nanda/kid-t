'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
  getPanelRoutePath,
  getRoleModules,
  parsePanelPathname,
  type NavModuleItem,
  type PanelNavKey,
} from '../config/navigation';

export interface ActiveSessionRecord {
  id: string;
  deviceLabel: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface PanelContextValue {
  // Auth & identity
  accessToken: string | null;
  principal: AuthenticatedPrincipal | null;
  userProfile: UserProfileRecord | null;
  displayStaffName: string;
  twoFactorChallengeToken: string | null;
  clearTwoFactorChallenge: () => void;
  processAuthResult: (res: StaffAuthResult) => Promise<void>;
  applyAuthenticatedSession: (
    token: string,
    displayName: string,
    refreshToken?: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;

  // Navigation & panel mode
  activePanel: PanelKind;
  activeNav: PanelNavKey;
  sidebarItems: NavModuleItem[];
  activeNavMeta: NavModuleItem | undefined;
  navigateTo: (nav: PanelNavKey, panelOverride?: PanelKind) => void;
  switchPanel: (nextPanel: PanelKind, targetNav?: PanelNavKey) => void;

  // Domain data
  organization: OrganizationSummary | null;
  setOrganization: React.Dispatch<React.SetStateAction<OrganizationSummary | null>>;
  analytics: AdminAnalyticsResponse | null;
  reportRange: '7d' | '30d' | '90d';
  changeReportRange: (next: '7d' | '30d' | '90d') => Promise<void>;
  members: OrganizationMember[];
  childrenList: ChildRecord[];
  drivers: DriverRecord[];
  autos: VehicleRecord[];
  routes: RouteRecord[];
  journeys: JourneyRecord[];
  incidents: IncidentRecord[];
  referrals: ReferralRecord[];
  auditEvents: AuditEventRecord[];
  activeSessions: ActiveSessionRecord[];
  setActiveSessions: React.Dispatch<React.SetStateAction<ActiveSessionRecord[]>>;
  onProfileUpdated: (profile: UserProfileRecord) => void;

  // Support domain data
  supportOverview: SupportOverviewResponse | null;
  supportTickets: SupportTicketSummary[];
  selectedTicket: SupportTicketDetail | null;
  selectTicket: (ticketId: string) => Promise<void>;
  supportLiveRides: SupportLiveRidesResponse | null;

  // Developer & Command Center
  devOverview: DeveloperOverviewResponse | null;
  devIntegrations: DeveloperIntegrationRecord[];
  mapConfig: ClientMapConfig | null;
  commandCenter: CommandCenterResponse | null;

  // UI & refresh helpers
  openAlerts: number;
  openTickets: number;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  banner: string | null;
  setBanner: (msg: string | null) => void;
  error: string | null;
  setError: (msg: string | null) => void;
  reloadAll: () => Promise<void>;
}

const SESSION_STORAGE_KEY = 'kidt_panel_session_v1';

const PanelContext = createContext<PanelContextValue | null>(null);

export function PanelProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const initialRoute = parsePanelPathname(pathname);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>('');
  const [twoFactorChallengeToken, setTwoFactorChallengeToken] = useState<string | null>(
    null,
  );

  const [activePanel, setActivePanel] = useState<PanelKind>(
    initialRoute.panel ?? 'admin',
  );
  const [activeNav, setActiveNav] = useState<PanelNavKey>(
    initialRoute.nav ?? 'command-center',
  );

  // Domain states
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
  const [activeSessions, setActiveSessions] = useState<ActiveSessionRecord[]>([]);

  const [supportOverview, setSupportOverview] = useState<SupportOverviewResponse | null>(
    null,
  );
  const [supportTickets, setSupportTickets] = useState<SupportTicketSummary[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketDetail | null>(null);
  const [supportLiveRides, setSupportLiveRides] =
    useState<SupportLiveRidesResponse | null>(null);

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
    async (token: string, displayName: string, refreshToken?: string) => {
      const me = await adminApi.me(token);
      if (
        !canAccessPanel(me.role, 'admin') &&
        !canAccessPanel(me.role, 'support')
      ) {
        throw new Error(
          `Role ${me.role} is not authorized for Kid T Admin or Support panels.`,
        );
      }

      const currentRoute = parsePanelPathname(pathname);
      const requestedPanel = currentRoute.panel;
      const targetPanel: PanelKind =
        requestedPanel && canAccessPanel(me.role, requestedPanel)
          ? requestedPanel
          : getDefaultPanelForRole(me.role);

      if (requestedPanel && !canAccessPanel(me.role, requestedPanel)) {
        setBanner(
          `Your role (${me.role}) is scoped to the ${targetPanel === 'support' ? 'Support Panel' : 'Admin Panel'}. Modules updated automatically.`,
        );
      }

      const nextNav: PanelNavKey =
        currentRoute.nav && (!requestedPanel || requestedPanel === targetPanel)
          ? currentRoute.nav
          : 'command-center';

      setTwoFactorChallengeToken(null);
      setAccessToken(token);
      setPrincipal(me);
      setUserDisplayName(displayName);
      setActivePanel(targetPanel);
      setActiveNav(nextNav);

      const canonicalPath = getPanelRoutePath(targetPanel, nextNav);
      if (pathname !== canonicalPath) {
        router.replace(canonicalPath);
      }

      try {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            token,
            refreshToken: refreshToken ?? null,
            displayName,
          }),
        );
      } catch {
        // ignore storage restrictions
      }

      await loadAllData(token, me, reportRange, targetPanel);
    },
    [loadAllData, pathname, reportRange, router],
  );

  // Sync URL pathname changes (direct links, browser back/forward)
  useEffect(() => {
    const parsed = parsePanelPathname(pathname);
    if (parsed.panel && (!principal || canAccessPanel(principal.role, parsed.panel))) {
      setActivePanel(parsed.panel);
    }
    if (parsed.nav) {
      setActiveNav(parsed.nav);
    } else if (parsed.panel) {
      setActiveNav('command-center');
    }
  }, [pathname, principal]);

  // Restore session on mount (localStorage + silent refreshToken renewal)
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw =
        window.localStorage.getItem(SESSION_STORAGE_KEY) ??
        window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      raw = null;
    }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as {
        token?: string;
        refreshToken?: string | null;
        displayName?: string;
      };
      if (!parsed.token && !parsed.refreshToken) return;
      setLoading(true);
      const restore = async () => {
        if (parsed.token) {
          try {
            await applyAuthenticatedSession(
              parsed.token,
              parsed.displayName ?? '',
              parsed.refreshToken ?? undefined,
            );
            return;
          } catch {
            // Access token likely expired — fall through to silent refresh
          }
        }
        if (parsed.refreshToken) {
          const refreshed = await adminApi.refreshSession(parsed.refreshToken);
          await applyAuthenticatedSession(
            refreshed.accessToken,
            refreshed.user.displayName,
            refreshed.refreshToken,
          );
          return;
        }
        throw new Error('Session expired');
      };

      restore()
        .catch(() => {
          try {
            window.localStorage.removeItem(SESSION_STORAGE_KEY);
            window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
          } catch {
            // ignore
          }
        })
        .finally(() => setLoading(false));
    } catch {
      // ignore
    }
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processAuthResult = useCallback(
    async (res: StaffAuthResult) => {
      if ('requiresTwoFactor' in res && res.requiresTwoFactor) {
        setTwoFactorChallengeToken(res.challengeToken);
        return;
      }
      if ('accessToken' in res && res.accessToken) {
        await applyAuthenticatedSession(
          res.accessToken,
          res.user.displayName,
          res.refreshToken,
        );
      }
    },
    [applyAuthenticatedSession],
  );

  const signOut = useCallback(async () => {
    if (accessToken) {
      try {
        await adminApi.logout(accessToken);
      } catch {
        // ignore
      }
    }
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    setAccessToken(null);
    setPrincipal(null);
    setUserProfile(null);
    setUserDisplayName('');
    setSelectedTicket(null);
  }, [accessToken]);

  const navigateTo = useCallback(
    (nextNav: PanelNavKey, panelOverride?: PanelKind) => {
      const targetPanel = panelOverride ?? activePanel;
      setActiveNav(nextNav);
      if (panelOverride && panelOverride !== activePanel) {
        setActivePanel(panelOverride);
      }
      const nextPath = getPanelRoutePath(targetPanel, nextNav);
      if (pathname !== nextPath) {
        router.push(nextPath);
      }
    },
    [activePanel, pathname, router],
  );

  const switchPanel = useCallback(
    (nextPanel: PanelKind, targetNav?: PanelNavKey) => {
      if (!principal || !accessToken) return;
      if (!canAccessPanel(principal.role, nextPanel)) {
        setError(
          `Role ${principal.role} is not authorized to open the ${nextPanel === 'admin' ? 'Admin' : 'Support'} Panel.`,
        );
        return;
      }
      const nextNav = targetNav ?? 'command-center';
      setActivePanel(nextPanel);
      setActiveNav(nextNav);
      router.push(getPanelRoutePath(nextPanel, nextNav));
      void loadAllData(accessToken, principal, reportRange, nextPanel);
    },
    [accessToken, loadAllData, principal, reportRange, router],
  );

  const reloadAll = useCallback(async () => {
    if (!accessToken || !principal) return;
    await loadAllData(accessToken, principal, reportRange, activePanel);
  }, [accessToken, activePanel, loadAllData, principal, reportRange]);

  const changeReportRange = useCallback(
    async (next: '7d' | '30d' | '90d') => {
      setReportRange(next);
      if (!accessToken || !principal) return;
      await loadAllData(accessToken, principal, next, activePanel);
    },
    [accessToken, activePanel, loadAllData, principal],
  );

  const selectTicket = useCallback(
    async (ticketId: string) => {
      if (!accessToken) return;
      const detail = await supportApi.getTicketDetail(accessToken, ticketId);
      setSelectedTicket(detail);
    },
    [accessToken],
  );

  const onProfileUpdated = useCallback((p: UserProfileRecord) => {
    setUserProfile(p);
    setUserDisplayName(p.displayName);
  }, []);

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

  const displayStaffName =
    userProfile?.displayName ||
    userDisplayName ||
    (principal
      ? members.find((m) => m.user.id === principal.userId)?.user.displayName ??
        principal.role
      : '');

  const value: PanelContextValue = {
    accessToken,
    principal,
    userProfile,
    displayStaffName,
    twoFactorChallengeToken,
    clearTwoFactorChallenge: () => setTwoFactorChallengeToken(null),
    processAuthResult,
    applyAuthenticatedSession,
    signOut,
    activePanel,
    activeNav,
    sidebarItems,
    activeNavMeta,
    navigateTo,
    switchPanel,
    organization,
    setOrganization,
    analytics,
    reportRange,
    changeReportRange,
    members,
    childrenList,
    drivers,
    autos,
    routes,
    journeys,
    incidents,
    referrals,
    auditEvents,
    activeSessions,
    setActiveSessions,
    onProfileUpdated,
    supportOverview,
    supportTickets,
    selectedTicket,
    selectTicket,
    supportLiveRides,
    devOverview,
    devIntegrations,
    mapConfig,
    commandCenter,
    openAlerts,
    openTickets,
    loading,
    setLoading,
    banner,
    setBanner,
    error,
    setError,
    reloadAll,
  };

  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
}

export function usePanel(): PanelContextValue {
  const ctx = useContext(PanelContext);
  if (!ctx) {
    throw new Error('usePanel must be used within PanelProvider');
  }
  return ctx;
}
