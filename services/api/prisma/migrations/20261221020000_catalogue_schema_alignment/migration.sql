-- Kid T — Single Grouped Migration: Database Schema Catalogue Alignment
-- Aligns existing tables & adds all 16 Section 3B tables from
-- docs/engineering/database-schema-catalogue.md (Parent + Child + Auto Driver only).
-- Uses properly quoted camelCase identifiers and guards PostGIS geography columns
-- so this migration succeeds on BOTH plain PostgreSQL 16 and Docker PostGIS.

-- ============================================================================
-- 1. Extend Existing Foundation & Transport Tables
-- ============================================================================

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "phoneBlindIndex" TEXT,
  ADD COLUMN IF NOT EXISTS "avatarObjectKey" TEXT,
  ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "users_phoneBlindIndex_key"
  ON "users"("phoneBlindIndex") WHERE "phoneBlindIndex" IS NOT NULL;

ALTER TABLE "children"
  ADD COLUMN IF NOT EXISTS "dateOfBirth" DATE,
  ADD COLUMN IF NOT EXISTS "photoObjectKey" TEXT,
  ADD COLUMN IF NOT EXISTS "studentCardStatus" TEXT NOT NULL DEFAULT 'NOT_ISSUED';

ALTER TABLE "drivers"
  ADD COLUMN IF NOT EXISTS "displayName" TEXT,
  ADD COLUMN IF NOT EXISTS "phoneEncrypted" TEXT,
  ADD COLUMN IF NOT EXISTS "phoneBlindIndex" TEXT,
  ADD COLUMN IF NOT EXISTS "profilePhotoObjectKey" TEXT,
  ADD COLUMN IF NOT EXISTS "availabilityStatus" TEXT NOT NULL DEFAULT 'OFFLINE';

CREATE UNIQUE INDEX IF NOT EXISTS "drivers_organizationId_phoneBlindIndex_key"
  ON "drivers"("organizationId", "phoneBlindIndex") WHERE "phoneBlindIndex" IS NOT NULL;

ALTER TABLE "vehicles"
  ADD COLUMN IF NOT EXISTS "driverId" TEXT,
  ADD COLUMN IF NOT EXISTS "vehicleType" TEXT NOT NULL DEFAULT 'AUTO_RICKSHAW',
  ADD COLUMN IF NOT EXISTS "make" TEXT,
  ADD COLUMN IF NOT EXISTS "model" TEXT,
  ADD COLUMN IF NOT EXISTS "color" TEXT,
  ADD COLUMN IF NOT EXISTS "registrationDocumentObjectKey" TEXT,
  ADD COLUMN IF NOT EXISTS "insuranceExpiry" DATE,
  ADD COLUMN IF NOT EXISTS "permitExpiry" DATE,
  ADD COLUMN IF NOT EXISTS "fitnessExpiry" DATE;

CREATE INDEX IF NOT EXISTS "vehicles_driverId_status_idx"
  ON "vehicles"("driverId", "status");

ALTER TABLE "route_stops"
  ADD COLUMN IF NOT EXISTS "stopType" TEXT NOT NULL DEFAULT 'PICKUP_DROP',
  ADD COLUMN IF NOT EXISTS "estimatedArrivalOffsetMinutes" INTEGER,
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "journeys"
  ADD COLUMN IF NOT EXISTS "direction" TEXT NOT NULL DEFAULT 'MORNING',
  ADD COLUMN IF NOT EXISTS "startedByUserId" TEXT,
  ADD COLUMN IF NOT EXISTS "lastLocationAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "serviceTimezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata';

ALTER TABLE "location_samples"
  ADD COLUMN IF NOT EXISTS "speedKmh" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "headingDegrees" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'GPS';

ALTER TABLE "pickup_drop_events"
  ADD COLUMN IF NOT EXISTS "verificationMethod" TEXT,
  ADD COLUMN IF NOT EXISTS "verificationResult" TEXT NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "photoObjectKey" TEXT;

