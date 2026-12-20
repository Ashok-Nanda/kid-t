/**
 * Kid T — Shared Domain Contracts (Slot 2 + Slot 3)
 *
 * Organization-scoped RBAC roles, permissions, transport domain enums,
 * audit actions, and API envelopes.
 */

export const OrganizationRole = {
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
  ORG_ADMIN: 'ORG_ADMIN',
  TRANSPORT_COORDINATOR: 'TRANSPORT_COORDINATOR',
  SAFETY_REVIEWER: 'SAFETY_REVIEWER',
  DRIVER: 'DRIVER',
  GUARDIAN: 'GUARDIAN',
} as const;

export type OrganizationRole =
  (typeof OrganizationRole)[keyof typeof OrganizationRole];

export const Permission = {
  ORG_READ: 'org:read',
  ORG_MANAGE: 'org:manage',
  USER_READ: 'user:read',
  USER_MANAGE: 'user:manage',
  AUDIT_READ: 'audit:read',
  CHILD_READ: 'child:read',
  CHILD_MANAGE: 'child:manage',
  GUARDIAN_MANAGE: 'guardian:manage',
  DRIVER_MANAGE: 'driver:manage',
  DRIVER_VERIFY: 'driver:verify',
  VEHICLE_MANAGE: 'vehicle:manage',
  ROUTE_MANAGE: 'route:manage',
  JOURNEY_MANAGE: 'journey:manage',
  JOURNEY_VIEW_ASSIGNED: 'journey:view_assigned',
  JOURNEY_VIEW_CHILD: 'journey:view_child',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const ROLE_PERMISSIONS: Record<OrganizationRole, readonly Permission[]> = {
  [OrganizationRole.PLATFORM_ADMIN]: [
    Permission.ORG_READ,
    Permission.ORG_MANAGE,
    Permission.USER_READ,
    Permission.USER_MANAGE,
    Permission.AUDIT_READ,
    Permission.CHILD_READ,
    Permission.CHILD_MANAGE,
    Permission.GUARDIAN_MANAGE,
    Permission.DRIVER_MANAGE,
    Permission.DRIVER_VERIFY,
    Permission.VEHICLE_MANAGE,
    Permission.ROUTE_MANAGE,
    Permission.JOURNEY_MANAGE,
  ],
  [OrganizationRole.ORG_ADMIN]: [
    Permission.ORG_READ,
    Permission.ORG_MANAGE,
    Permission.USER_READ,
    Permission.USER_MANAGE,
    Permission.AUDIT_READ,
    Permission.CHILD_READ,
    Permission.CHILD_MANAGE,
    Permission.GUARDIAN_MANAGE,
    Permission.DRIVER_MANAGE,
    Permission.DRIVER_VERIFY,
    Permission.VEHICLE_MANAGE,
    Permission.ROUTE_MANAGE,
    Permission.JOURNEY_MANAGE,
  ],
  [OrganizationRole.TRANSPORT_COORDINATOR]: [
    Permission.ORG_READ,
    Permission.USER_READ,
    Permission.CHILD_READ,
    Permission.VEHICLE_MANAGE,
    Permission.ROUTE_MANAGE,
    Permission.JOURNEY_MANAGE,
  ],
  [OrganizationRole.SAFETY_REVIEWER]: [
    Permission.ORG_READ,
    Permission.AUDIT_READ,
    Permission.DRIVER_VERIFY,
  ],
  [OrganizationRole.DRIVER]: [Permission.JOURNEY_VIEW_ASSIGNED],
  [OrganizationRole.GUARDIAN]: [Permission.JOURNEY_VIEW_CHILD],
};

export const GuardianLinkStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REVOKED: 'REVOKED',
} as const;
export type GuardianLinkStatus =
  (typeof GuardianLinkStatus)[keyof typeof GuardianLinkStatus];

export const DriverVerificationStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  SUSPENDED: 'SUSPENDED',
} as const;
export type DriverVerificationStatus =
  (typeof DriverVerificationStatus)[keyof typeof DriverVerificationStatus];

export const VehicleStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  SUSPENDED: 'SUSPENDED',
  RETIRED: 'RETIRED',
} as const;
export type VehicleStatus = (typeof VehicleStatus)[keyof typeof VehicleStatus];

