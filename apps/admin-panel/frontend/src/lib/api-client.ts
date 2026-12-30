import type {
  AuthenticatedPrincipal,
  AuthTokenResponse,
  IntegrationCategory,
  IntegrationMode,
  IntegrationTemplateItem,
  OrganizationRole,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
  TwoFactorChallengeResponse,
} from '@kid-t/shared';

export type StaffAuthResult =
  | (AuthTokenResponse & { isNewUser?: boolean; requiresTwoFactor?: false })
  | (TwoFactorChallengeResponse & { isNewUser?: boolean });

export interface UserProfileRecord {
  id: string;
  displayName: string;
  email: string;
  phone: string | null;
  preferredLanguage: string;
  role: OrganizationRole;
  organization: { id: string; name: string; slug: string } | null;
  twoFactorEnabled: boolean;
  twoFactorEnabledAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CommandCenterFlowCheck {
  id: string;
  stage: string;
  title: string;
  severity: 'CRITICAL' | 'ACTION_REQUIRED' | 'WARNING' | 'HEALTHY';
  count: number;
  summary: string;
  actionLabel: string;
  targetNav: string;
  panel: 'admin' | 'support';
  details: string[];
}

export interface CommandCenterResponse {
  generatedAt: string;
  overallHealth: 'HEALTHY' | 'ATTENTION_REQUIRED' | 'CRITICAL';
  criticalCount: number;
  actionRequiredCount: number;
  warningCount: number;
  flowChecks: CommandCenterFlowCheck[];
  latestSnapshot: {
    activeRidesCount: number;
    totalChildren: number | null;
    totalDrivers: number;
    totalVehicles: number;
    openIncidentsCount: number;
    openTicketsCount: number | null;
    recentIncidents: Array<{
      id: string;
      category: string;
      status: string;
      summary: string;
      createdAt: string;
    }>;
    recentAuditEvents: Array<{
      id: string;
      action: string;
      resourceType: string;
      actorRole: string | null;
      outcome: string;
      createdAt: string;
    }>;
  };
}

export interface AssistantAskResponse {
  answer: string;
  highlights: Array<{
    label: string;
    value: string;
    tone: 'good' | 'warn' | 'critical' | 'neutral';
  }>;
  recommendedActions: Array<{
    label: string;
    targetNav: string;
    panel?: 'admin' | 'support';
  }>;
  generatedAt: string;
}

export type { IntegrationTemplateItem };

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname.endsWith('ashoknanda.online')
      ? 'https://api.kidt.ashoknanda.online/api/v1'
      : `${window.location.protocol}//${window.location.hostname}:4000/api/v1`
    : 'http://localhost:4000/api/v1');

export type StaffAuthRole = 'ORG_ADMIN' | 'SUPPORT_AGENT' | 'DRIVER' | 'GUARDIAN';

export interface OrganizationSummary {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  status: string;
  createdAt: string;
}

export interface OrganizationMember {
  id: string;
  role: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    displayName: string;
    isActive: boolean;
  };
}

export interface AuditEventRecord {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  outcome: string;
  actorRole: string | null;
  createdAt: string;
}

export interface ChildRecord {
  id: string;
  displayCode: string;
  fullName: string;
  gradeOrGroup: string | null;
  isActive: boolean;
  guardianLinks: Array<{
    id: string;
    guardianUserId: string;
    relationship: string;
    status: string;
  }>;
}

export interface DriverRecord {
  id: string;
  userId: string;
  verificationStatus: string;
  isActive: boolean;
  user: { displayName: string };
  verifications: Array<{
    id: string;
    status: string;
    reviewedAt: string | null;
    expiresAt: string | null;
    createdAt?: string;
  }>;
}

export interface VehicleRecord {
  id: string;
  registrationNumber: string;
  capacity: number;
  status: string;
}

export interface RouteStopRecord {
  id: string;
  sequence: number;
  name: string;
  latitude: number;
  longitude: number;
}

export interface RouteRecord {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  stops: RouteStopRecord[];
}