CREATE INDEX IF NOT EXISTS "pickup_drop_events_childId_createdAt_idx"
  ON "pickup_drop_events"("childId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "device_tokens_userId_isActive_idx"
  ON "device_tokens"("userId", "isActive");

-- ============================================================================
-- 2. New Section 3B Catalogue Tables
-- ============================================================================

-- 2.1 Parent profiles (separate from shared auth identity)
CREATE TABLE IF NOT EXISTS "parent_profiles" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "fullNameEncrypted" TEXT NOT NULL,
  "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "parent_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "parent_profiles_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "parent_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "parent_profiles_userId_key" ON "parent_profiles"("userId");
CREATE INDEX IF NOT EXISTS "parent_profiles_organizationId_createdAt_idx" ON "parent_profiles"("organizationId", "createdAt" DESC);

-- 2.2 Saved pickup/home/drop addresses
CREATE TABLE IF NOT EXISTS "addresses" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "ownerUserId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "addressEncrypted" TEXT NOT NULL,
  "landmarkEncrypted" TEXT,
  "latitude" DOUBLE PRECISION NOT NULL CHECK ("latitude" BETWEEN -90 AND 90),
  "longitude" DOUBLE PRECISION NOT NULL CHECK ("longitude" BETWEEN -180 AND 180),
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "addresses_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "addresses_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "addresses_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "addresses_ownerUserId_isActive_idx" ON "addresses"("ownerUserId", "isActive");
CREATE UNIQUE INDEX IF NOT EXISTS "addresses_one_default_per_owner_idx"
  ON "addresses"("ownerUserId") WHERE "isDefault" = true AND "isActive" = true;

-- 2.3 Parent <-> Regular Auto Driver connection
CREATE TABLE IF NOT EXISTS "parent_driver_links" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "parentUserId" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING'
    CHECK ("status" IN ('PENDING','ACCEPTED','REJECTED','REVOKED','SUSPENDED')),
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "respondedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "parent_driver_links_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "parent_driver_links_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "parent_driver_links_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "parent_driver_links_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "parent_driver_links_parentUserId_driverId_key" ON "parent_driver_links"("parentUserId", "driverId");
CREATE INDEX IF NOT EXISTS "parent_driver_links_driverId_status_idx" ON "parent_driver_links"("driverId", "status");
CREATE INDEX IF NOT EXISTS "parent_driver_links_parentUserId_status_idx" ON "parent_driver_links"("parentUserId", "status");

-- 2.4 Accepted child roster under a regular Auto Driver
CREATE TABLE IF NOT EXISTS "driver_child_assignments" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "parentUserId" TEXT NOT NULL,
  "parentDriverLinkId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING'
    CHECK ("status" IN ('PENDING','ACCEPTED','REJECTED','PAUSED','ENDED')),
  "acceptedAt" TIMESTAMP(3),
  "endedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "driver_child_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "driver_child_assignments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "driver_child_assignments_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "driver_child_assignments_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "driver_child_assignments_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "driver_child_assignments_parentDriverLinkId_fkey" FOREIGN KEY ("parentDriverLinkId") REFERENCES "parent_driver_links"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "driver_child_assignments_driverId_childId_key" ON "driver_child_assignments"("driverId", "childId");
CREATE INDEX IF NOT EXISTS "driver_child_assignments_driverId_status_idx" ON "driver_child_assignments"("driverId", "status");
CREATE INDEX IF NOT EXISTS "driver_child_assignments_parentUserId_status_idx" ON "driver_child_assignments"("parentUserId", "status");
CREATE INDEX IF NOT EXISTS "driver_child_assignments_childId_status_idx" ON "driver_child_assignments"("childId", "status");

-- 2.5 Student ID QR cards (opaque token hash only)
CREATE TABLE IF NOT EXISTS "student_id_cards" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK ("status" IN ('ACTIVE','REVOKED','EXPIRED')),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "student_id_cards_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "student_id_cards_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "student_id_cards_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "student_id_cards_tokenHash_key" ON "student_id_cards"("tokenHash");
CREATE INDEX IF NOT EXISTS "student_id_cards_childId_status_idx" ON "student_id_cards"("childId", "status");

-- 2.6 Recurring route schedules (MORNING / RETURN)
CREATE TABLE IF NOT EXISTS "route_schedules" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "direction" TEXT NOT NULL CHECK ("direction" IN ('MORNING','RETURN')),
  "daysOfWeek" SMALLINT[] NOT NULL,
  "departureLocalTime" TEXT NOT NULL,
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  "validFrom" DATE NOT NULL,
  "validUntil" DATE,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('DRAFT','ACTIVE','PAUSED','ENDED')),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "route_schedules_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "route_schedules_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "route_schedules_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "route_schedules_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "route_schedules_driverId_status_direction_idx" ON "route_schedules"("driverId", "status", "direction");
