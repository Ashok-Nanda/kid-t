import type {
  AuthenticatedPrincipal,
  AuthTokenResponse,
} from '@kid-t/shared';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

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
  }>;
}

export interface VehicleRecord {
  id: string;
  registrationNumber: string;
  capacity: number;
  status: string;
}

export interface RouteRecord {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  stops: Array<{
    id: string;
    sequence: number;
    name: string;
    latitude: number;
    longitude: number;
  }>;
}

export interface JourneyRecord {
  id: string;
  serviceDate: string;
  status: string;
  route: { id: string; code: string; name: string };
  driver: {
    id: string;
    verificationStatus: string;
    user: { displayName: string };
  };
  vehicle: { id: string; registrationNumber: string; status: string };
  passengers: Array<{ childId: string }>;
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
    return apiRequest<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(organizationSlug ? { organizationSlug } : {}),
      }),
    });
  },
  logout(accessToken: string) {
    return apiRequest<{ revoked: true }>(
      '/auth/logout',
      { method: 'POST' },
      accessToken,
    );
  },
  me(accessToken: string) {
    return apiRequest<AuthenticatedPrincipal>('/auth/me', {}, accessToken);
  },
  getOrganization(accessToken: string) {
    return apiRequest<OrganizationSummary>(
      '/admin/organization',
      {},
      accessToken,
    );
  },
  listMembers(accessToken: string) {
    return apiRequest<OrganizationMember[]>('/admin/members', {}, accessToken);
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
  listDrivers(accessToken: string) {
    return apiRequest<DriverRecord[]>('/admin/drivers', {}, accessToken);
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
  approveVehicle(accessToken: string, vehicleId: string) {
    return apiRequest<VehicleRecord>(
      `/admin/vehicles/${vehicleId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status: 'APPROVED' }) },
      accessToken,
    );
  },
  listRoutes(accessToken: string) {
    return apiRequest<RouteRecord[]>('/admin/routes', {}, accessToken);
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
};