export interface JourneyRecord {
  id: string;
  serviceDate: string;
  status: string;
  route: {
    id: string;
    code: string;
    name: string;
    stops?: RouteStopRecord[];
  };
  driver: {
    id: string;
    verificationStatus: string;
    user: { displayName: string };
  };
  vehicle: { id: string; registrationNumber: string; status: string };
  passengers: Array<{ childId: string }>;
  locationSamples?: Array<{
    latitude: number;
    longitude: number;
    speedKmh: number | null;
    recordedAt: string;
  }>;
}

export interface IncidentRecord {
  id: string;
  journeyId: string | null;
  category: string;
  status: string;
  summary: string;
  resolutionNotes: string | null;
  createdAt: string;
}

export interface AnalyticsDayPoint {
  date: string;
  label: string;
  totalRides: number;
  completedRides: number;
  incidentCount: number;
}

export interface AdminAnalyticsResponse {
  range: '7d' | '30d' | '90d';
  generatedAt: string;
  summary: {
    totalChildren: number;
    activeChildren: number;
    verifiedChildLinks: number;
    totalDrivers: number;
    approvedDrivers: number;
    pendingDrivers: number;
    totalVehicles: number;
    approvedVehicles: number;
    pendingVehicles: number;
    totalRoutes: number;
    activeRoutes: number;
    totalJourneys: number;
    activeJourneys: number;
    completedJourneys: number;
    plannedJourneys: number;
    totalRecurringRides: number;
    activeRecurringRides: number;
    totalDirectRides: number;
    activeDirectRides: number;
    openIncidents: number;
    acknowledgedIncidents: number;
    resolvedIncidents: number;
    openSupportTickets: number;
    inProgressSupportTickets: number;
    resolvedSupportTickets: number;
    totalReferrals: number;
    subscribedReferrals: number;
    totalRidesAll: number;
    completedRidesAll: number;
    completionRatePercent: number | null;
  };
  dailySeries: AnalyticsDayPoint[];
}

export interface ReferralRecord {
  id: string;
  referredName: string;
  referredContactMasked: string;
  status: string;
  pointsAwarded: number;
  subscribedAt: string | null;
  createdAt: string;
  referrer: {
    id: string;
    displayName: string;
  };
}

export interface SupportOverviewResponse {
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  urgentTickets: number;
  unassignedTickets: number;
  openIncidents: number;
  acknowledgedIncidents: number;
  activeJourneys: number;
  activeRecurringRides: number;
  activeDirectRides: number;
  pendingManualConfirmations: number;
  failedDeliveries: number;
}