CREATE INDEX IF NOT EXISTS "route_schedules_status_validFrom_validUntil_idx" ON "route_schedules"("status", "validFrom", "validUntil");

-- 2.7 Parent-assigned child pickup/drop stops on a driver's route
CREATE TABLE IF NOT EXISTS "child_route_assignments" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "driverChildAssignmentId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "pickupStopId" TEXT NOT NULL,
  "dropStopId" TEXT NOT NULL,
  "direction" TEXT NOT NULL CHECK ("direction" IN ('MORNING','RETURN')),
  "validFrom" DATE NOT NULL,
  "validUntil" DATE,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE','PAUSED','ENDED')),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "child_route_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "child_route_assignments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "child_route_assignments_driverChildAssignmentId_fkey" FOREIGN KEY ("driverChildAssignmentId") REFERENCES "driver_child_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "child_route_assignments_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "child_route_assignments_pickupStopId_fkey" FOREIGN KEY ("pickupStopId") REFERENCES "route_stops"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "child_route_assignments_dropStopId_fkey" FOREIGN KEY ("dropStopId") REFERENCES "route_stops"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "child_route_assignments_unique_key"
  ON "child_route_assignments"("driverChildAssignmentId", "direction", "validFrom");
CREATE INDEX IF NOT EXISTS "child_route_assignments_routeId_status_idx" ON "child_route_assignments"("routeId", "status");
CREATE INDEX IF NOT EXISTS "child_route_assignments_pickupStopId_status_idx" ON "child_route_assignments"("pickupStopId", "status");

-- 2.8 Daily generated journey runs
CREATE TABLE IF NOT EXISTS "daily_journey_runs" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "routeScheduleId" TEXT NOT NULL,
  "journeyId" TEXT NOT NULL,
  "serviceDate" DATE NOT NULL,
  "direction" TEXT NOT NULL CHECK ("direction" IN ('MORNING','RETURN')),
  "status" TEXT NOT NULL DEFAULT 'PLANNED'
    CHECK ("status" IN ('PLANNED','STARTED','COMPLETED','CANCELLED','INTERRUPTED')),
  "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "daily_journey_runs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "daily_journey_runs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "daily_journey_runs_routeScheduleId_fkey" FOREIGN KEY ("routeScheduleId") REFERENCES "route_schedules"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "daily_journey_runs_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "daily_journey_runs_journeyId_key" ON "daily_journey_runs"("journeyId");
CREATE UNIQUE INDEX IF NOT EXISTS "daily_journey_runs_routeScheduleId_serviceDate_key" ON "daily_journey_runs"("routeScheduleId", "serviceDate");
CREATE INDEX IF NOT EXISTS "daily_journey_runs_organizationId_serviceDate_status_idx" ON "daily_journey_runs"("organizationId", "serviceDate", "status");

