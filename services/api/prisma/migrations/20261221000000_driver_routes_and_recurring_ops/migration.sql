-- Kid T — Grouped Migration: Driver-Owned Routes, Geofence Stops & Recurring Auto Rides
-- Extends existing Slot 3 routes / route_stops tables and adds tables for one-time
-- parent-to-driver roster links, daily recurring rides, and ID card scan events.

CREATE TYPE "RosterLinkStatus" AS ENUM ('PENDING_DRIVER_ACCEPT', 'ACCEPTED', 'REVOKED');
CREATE TYPE "RecurringRideDirection" AS ENUM ('TO_DESTINATION', 'TO_HOME');
CREATE TYPE "RecurringRideStatus" AS ENUM ('ACTIVE', 'COMPLETED');

-- 1. Extend routes with driver ownership (nullable to preserve existing org routes)
ALTER TABLE "routes"
  ADD COLUMN "driverId" TEXT;

ALTER TABLE "routes"
  ADD CONSTRAINT "routes_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "drivers"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "routes_organizationId_driverId_idx" ON "routes"("organizationId", "driverId");

-- 2. Extend route_stops with 50m geofence radius & optional scheduled stop time
ALTER TABLE "route_stops"
  ADD COLUMN "geofenceRadiusMeters" DOUBLE PRECISION NOT NULL DEFAULT 50,
  ADD COLUMN "scheduledTime" TEXT;

-- 3. One-time Parent -> Driver link by Driver mobile number + assigned pickup/drop stops
CREATE TABLE "driver_roster_links" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "parentUserId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "studentIdCardCode" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "driverMobileNormalized" TEXT NOT NULL,
  "status" "RosterLinkStatus" NOT NULL DEFAULT 'PENDING_DRIVER_ACCEPT',
  "routeId" TEXT,
  "pickupStopId" TEXT,
  "dropStopId" TEXT,
  "acceptedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "driver_roster_links_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "driver_roster_links_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_roster_links_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_roster_links_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_roster_links_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_roster_links_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "driver_roster_links_pickupStopId_fkey" FOREIGN KEY ("pickupStopId") REFERENCES "route_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "driver_roster_links_dropStopId_fkey" FOREIGN KEY ("dropStopId") REFERENCES "route_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "driver_roster_links_organizationId_childId_driverId_key" ON "driver_roster_links"("organizationId", "childId", "driverId");
CREATE INDEX "driver_roster_links_organizationId_driverId_status_idx" ON "driver_roster_links"("organizationId", "driverId", "status");
CREATE INDEX "driver_roster_links_organizationId_routeId_idx" ON "driver_roster_links"("organizationId", "routeId");
CREATE INDEX "driver_roster_links_studentIdCardCode_idx" ON "driver_roster_links"("studentIdCardCode");

-- 4. Daily recurring auto ride sessions (zero per-ride booking or re-accept)
CREATE TABLE "recurring_rides" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "direction" "RecurringRideDirection" NOT NULL,
  "status" "RecurringRideStatus" NOT NULL DEFAULT 'ACTIVE',
  "latestLatitude" DOUBLE PRECISION,
  "latestLongitude" DOUBLE PRECISION,
  "latestSpeedKmh" DOUBLE PRECISION,
  "etaSecondsToNextStop" INTEGER,
  "countdownActive" BOOLEAN NOT NULL DEFAULT false,
  "latestLocationAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "recurring_rides_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "recurring_rides_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "recurring_rides_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "recurring_rides_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "recurring_rides_organizationId_driverId_status_idx" ON "recurring_rides"("organizationId", "driverId", "status");
CREATE INDEX "recurring_rides_organizationId_routeId_status_idx" ON "recurring_rides"("organizationId", "routeId", "status");

-- 5. Student ID card scan pickup/drop events recorded during recurring rides
CREATE TABLE "recurring_ride_events" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "rideId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "studentIdCardCode" TEXT NOT NULL,
  "eventType" "PickupDropEventType" NOT NULL,
  "locationLabel" TEXT NOT NULL,
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "recurring_ride_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "recurring_ride_events_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "recurring_ride_events_rideId_fkey" FOREIGN KEY ("rideId") REFERENCES "recurring_rides"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "recurring_ride_events_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "recurring_ride_events_organizationId_rideId_idx" ON "recurring_ride_events"("organizationId", "rideId");
CREATE INDEX "recurring_ride_events_organizationId_childId_recordedAt_idx" ON "recurring_ride_events"("organizationId", "childId", "recordedAt" DESC);