export const JourneyStatus = {
  PLANNED: 'PLANNED',
  PUBLISHED: 'PUBLISHED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type JourneyStatus = (typeof JourneyStatus)[keyof typeof JourneyStatus];

export const PickupDropEventType = {
  PICKUP: 'PICKUP',
  DROP: 'DROP',
} as const;
export type PickupDropEventType =
  (typeof PickupDropEventType)[keyof typeof PickupDropEventType];

export const LocationFreshness = {
  LIVE: 'LIVE',
  STALE: 'STALE',
  UNAVAILABLE: 'UNAVAILABLE',
} as const;
export type LocationFreshness =
  (typeof LocationFreshness)[keyof typeof LocationFreshness];

export const IncidentCategory = {
  MISSED_PICKUP: 'MISSED_PICKUP',
  INCORRECT_DROP: 'INCORRECT_DROP',
  LATE_JOURNEY: 'LATE_JOURNEY',
  GPS_OUTAGE: 'GPS_OUTAGE',
  DISPUTED_EVENT: 'DISPUTED_EVENT',
  VEHICLE_BREAKDOWN: 'VEHICLE_BREAKDOWN',
  OTHER: 'OTHER',
} as const;
export type IncidentCategory =
  (typeof IncidentCategory)[keyof typeof IncidentCategory];

export const IncidentStatus = {
  OPEN: 'OPEN',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  RESOLVED: 'RESOLVED',
} as const;
export type IncidentStatus =
  (typeof IncidentStatus)[keyof typeof IncidentStatus];

export const AuditAction = {
  AUTH_LOGIN_SUCCESS: 'auth.login.success',
  AUTH_LOGIN_FAILURE: 'auth.login.failure',
  AUTH_REFRESH_SUCCESS: 'auth.refresh.success',
  AUTH_REFRESH_REUSE_DETECTED: 'auth.refresh.reuse_detected',
  AUTH_LOGOUT: 'auth.logout',
  AUTH_REGISTER: 'auth.register',
  ADMIN_ORG_READ: 'admin.org.read',
  ADMIN_MEMBERS_READ: 'admin.members.read',
  ADMIN_AUDIT_READ: 'admin.audit.read',
  CHILD_CREATED: 'child.created',
  CHILD_LIST_READ: 'child.list.read',
  GUARDIAN_LINK_CREATED: 'guardian_link.created',
  GUARDIAN_LINK_REVOKED: 'guardian_link.revoked',
  DRIVER_CREATED: 'driver.created',
  DRIVER_VERIFICATION_SUBMITTED: 'driver.verification.submitted',
  DRIVER_VERIFICATION_REVIEWED: 'driver.verification.reviewed',
  VEHICLE_CREATED: 'vehicle.created',
  VEHICLE_STATUS_UPDATED: 'vehicle.status.updated',
  ROUTE_CREATED: 'route.created',
  SCHEDULE_CREATED: 'schedule.created',
  JOURNEY_CREATED: 'journey.created',
  JOURNEY_PUBLISHED: 'journey.published',
  JOURNEY_STARTED: 'journey.started',
  JOURNEY_COMPLETED: 'journey.completed',
  JOURNEY_PICKUP_DROP_RECORDED: 'journey.pickup_drop.recorded',
  PARENT_JOURNEY_VIEWED: 'parent.journey.viewed',
  INCIDENT_REPORTED: 'incident.reported',
  INCIDENT_UPDATED: 'incident.updated',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export type AuditOutcome = 'SUCCESS' | 'DENIED' | 'FAILURE';

export interface AuthenticatedPrincipal {
  userId: string;
  organizationId: string;
  role: OrganizationRole;
  sessionId: string;
  permissions: readonly Permission[];
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: {
    id: string;
    organizationId: string;
    role: OrganizationRole;
    displayName: string;
  };
}

export interface ApiErrorEnvelope {
  statusCode: number;
  error: string;
  message: string;
  timestamp: string;
  path: string;
}

export function hasPermission(
  role: OrganizationRole,
  required: Permission,
): boolean {
  const perms = ROLE_PERMISSIONS[role];
  return perms ? perms.includes(required) : false;
}