-- 2.9 Per-child stop execution & 2-minute countdown
CREATE TABLE IF NOT EXISTS "journey_child_stops" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "journeyId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "childRouteAssignmentId" TEXT NOT NULL,
  "pickupStopId" TEXT NOT NULL,
  "dropStopId" TEXT NOT NULL,
  "approachAlertSentAt" TIMESTAMP(3),
  "countdownStartedAt" TIMESTAMP(3),
  "pickupAt" TIMESTAMP(3),
  "dropAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'WAITING'
    CHECK ("status" IN ('WAITING','APPROACHING','PICKED_UP','DROPPED_OFF','ABSENT','SKIPPED','EXCEPTION')),
  CONSTRAINT "journey_child_stops_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "journey_child_stops_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journey_child_stops_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "journey_child_stops_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journey_child_stops_childRouteAssignmentId_fkey" FOREIGN KEY ("childRouteAssignmentId") REFERENCES "child_route_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journey_child_stops_pickupStopId_fkey" FOREIGN KEY ("pickupStopId") REFERENCES "route_stops"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journey_child_stops_dropStopId_fkey" FOREIGN KEY ("dropStopId") REFERENCES "route_stops"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "journey_child_stops_journeyId_childId_key" ON "journey_child_stops"("journeyId", "childId");
CREATE INDEX IF NOT EXISTS "journey_child_stops_journeyId_status_idx" ON "journey_child_stops"("journeyId", "status");
CREATE INDEX IF NOT EXISTS "journey_child_stops_childId_pickupAt_idx" ON "journey_child_stops"("childId", "pickupAt" DESC);

-- 2.10 Append-only journey timeline events
CREATE TABLE IF NOT EXISTS "journey_events" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "journeyId" TEXT NOT NULL,
  "childId" TEXT,
  "actorUserId" TEXT,
  "eventType" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "payload" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "occurredAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "journey_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "journey_events_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journey_events_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "journey_events_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journey_events_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "journey_events_journeyId_idempotencyKey_key" ON "journey_events"("journeyId", "idempotencyKey");
CREATE INDEX IF NOT EXISTS "journey_events_journeyId_occurredAt_idx" ON "journey_events"("journeyId", "occurredAt" DESC);
CREATE INDEX IF NOT EXISTS "journey_events_childId_occurredAt_idx" ON "journey_events"("childId", "occurredAt" DESC);

