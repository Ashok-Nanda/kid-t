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
  SUPPORT_AGENT: 'SUPPORT_AGENT',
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
  SUPPORT_READ: 'support:read',
  SUPPORT_MANAGE: 'support:manage',
  INCIDENT_MANAGE: 'incident:manage',
  DEVELOPER_READ: 'developer:read',
  DEVELOPER_MANAGE: 'developer:manage',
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
    Permission.SUPPORT_READ,
    Permission.SUPPORT_MANAGE,
    Permission.INCIDENT_MANAGE,
    Permission.DEVELOPER_READ,
    Permission.DEVELOPER_MANAGE,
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
    Permission.SUPPORT_READ,
    Permission.SUPPORT_MANAGE,
    Permission.INCIDENT_MANAGE,
    Permission.DEVELOPER_READ,
    Permission.DEVELOPER_MANAGE,
  ],
  [OrganizationRole.TRANSPORT_COORDINATOR]: [
    Permission.ORG_READ,
    Permission.USER_READ,
    Permission.CHILD_READ,
    Permission.VEHICLE_MANAGE,
    Permission.ROUTE_MANAGE,
    Permission.JOURNEY_MANAGE,
    Permission.SUPPORT_READ,
    Permission.INCIDENT_MANAGE,
  ],
  [OrganizationRole.SAFETY_REVIEWER]: [
    Permission.ORG_READ,
    Permission.AUDIT_READ,
    Permission.DRIVER_VERIFY,
    Permission.SUPPORT_READ,
    Permission.INCIDENT_MANAGE,
  ],
  [OrganizationRole.SUPPORT_AGENT]: [
    Permission.ORG_READ,
    Permission.USER_READ,
    Permission.CHILD_READ,
    Permission.SUPPORT_READ,
    Permission.SUPPORT_MANAGE,
    Permission.INCIDENT_MANAGE,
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

export const SupportTicketStatus = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  WAITING_ON_USER: 'WAITING_ON_USER',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;
export type SupportTicketStatus =
  (typeof SupportTicketStatus)[keyof typeof SupportTicketStatus];

export const SupportTicketPriority = {
  LOW: 'LOW',
  NORMAL: 'NORMAL',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;
export type SupportTicketPriority =
  (typeof SupportTicketPriority)[keyof typeof SupportTicketPriority];

export const SupportTicketCategory = {
  RIDE_DELAY: 'RIDE_DELAY',
  PICKUP_DROP_ISSUE: 'PICKUP_DROP_ISSUE',
  DRIVER_LINKING: 'DRIVER_LINKING',
  GPS_OR_TRACKING: 'GPS_OR_TRACKING',
  SUBSCRIPTION_BILLING: 'SUBSCRIPTION_BILLING',
  SAFETY_CONCERN: 'SAFETY_CONCERN',
  ACCOUNT_ACCESS: 'ACCOUNT_ACCESS',
  OTHER: 'OTHER',
} as const;
export type SupportTicketCategory =
  (typeof SupportTicketCategory)[keyof typeof SupportTicketCategory];

export const IntegrationCategory = {
  PAYMENT: 'PAYMENT',
  SMS: 'SMS',
  EMAIL: 'EMAIL',
  FIREBASE: 'FIREBASE',
  MAPS: 'MAPS',
  STORAGE: 'STORAGE',
  WEBHOOKS: 'WEBHOOKS',
  PLATFORM: 'PLATFORM',
} as const;
export type IntegrationCategory =
  (typeof IntegrationCategory)[keyof typeof IntegrationCategory];

export const IntegrationMode = {
  SANDBOX: 'SANDBOX',
  LIVE: 'LIVE',
} as const;
export type IntegrationMode =
  (typeof IntegrationMode)[keyof typeof IntegrationMode];

export const AuditAction = {
  AUTH_LOGIN_SUCCESS: 'auth.login.success',
  AUTH_LOGIN_FAILURE: 'auth.login.failure',
  AUTH_REFRESH_SUCCESS: 'auth.refresh.success',
  AUTH_REFRESH_REUSE_DETECTED: 'auth.refresh.reuse_detected',
  AUTH_LOGOUT: 'auth.logout',
  AUTH_REGISTER: 'auth.register',
  AUTH_PROFILE_UPDATED: 'auth.profile.updated',
  AUTH_2FA_ENABLED: 'auth.2fa.enabled',
  AUTH_2FA_DISABLED: 'auth.2fa.disabled',
  ADMIN_ORG_READ: 'admin.org.read',
  ADMIN_ORG_UPDATED: 'admin.org.updated',
  ADMIN_MEMBERS_READ: 'admin.members.read',
  ADMIN_MEMBER_CREATED: 'admin.member.created',
  ADMIN_MEMBER_UPDATED: 'admin.member.updated',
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
  SUPPORT_TICKET_CREATED: 'support_ticket.created',
  SUPPORT_TICKET_UPDATED: 'support_ticket.updated',
  SUPPORT_TICKET_REPLIED: 'support_ticket.replied',
  SUPPORT_LOOKUP_PERFORMED: 'support.lookup.performed',
  DEVELOPER_INTEGRATION_UPDATED: 'developer.integration.updated',
  DEVELOPER_INTEGRATION_TESTED: 'developer.integration.tested',
  ASSISTANT_QUERY_EXECUTED: 'assistant.query.executed',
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

export interface TwoFactorChallengeResponse {
  requiresTwoFactor: true;
  challengeToken: string;
  expiresInSeconds: number;
  user: {
    id: string;
    organizationId: string;
    role: OrganizationRole;
    displayName: string;
  };
}

export interface IntegrationTemplateItem {
  id: string;
  key: string;
  name: string;
  channel: IntegrationCategory;
  subject?: string;
  templateId?: string;
  body: string;
  enabled: boolean;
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

export type PanelKind = 'admin' | 'support';

export function getDefaultPanelForRole(role: OrganizationRole): PanelKind {
  if (
    role === OrganizationRole.SUPPORT_AGENT ||
    role === OrganizationRole.SAFETY_REVIEWER
  ) {
    return 'support';
  }
  return 'admin';
}

export function canAccessPanel(
  role: OrganizationRole,
  panel: PanelKind,
): boolean {
  if (
    role === OrganizationRole.PLATFORM_ADMIN ||
    role === OrganizationRole.ORG_ADMIN
  ) {
    return true;
  }
  if (panel === 'support') {
    return (
      role === OrganizationRole.SUPPORT_AGENT ||
      role === OrganizationRole.SAFETY_REVIEWER ||
      role === OrganizationRole.TRANSPORT_COORDINATOR
    );
  }
  return role === OrganizationRole.TRANSPORT_COORDINATOR;
}
