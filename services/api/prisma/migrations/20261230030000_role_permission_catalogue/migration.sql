-- Granular permission catalogue mapped to existing OrganizationRole values.
-- Authorization checks remain an API responsibility; do not trust client role/permission claims.

CREATE TABLE "permissions" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

CREATE TABLE "organization_role_permissions" (
  "id" TEXT NOT NULL,
  "role" "OrganizationRole" NOT NULL,
  "permissionId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organization_role_permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "organization_role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "organization_role_permissions_role_permissionId_key"
  ON "organization_role_permissions"("role", "permissionId");
CREATE INDEX "organization_role_permissions_role_idx"
  ON "organization_role_permissions"("role");

INSERT INTO "permissions" ("id", "code", "description", "updatedAt") VALUES
('perm_org_read', 'organization.read', 'View organization configuration', CURRENT_TIMESTAMP),
('perm_org_manage', 'organization.manage', 'Manage organization configuration', CURRENT_TIMESTAMP),
('perm_staff_read', 'staff.read', 'View organization staff memberships', CURRENT_TIMESTAMP),
('perm_staff_invite', 'staff.invite', 'Invite eligible organization staff', CURRENT_TIMESTAMP),
('perm_staff_manage', 'staff.manage', 'Change or revoke organization staff access', CURRENT_TIMESTAMP),
('perm_users_read', 'users.read', 'View user accounts within authorized scope', CURRENT_TIMESTAMP),
('perm_children_read', 'children.read', 'View child records within authorized scope', CURRENT_TIMESTAMP),
('perm_children_manage', 'children.manage', 'Manage child records and guardian links', CURRENT_TIMESTAMP),
('perm_drivers_read', 'drivers.read', 'View driver profiles within authorized scope', CURRENT_TIMESTAMP),
('perm_drivers_manage', 'drivers.manage', 'Manage driver profiles and availability', CURRENT_TIMESTAMP),
('perm_vehicles_manage', 'vehicles.manage', 'Manage vehicle records and compliance', CURRENT_TIMESTAMP),
('perm_routes_read', 'routes.read', 'View routes and route stops', CURRENT_TIMESTAMP),
('perm_routes_manage', 'routes.manage', 'Manage routes and route stops', CURRENT_TIMESTAMP),
('perm_journeys_read', 'journeys.read', 'View journeys and operational status', CURRENT_TIMESTAMP),
('perm_journeys_manage', 'journeys.manage', 'Plan and manage journeys', CURRENT_TIMESTAMP),
('perm_location_read', 'location.read', 'View location data for authorized journeys', CURRENT_TIMESTAMP),
('perm_verification_review', 'verification.review', 'Review driver and vehicle verification evidence', CURRENT_TIMESTAMP),
('perm_incidents_read', 'incidents.read', 'View incident records', CURRENT_TIMESTAMP),
('perm_incidents_manage', 'incidents.manage', 'Manage incident lifecycle and resolution', CURRENT_TIMESTAMP),
('perm_support_read', 'support.read', 'View support tickets', CURRENT_TIMESTAMP),
('perm_support_manage', 'support.manage', 'Manage support tickets and responses', CURRENT_TIMESTAMP),
('perm_payments_read', 'payments.read', 'View payment and subscription records', CURRENT_TIMESTAMP),
('perm_reports_read', 'reports.read', 'View operational reports', CURRENT_TIMESTAMP);

-- Organization administrator: full organization-level administration, not platform administration.
INSERT INTO "organization_role_permissions" ("id", "role", "permissionId")
SELECT 'orp_admin_' || p."id", 'ORG_ADMIN', p."id" FROM "permissions" p;

-- Transport coordinator: operational transport management, without staff or payment administration.
INSERT INTO "organization_role_permissions" ("id", "role", "permissionId")
SELECT 'orp_transport_' || p."id", 'TRANSPORT_COORDINATOR', p."id"
FROM "permissions" p
WHERE p."code" IN ('organization.read','children.read','drivers.read','drivers.manage',
'vehicles.manage','routes.read','routes.manage','journeys.read','journeys.manage',
'location.read','incidents.read','incidents.manage','reports.read');

-- Safety reviewer: verification and safety oversight only.
INSERT INTO "organization_role_permissions" ("id", "role", "permissionId")
SELECT 'orp_safety_' || p."id", 'SAFETY_REVIEWER', p."id"
FROM "permissions" p
WHERE p."code" IN ('organization.read','children.read','drivers.read','vehicles.manage',
'journeys.read','location.read','verification.review','incidents.read','incidents.manage','reports.read');

-- Support agent: limited read/support actions; no staff, route or payment mutation.
INSERT INTO "organization_role_permissions" ("id", "role", "permissionId")
SELECT 'orp_support_' || p."id", 'SUPPORT_AGENT', p."id"
FROM "permissions" p
WHERE p."code" IN ('organization.read','users.read','children.read','drivers.read',
'journeys.read','incidents.read','support.read','support.manage','payments.read');