-- 2.11 Notification delivery attempts
CREATE TABLE IF NOT EXISTS "notification_deliveries" (
  "id" TEXT NOT NULL,
  "notificationId" TEXT NOT NULL,
  "channel" TEXT NOT NULL CHECK ("channel" IN ('PUSH','IN_APP','SMS','EMAIL')),
  "status" TEXT NOT NULL DEFAULT 'PENDING'
    CHECK ("status" IN ('PENDING','SENT','DELIVERED','FAILED','CANCELLED')),
  "providerMessageId" TEXT,
  "attemptCount" INTEGER NOT NULL DEFAULT 0 CHECK ("attemptCount" >= 0),
  "lastErrorCode" TEXT,
  "nextAttemptAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "deliveredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_deliveries_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "notification_deliveries_status_nextAttemptAt_idx" ON "notification_deliveries"("status", "nextAttemptAt");
CREATE INDEX IF NOT EXISTS "notification_deliveries_notificationId_idx" ON "notification_deliveries"("notificationId");

-- 2.12 OTP challenges (hashed verifier only)
CREATE TABLE IF NOT EXISTS "otp_challenges" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "purpose" TEXT NOT NULL CHECK ("purpose" IN ('REGISTER','LOGIN','PHONE_CHANGE','ACCOUNT_RECOVERY')),
  "channel" TEXT NOT NULL CHECK ("channel" IN ('SMS','EMAIL')),
  "destinationBlindIndex" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "attemptCount" INTEGER NOT NULL DEFAULT 0 CHECK ("attemptCount" >= 0),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "otp_challenges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "otp_challenges_destinationBlindIndex_expiresAt_idx" ON "otp_challenges"("destinationBlindIndex", "expiresAt" DESC);
CREATE INDEX IF NOT EXISTS "otp_challenges_userId_createdAt_idx" ON "otp_challenges"("userId", "createdAt" DESC);

-- 2.13 Referral codes, referral extensions & immutable reward points ledger
CREATE TABLE IF NOT EXISTS "referral_codes" (
  "id" TEXT NOT NULL,
  "ownerUserId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE','DISABLED')),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "referral_codes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "referral_codes_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "referral_codes_ownerUserId_key" ON "referral_codes"("ownerUserId");
CREATE UNIQUE INDEX IF NOT EXISTS "referral_codes_code_key" ON "referral_codes"("code");

ALTER TABLE "referrals"
  ADD COLUMN IF NOT EXISTS "referredUserId" TEXT,
  ADD COLUMN IF NOT EXISTS "referralCodeId" TEXT,
  ADD COLUMN IF NOT EXISTS "qualifiedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "referrals_referredUserId_key"
  ON "referrals"("referredUserId") WHERE "referredUserId" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "reward_points_ledger" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "referralId" TEXT,
  "entryType" TEXT NOT NULL CHECK ("entryType" IN ('CREDIT','DEBIT','REVERSAL','EXPIRY')),
  "points" INTEGER NOT NULL CHECK ("points" > 0),
  "reason" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reward_points_ledger_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reward_points_ledger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "reward_points_ledger_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "referrals"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "reward_points_ledger_idempotencyKey_key" ON "reward_points_ledger"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "reward_points_ledger_userId_createdAt_idx" ON "reward_points_ledger"("userId", "createdAt" DESC);

-- 2.14 Support tickets & private messages
CREATE TABLE IF NOT EXISTS "support_tickets" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "createdByUserId" TEXT NOT NULL,
  "assignedToUserId" TEXT,
  "journeyId" TEXT,
  "category" TEXT NOT NULL,
  "priority" TEXT NOT NULL DEFAULT 'NORMAL' CHECK ("priority" IN ('LOW','NORMAL','HIGH','URGENT')),
  "status" TEXT NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN','IN_PROGRESS','WAITING_FOR_USER','RESOLVED','CLOSED')),
  "subject" TEXT NOT NULL,
  "descriptionEncrypted" TEXT NOT NULL,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "support_tickets_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "support_tickets_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "support_tickets_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "support_tickets_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "support_tickets_organizationId_status_createdAt_idx" ON "support_tickets"("organizationId", "status", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "support_tickets_createdByUserId_createdAt_idx" ON "support_tickets"("createdByUserId", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "support_ticket_messages" (
  "id" TEXT NOT NULL,
  "ticketId" TEXT NOT NULL,
  "senderUserId" TEXT NOT NULL,
  "messageEncrypted" TEXT NOT NULL,
  "attachmentObjectKey" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "support_ticket_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "support_ticket_messages_senderUserId_fkey" FOREIGN KEY ("senderUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "support_ticket_messages_ticketId_createdAt_idx" ON "support_ticket_messages"("ticketId", "createdAt");

-- ============================================================================
-- 3. PostGIS Geography Columns & GiST Indexes (Enabled Automatically When Available)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') THEN
    EXECUTE 'ALTER TABLE "route_stops" ADD COLUMN IF NOT EXISTS "location" geography(Point, 4326)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS "route_stops_location_gix" ON "route_stops" USING GIST ("location")';
    EXECUTE 'ALTER TABLE "location_samples" ADD COLUMN IF NOT EXISTS "location" geography(Point, 4326)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS "location_samples_location_gix" ON "location_samples" USING GIST ("location")';
    EXECUTE 'ALTER TABLE "pickup_drop_events" ADD COLUMN IF NOT EXISTS "location" geography(Point, 4326)';
    EXECUTE 'ALTER TABLE "addresses" ADD COLUMN IF NOT EXISTS "location" geography(Point, 4326)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS "addresses_location_gix" ON "addresses" USING GIST ("location")';
  END IF;
END
$$;