export interface SupportTicketSummary {
  id: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  subject: string;
  description: string;
  journeyId: string | null;
  journey: {
    id: string;
    status: string;
    route: { code: string; name: string };
  } | null;
  createdBy: {
    id: string;
    displayName: string;
    role: string | null;
  };
  assignedTo: {
    id: string;
    displayName: string;
  } | null;
  messageCount: number;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketDetail extends Omit<SupportTicketSummary, 'messageCount'> {
  messages: Array<{
    id: string;
    senderUserId: string;
    senderName: string;
    senderRole: string | null;
    message: string;
    createdAt: string;
  }>;
}

export interface SupportLookupResponse {
  query: string;
  parents: Array<{
    userId: string;
    displayName: string;
    status: string;
    maskedPhone: string | null;
    maskedEmail: string | null;
    verifiedChildrenCount: number;
  }>;
  children: Array<{
    id: string;
    displayCode: string;
    maskedName: string;
    pickupZone: string;
    verifiedGuardiansCount: number;
    isActive: boolean;
  }>;
  drivers: Array<{
    id: string;
    userId: string;
    displayName: string;
    verificationStatus: string;
    availabilityStatus: string;
    maskedPhone: string | null;
  }>;
  rides: Array<{
    id: string;
    kind: 'JOURNEY' | 'DIRECT_RIDE';
    reference: string;
    title: string;
    status: string;
    driverName: string;
    autoRegistration: string;
    timestamp: string;
  }>;
}

export interface SupportLiveRidesResponse {
  journeys: Array<{
    id: string;
    routeCode: string;
    routeName: string;
    status: string;
    driverName: string;
    autoRegistration: string;
    passengerCount: number;
    freshness: 'LIVE' | 'STALE' | 'UNAVAILABLE';
    latestLocation: {
      latitude: number;
      longitude: number;
      speedKmh: number | null;
      recordedAt: string | null;
    } | null;
  }>;
  recurringRides: Array<{
    id: string;
    routeCode: string;
    routeName: string;
    direction: string;
    status: string;
    driverName: string;
    freshness: 'LIVE' | 'STALE' | 'UNAVAILABLE';
    latitude: number | null;
    longitude: number | null;
    speedKmh: number | null;
    etaSecondsToNextStop: number | null;
    recordedAt: string | null;
  }>;
  directRides: Array<{
    id: string;
    childDisplayCode: string;
    status: string;
    driverName: string | null;
    autoRegistration: string | null;
    freshness: 'LIVE' | 'STALE' | 'UNAVAILABLE';
    latitude: number | null;
    longitude: number | null;
    recordedAt: string | null;
  }>;
}

export interface DeveloperOverviewResponse {
  runtime: {
    nodeEnv: string;
    nodeVersion: string;
    databaseConnected: boolean;
    redisConnected: boolean;
    fieldEncryptionActive: boolean;
    jwtConfigured: boolean;
    debugOtpEnabled: boolean;
    envMapsKeyConfigured: boolean;
  };
  integrationsSummary: {
    totalCategories: number;
    configuredCount: number;
    enabledCount: number;
  };
}

export interface DeveloperIntegrationRecord {
  category: IntegrationCategory;
  title: string;
  description: string;
  providers: readonly string[];
  provider: string;
  mode: IntegrationMode;
  isEnabled: boolean;
  config: Record<string, unknown>;
  secretKeys: readonly string[];
  secretStatus: Record<string, { configured: boolean; masked: string | null }>;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
  lastTestMessage: string | null;
  updatedAt: string | null;
}

export interface ClientMapConfig {
  provider: string;
  isEnabled: boolean;
  browserMapsKey: string | null;
  pollingIntervalSeconds: number;
  freshnessThresholdSeconds: number;
  enforceActiveRideOnlyGps: boolean;
}

export interface SupportTripStudentSummary {
  childId: string;
  childName: string;
  childCode: string;
  pickupLocation: string;
  dropLocation: string;
  pickupTime: string | null;
  dropTime: string | null;
  pickupRecordedLat: number | null;
  pickupRecordedLng: number | null;
  dropRecordedLat: number | null;
  dropRecordedLng: number | null;
  onboardType: string;
  status: string;
}

export interface SupportTripRecord {
  id: string;
  tripNumber: number;
  tripDate: string;
  driverId: string;
  driverName: string;
  routeId: string;
  routeName: string;
  direction: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalKids: number;
  handledKids: number;
  totalStops: number;
  completedStops: number;
  studentSummaries: SupportTripStudentSummary[];
}

export interface SupportTripsResponse {
  drivers: Array<{ id: string; displayName: string }>;
  trips: SupportTripRecord[];
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) {
        message = body.message.join(', ');
      } else if (body.message) {
        message = body.message;
      }
    } catch {
      // keep default status message
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const adminApi = {
  login(email: string, password: string, organizationSlug?: string) {
    return apiRequest<StaffAuthResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(organizationSlug ? { organizationSlug } : {}),
      }),
    });
  },
  sendOtp(phone: string, role: StaffAuthRole = 'ORG_ADMIN') {
    return apiRequest<{ sent: true; phone: string; isNewUser: boolean; expiresAt: string }>(
      '/auth/otp/send',
      {
        method: 'POST',
        body: JSON.stringify({ phone, role }),
      },
    );
  },
  verifyOtp(phone: string, otp: string, role: StaffAuthRole = 'ORG_ADMIN') {
    return apiRequest<StaffAuthResult>(
      '/auth/otp/verify',
      {
        method: 'POST',
        body: JSON.stringify({ phone, otp, role }),
      },
    );
  },
  loginWithGoogle(
    input: string | { idToken?: string; email?: string; displayName?: string },
    role: StaffAuthRole = 'ORG_ADMIN',
  ) {
    const body =
      typeof input === 'string'
        ? { email: input, role }
        : { ...input, role };
    return apiRequest<StaffAuthResult>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  completeTwoFactorChallenge(challengeToken: string, code: string) {
    return apiRequest<AuthTokenResponse>('/auth/2fa/challenge', {
      method: 'POST',
      body: JSON.stringify({ challengeToken, code }),
    });
  },
  refreshSession(refreshToken: string) {
    return apiRequest<AuthTokenResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  },
  getProfile(accessToken: string) {
    return apiRequest<UserProfileRecord>('/auth/profile', {}, accessToken);
  },
  updateProfile(
    accessToken: string,
    payload: {
      displayName?: string;
      email?: string;
      phone?: string;
      preferredLanguage?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ) {
    return apiRequest<UserProfileRecord>(
      '/auth/profile',
      { method: 'PATCH', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  setupTwoFactor(accessToken: string) {
    return apiRequest<{
      secret: string;
      otpauthUri: string;
      issuer: string;
      accountLabel: string;
    }>('/auth/2fa/setup', { method: 'POST' }, accessToken);
  },
  verifySetupTwoFactor(accessToken: string, code: string) {
    return apiRequest<{
      twoFactorEnabled: boolean;
      enabledAt: string;
      backupCodes: string[];
    }>(
      '/auth/2fa/verify-setup',
      { method: 'POST', body: JSON.stringify({ code }) },
      accessToken,
    );
  },
  disableTwoFactor(accessToken: string, code: string) {
    return apiRequest<{ twoFactorEnabled: boolean }>(
      '/auth/2fa/disable',
      { method: 'POST', body: JSON.stringify({ code }) },
      accessToken,
    );
  },
  logout(accessToken: string) {
    return apiRequest<{ revoked: true }>(
      '/auth/logout',
      { method: 'POST' },
      accessToken,
    );
  },
  listSessions(accessToken: string) {
    return apiRequest<
      Array<{
        id: string;
        deviceLabel: string;
        userAgent: string | null;
        ipAddress: string | null;
        createdAt: string;
        expiresAt: string;
        isCurrent: boolean;
      }>
    >('/auth/sessions', {}, accessToken);
  },
  revokeSession(accessToken: string, sessionId: string) {
    return apiRequest<{ revoked: true; sessionId: string }>(
      `/auth/sessions/${sessionId}`,
      { method: 'DELETE' },
      accessToken,
    );
  },
  revokeOtherSessions(accessToken: string) {
    return apiRequest<{ revokedCount: number }>(
      '/auth/sessions/revoke-others',
      { method: 'POST' },
      accessToken,
    );
  },
  me(accessToken: string) {
    return apiRequest<AuthenticatedPrincipal>('/auth/me', {}, accessToken);
  },
  getOrganization(accessToken: string) {
    return apiRequest<OrganizationSummary>('/admin/organization', {}, accessToken);
  },
  updateOrganization(
    accessToken: string,
    payload: { name?: string; timezone?: string },
  ) {
    return apiRequest<OrganizationSummary>(
      '/admin/organization',
      { method: 'PATCH', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  getDriverCoinSettings(accessToken: string) {
    return apiRequest<{
      isEnabled: boolean;
      coinsPer30DayCycle: number;
      coinValuePaise: number;
      version: number;
      updatedAt: string | null;
    }>('/admin/driver-coins/settings', {}, accessToken);
  },
  updateDriverCoinSettings(
    accessToken: string,
    payload: { isEnabled: boolean; coinsPer30DayCycle: number },
  ) {
    return apiRequest<{
      isEnabled: boolean;
      coinsPer30DayCycle: number;
      coinValuePaise: number;
      version: number;
      updatedAt: string | null;
    }>(
      '/admin/driver-coins/settings',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  getAnalytics(accessToken: string, range: '7d' | '30d' | '90d' = '7d') {
    return apiRequest<AdminAnalyticsResponse>(
      `/admin/analytics?range=${range}`,
      {},
      accessToken,
    );
  },
  listMembers(accessToken: string) {
    return apiRequest<OrganizationMember[]>('/admin/members', {}, accessToken);
  },
  createMember(
    accessToken: string,
    payload: {
      displayName: string;
      email: string;
      phone?: string;
      role: OrganizationRole;
    },
  ) {
    return apiRequest<OrganizationMember>(
      '/admin/members',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  updateMember(
    accessToken: string,
    membershipId: string,
    payload: {
      role?: OrganizationRole;
      status?: 'ACTIVE' | 'INVITED' | 'REVOKED';
    },
  ) {
    return apiRequest<OrganizationMember>(
      `/admin/members/${membershipId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  listAuditEvents(accessToken: string, limit = 25) {
    return apiRequest<AuditEventRecord[]>(
      `/admin/audit-events?limit=${limit}`,
      {},
      accessToken,
    );
  },
  listChildren(accessToken: string) {
    return apiRequest<ChildRecord[]>('/admin/children', {}, accessToken);
  },
  createChild(
    accessToken: string,
    payload: { displayCode: string; fullName: string; gradeOrGroup?: string },
  ) {
    return apiRequest<ChildRecord>(
      '/admin/children',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  linkGuardian(
    accessToken: string,
    childId: string,
    payload: { guardianUserId: string; relationship: string; proofReference?: string },
  ) {
    return apiRequest<unknown>(
      `/admin/children/${childId}/guardians`,
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  revokeGuardian(accessToken: string, childId: string, linkId: string) {
    return apiRequest<unknown>(
      `/admin/children/${childId}/guardians/${linkId}/revoke`,
      { method: 'POST' },
      accessToken,
    );
  },
  listDrivers(accessToken: string) {
    return apiRequest<DriverRecord[]>('/admin/drivers', {}, accessToken);
  },
  reviewDriverVerification(
    accessToken: string,
    driverId: string,
    verificationId: string,
    payload: { decision: 'APPROVED' | 'REJECTED'; reviewNotes?: string },
  ) {
    return apiRequest<unknown>(
      `/admin/drivers/${driverId}/verifications/${verificationId}/review`,
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  listVehicles(accessToken: string) {
    return apiRequest<VehicleRecord[]>('/admin/vehicles', {}, accessToken);
  },
  createVehicle(
    accessToken: string,
    payload: { registrationNumber: string; capacity: number },
  ) {
    return apiRequest<VehicleRecord>(
      '/admin/vehicles',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  updateVehicleStatus(
    accessToken: string,
    vehicleId: string,
    status: 'APPROVED' | 'SUSPENDED' | 'RETIRED',
  ) {
    return apiRequest<VehicleRecord>(
      `/admin/vehicles/${vehicleId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      accessToken,
    );
  },
  approveVehicle(accessToken: string, vehicleId: string) {
    return this.updateVehicleStatus(accessToken, vehicleId, 'APPROVED');
  },
  listRoutes(accessToken: string) {
    return apiRequest<RouteRecord[]>('/admin/routes', {}, accessToken);
  },
  createRoute(
    accessToken: string,
    payload: {
      code: string;
      name: string;
      stops: Array<{ sequence: number; name: string; latitude: number; longitude: number }>;
    },
  ) {
    return apiRequest<RouteRecord>(
      '/admin/routes',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  listJourneys(accessToken: string) {
    return apiRequest<JourneyRecord[]>('/admin/journeys', {}, accessToken);
  },
  createJourney(
    accessToken: string,
    payload: {
      routeId: string;
      driverId: string;
      vehicleId: string;
      serviceDate: string;
      passengerChildIds: string[];
    },
  ) {
    return apiRequest<JourneyRecord>(
      '/admin/journeys',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  publishJourney(accessToken: string, journeyId: string) {
    return apiRequest<JourneyRecord>(
      `/admin/journeys/${journeyId}/publish`,
      { method: 'POST' },
      accessToken,
    );
  },
  listIncidents(accessToken: string) {
    return apiRequest<IncidentRecord[]>('/admin/incidents', {}, accessToken);
  },
  updateIncident(
    accessToken: string,
    incidentId: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
    resolutionNotes?: string,
  ) {
    return apiRequest<IncidentRecord>(
      `/admin/incidents/${incidentId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNotes }),
      },
      accessToken,
    );
  },
  listReferrals(accessToken: string) {
    return apiRequest<ReferralRecord[]>('/admin/referrals', {}, accessToken);
  },
};

export const supportApi = {
  getOverview(accessToken: string) {
    return apiRequest<SupportOverviewResponse>(
      '/support/overview',
      {},
      accessToken,
    );
  },
  listTickets(
    accessToken: string,
    filters?: {
      status?: string;
      priority?: string;
      category?: string;
      assignedToMe?: boolean;
      search?: string;
    },
  ) {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== 'ALL') params.set('status', filters.status);
    if (filters?.priority && filters.priority !== 'ALL') params.set('priority', filters.priority);
    if (filters?.category && filters.category !== 'ALL') params.set('category', filters.category);
    if (filters?.assignedToMe) params.set('assignedToMe', 'true');
    if (filters?.search?.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    return apiRequest<SupportTicketSummary[]>(
      `/support/tickets${qs ? `?${qs}` : ''}`,
      {},
      accessToken,
    );
  },
  getTicketDetail(accessToken: string, ticketId: string) {
    return apiRequest<SupportTicketDetail>(
      `/support/tickets/${ticketId}`,
      {},
      accessToken,
    );
  },
  createTicket(
    accessToken: string,
    payload: {
      category: SupportTicketCategory;
      priority?: SupportTicketPriority;
      subject: string;
      description: string;
      journeyId?: string;
      onBehalfOfUserId?: string;
    },
  ) {
    return apiRequest<SupportTicketDetail>(
      '/support/tickets',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  replyToTicket(accessToken: string, ticketId: string, message: string) {
    return apiRequest<SupportTicketDetail>(
      `/support/tickets/${ticketId}/messages`,
      { method: 'POST', body: JSON.stringify({ message }) },
      accessToken,
    );
  },
  updateTicket(
    accessToken: string,
    ticketId: string,
    payload: {
      status?: SupportTicketStatus;
      priority?: SupportTicketPriority;
      assignedToUserId?: string | null;
    },
  ) {
    return apiRequest<SupportTicketDetail>(
      `/support/tickets/${ticketId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  lookup(accessToken: string, query: string) {
    return apiRequest<SupportLookupResponse>(
      `/support/lookup?q=${encodeURIComponent(query)}`,
      {},
      accessToken,
    );
  },
  listLiveRides(accessToken: string) {
    return apiRequest<SupportLiveRidesResponse>(
      '/support/live-rides',
      {},
      accessToken,
    );
  },
  listTrips(
    accessToken: string,
    filters?: { driverId?: string; date?: string },
  ) {
    const params = new URLSearchParams();
    if (filters?.driverId) params.set('driverId', filters.driverId);
    if (filters?.date) params.set('date', filters.date);
    const qs = params.toString();
    return apiRequest<SupportTripsResponse>(
      `/support/trips${qs ? `?${qs}` : ''}`,
      {},
      accessToken,
    );
  },
};

export const developerApi = {
  getOverview(accessToken: string) {
    return apiRequest<DeveloperOverviewResponse>(
      '/admin/developer/overview',
      {},
      accessToken,
    );
  },
  listIntegrations(accessToken: string) {
    return apiRequest<DeveloperIntegrationRecord[]>(
      '/admin/developer/integrations',
      {},
      accessToken,
    );
  },
  getMapConfig(accessToken: string) {
    return apiRequest<ClientMapConfig>(
      '/admin/developer/map-config',
      {},
      accessToken,
    );
  },
  upsertIntegration(
    accessToken: string,
    category: IntegrationCategory,
    payload: {
      provider: string;
      mode: IntegrationMode;
      isEnabled: boolean;
      config: Record<string, unknown>;
      secrets?: Record<string, string>;
      clearSecretKeys?: string[];
    },
  ) {
    return apiRequest<DeveloperIntegrationRecord>(
      `/admin/developer/integrations/${category}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  testIntegration(
    accessToken: string,
    category: IntegrationCategory,
    pingTarget = false,
  ) {
    return apiRequest<{
      category: IntegrationCategory;
      status: 'PASSED' | 'FAILED';
      message: string;
      testedAt: string;
    }>(
      `/admin/developer/integrations/${category}/test`,
      { method: 'POST', body: JSON.stringify({ pingTarget }) },
      accessToken,
    );
  },
  previewTemplate(
    accessToken: string,
    category: IntegrationCategory,
    payload: { body: string; subject?: string; variables?: Record<string, string> },
  ) {
    return apiRequest<{ renderedSubject?: string; renderedBody: string }>(
      `/admin/developer/integrations/${category}/templates/preview`,
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
};

export const commandCenterApi = {
  getAdminCommandCenter(accessToken: string, panel: 'admin' | 'support' = 'admin') {
    return apiRequest<CommandCenterResponse>(
      `/admin/command-center?panel=${panel}`,
      {},
      accessToken,
    );
  },
  getSupportCommandCenter(accessToken: string) {
    return apiRequest<CommandCenterResponse>(
      '/support/command-center',
      {},
      accessToken,
    );
  },
  askAssistant(
    accessToken: string,
    question: string,
    panelContext: 'admin' | 'support' = 'admin',
  ) {
    return apiRequest<AssistantAskResponse>(
      '/assistant/ask',
      { method: 'POST', body: JSON.stringify({ question, panelContext }) },
      accessToken,
    );
  },
};

export interface PaymentRequiredRecord {
  childId: string;
  childName: string;
  childCode: string;
  pickupZone: string;
  parentUserId: string | null;
  parentName: string;
  subscriptionId: string | null;
  urgency: 'UNSUBSCRIBED' | 'EXPIRED' | 'EXPIRING_SOON' | 'SUSPENDED';
  daysRemaining: number;
  expiresAt: string | null;
  amountDueInr: number;
}

export interface CustomerChildPlan {
  childId: string;
  childName: string;
  childCode: string;
  pickupZone: string;
  subscriptionId: string | null;
  status: string;
  source: string | null;
  daysRemaining: number;
  expiresAt: string | null;
}

export interface Customer360Record {
  parentUserId: string;
  membershipId: string;
  displayName: string;
  membershipStatus: string;
  joinedAt: string;
  totalChildren: number;
  activeSubscriptions: number;
  paymentRequiredChildren: number;
  totalPaidInr: number;
  paidTransactionsCount: number;
  referralPoints: number;
  lastPaidAt: string | null;
  billingHealth: 'GOOD_STANDING' | 'EXPIRING_SOON' | 'ACTION_REQUIRED' | 'NO_PLAN';
  children: CustomerChildPlan[];
}

export interface AdminSubscriptionRecord {
  id: string;
  childId: string;
  childName: string;
  childCode: string;
  parentUserId: string;
  parentName: string;
  planCode: string;
  amountInr: number;
  source: string;
  status: string;
  daysRemaining: number;
  startedAt: string;
  expiresAt: string;
}

export interface AdminPaymentTransactionRecord {
  id: string;
  childId: string;
  childName: string;
  parentUserId: string;
  parentName: string;
  provider: string;
  amountInr: number;
  status: string;
  receipt: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  referralPointsUsed: number;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminPaymentsMonitorResponse {
  summary: {
    totalSubscriptions: number;
    activeCount: number;
    expiringSoonCount: number;
    expiredCount: number;
    unsubscribedCount: number;
    paymentRequiredCount: number;
    referralFreeCount: number;
    mrrInr: number;
    totalRevenueInr: number;
    paidTransactionsCount: number;
    failedTransactionsCount: number;
    refundedTransactionsCount: number;
    totalCustomersCount: number;
    payingCustomersCount: number;
  };
  paymentRequired: PaymentRequiredRecord[];
  customers: Customer360Record[];
  subscriptions: AdminSubscriptionRecord[];
  recentPayments: AdminPaymentTransactionRecord[];
}

export const paymentsApi = {
  getMonitor(accessToken: string) {
    return apiRequest<AdminPaymentsMonitorResponse>(
      '/admin/subscriptions/monitor',
      {},
      accessToken,
    );
  },
  activateManual(
    accessToken: string,
    payload: {
      childId: string;
      parentUserId?: string;
      months?: number;
      source?: 'ADMIN_MANUAL' | 'CASH' | 'UPI_MANUAL' | 'COMPLIMENTARY';
      referenceNumber?: string;
      note?: string;
    },
  ) {
    return apiRequest<{
      subscriptionId: string;
      transactionId: string;
      receipt: string;
      amountInr: number;
      expiresAt: string;
      status: string;
    }>(
      '/admin/subscriptions/activate-manual',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  sendReminder(
    accessToken: string,
    payload: {
      parentUserId?: string;
      childCode?: string;
      sendToAllDue?: boolean;
    },
  ) {
    return apiRequest<{ sentCount: number }>(
      '/admin/subscriptions/send-reminder',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  updateSubscriptionStatus(
    accessToken: string,
    subscriptionId: string,
    payload: {
      status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
      reason?: string;
    },
  ) {
    return apiRequest<{ id: string; status: string; expiresAt: string }>(
      `/admin/subscriptions/${subscriptionId}/status`,
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  refundPayment(
    accessToken: string,
    paymentId: string,
    payload: { reason: string; revokeSubscription?: boolean },
  ) {
    return apiRequest<{
      id: string;
      status: string;
      failureReason: string | null;
    }>(
      `/admin/payments/${paymentId}/refund`,
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
};

export type CampaignAudience = 'PARENTS' | 'DRIVERS' | 'BOTH';
export type CampaignSegment =
  | 'ALL'
  | 'ACTIVE_SUBSCRIPTION'
  | 'PAYMENT_REQUIRED'
  | 'BY_ZONE'
  | 'APPROVED_ONLY'
  | 'PENDING_VERIFICATION'
  | 'ACTIVE_ON_ROUTE';
export type CampaignDeliveryMode = 'SEND_NOW' | 'SCHEDULE' | 'DRAFT';

export interface PushCampaignRecord {
  id: string;
  organizationId: string;
  name: string;
  audience: CampaignAudience;
  segment: CampaignSegment;
  zone: string | null;
  routeId: string | null;
  title: string;
  body: string;
  priority: 'NORMAL' | 'HIGH';
  deepLink: string;
  status: 'DRAFT' | 'SCHEDULED' | 'SENT' | 'CANCELLED';
  scheduledAt: string | null;
  sentAt: string | null;
  recipientCount: number;
  deliveredCount: number;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCampaignsResponse {
  summary: {
    totalCampaigns: number;
    sentCount: number;
    scheduledCount: number;
    draftCount: number;
    totalNotificationsDelivered: number;
    registeredDevicesCount: number;
    parentAudienceCount: number;
    driverAudienceCount: number;
  };
  filterOptions: {
    zones: string[];
    routes: Array<{ id: string; code: string; name: string }>;
  };
  campaigns: PushCampaignRecord[];
}

export const campaignsApi = {
  list(accessToken: string) {
    return apiRequest<AdminCampaignsResponse>(
      '/admin/campaigns',
      {},
      accessToken,
    );
  },
  estimate(
    accessToken: string,
    payload: {
      audience: CampaignAudience;
      segment?: CampaignSegment;
      zone?: string;
      routeId?: string;
    },
  ) {
    return apiRequest<{
      recipientCount: number;
      registeredDeviceCount: number;
      sampleRecipients: string[];
    }>(
      '/admin/campaigns/estimate',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  create(
    accessToken: string,
    payload: {
      name: string;
      audience: CampaignAudience;
      segment?: CampaignSegment;
      zone?: string;
      routeId?: string;
      title: string;
      body: string;
      priority?: 'NORMAL' | 'HIGH';
      deepLink?: string;
      deliveryMode?: CampaignDeliveryMode;
      scheduledAt?: string;
    },
  ) {
    return apiRequest<PushCampaignRecord>(
      '/admin/campaigns',
      { method: 'POST', body: JSON.stringify(payload) },
      accessToken,
    );
  },
  sendNow(accessToken: string, campaignId: string) {
    return apiRequest<PushCampaignRecord>(
      `/admin/campaigns/${campaignId}/send`,
      { method: 'POST' },
      accessToken,
    );
  },
  cancel(accessToken: string, campaignId: string) {
    return apiRequest<PushCampaignRecord>(
      `/admin/campaigns/${campaignId}/cancel`,
      { method: 'POST' },
      accessToken,
    );
  },
};
