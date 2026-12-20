-- Kid T — Slot 3 Core Transport Operations Migration

CREATE TYPE "GuardianLinkStatus" AS ENUM ('PENDING', 'VERIFIED', 'REVOKED');
CREATE TYPE "DriverVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'SUSPENDED');
CREATE TYPE "VehicleStatus" AS ENUM ('PENDING', 'APPROVED', 'SUSPENDED', 'RETIRED');
CREATE TYPE "JourneyStatus" AS ENUM ('PLANNED', 'PUBLISHED', 'ACTIVE', 'COMPLETED', 'CANCELLED');

CREATE TABLE "children" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "displayCode" TEXT NOT NULL,
  "fullNameEncrypted" TEXT NOT NULL,
  "gradeOrGroup" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "children_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "children_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "children_organizationId_displayCode_key" ON "children"("organizationId", "displayCode");
CREATE INDEX "children_organizationId_isActive_idx" ON "children"("organizationId", "isActive");

CREATE TABLE "guardian_children" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "guardianUserId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "relationship" TEXT NOT NULL,
  "status" "GuardianLinkStatus" NOT NULL DEFAULT 'PENDING',
  "proofReference" TEXT,
  "verifiedByUserId" TEXT,
  "verifiedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "guardian_children_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "guardian_children_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "guardian_children_guardianUserId_fkey" FOREIGN KEY ("guardianUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "guardian_children_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "guardian_children_verifiedByUserId_fkey" FOREIGN KEY ("verifiedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "guardian_children_organizationId_guardianUserId_childId_key" ON "guardian_children"("organizationId", "guardianUserId", "childId");
CREATE INDEX "guardian_children_organizationId_childId_status_idx" ON "guardian_children"("organizationId", "childId", "status");

CREATE TABLE "drivers" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "licenseNumberEncrypted" TEXT NOT NULL,
  "verificationStatus" "DriverVerificationStatus" NOT NULL DEFAULT 'PENDING',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "drivers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "drivers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "drivers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "drivers_organizationId_userId_key" ON "drivers"("organizationId", "userId");
CREATE INDEX "drivers_organizationId_verificationStatus_idx" ON "drivers"("organizationId", "verificationStatus");

CREATE TABLE "driver_verifications" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "evidenceObjectKey" TEXT NOT NULL,
  "status" "DriverVerificationStatus" NOT NULL DEFAULT 'PENDING',
  "reviewerUserId" TEXT,
  "reviewNotes" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "driver_verifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "driver_verifications_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_verifications_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_verifications_reviewerUserId_fkey" FOREIGN KEY ("reviewerUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "driver_verifications_organizationId_driverId_status_idx" ON "driver_verifications"("organizationId", "driverId", "status");

CREATE TABLE "vehicles" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "registrationNumber" TEXT NOT NULL,
  "capacity" INTEGER NOT NULL,
  "status" "VehicleStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vehicles_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "vehicles_organizationId_registrationNumber_key" ON "vehicles"("organizationId", "registrationNumber");
CREATE INDEX "vehicles_organizationId_status_idx" ON "vehicles"("organizationId", "status");

CREATE TABLE "routes" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "routes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "routes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "routes_organizationId_code_key" ON "routes"("organizationId", "code");

CREATE TABLE "route_stops" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "sequence" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "route_stops_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "route_stops_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "route_stops_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "route_stops_routeId_sequence_key" ON "route_stops"("routeId", "sequence");
CREATE INDEX "route_stops_organizationId_routeId_idx" ON "route_stops"("organizationId", "routeId");

CREATE TABLE "schedules" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "daysOfWeek" TEXT[] NOT NULL,
  "departureTimeUtc" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "schedules_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "schedules_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "schedules_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "schedules_organizationId_routeId_idx" ON "schedules"("organizationId", "routeId");

CREATE TABLE "journeys" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "scheduleId" TEXT,
  "driverId" TEXT NOT NULL,
  "vehicleId" TEXT NOT NULL,
  "serviceDate" TIMESTAMP(3) NOT NULL,
  "status" "JourneyStatus" NOT NULL DEFAULT 'PLANNED',
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "cancelledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "journeys_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "journeys_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "journeys_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journeys_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "schedules"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "journeys_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "journeys_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "journeys_organizationId_serviceDate_status_idx" ON "journeys"("organizationId", "serviceDate", "status");
CREATE INDEX "journeys_driverId_status_idx" ON "journeys"("driverId", "status");

CREATE TABLE "journey_passengers" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "journeyId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "pickupStopId" TEXT,
  "dropStopId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "journey_passengers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "journey_passengers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "journey_passengers_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "journey_passengers_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "journey_passengers_pickupStopId_fkey" FOREIGN KEY ("pickupStopId") REFERENCES "route_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "journey_passengers_dropStopId_fkey" FOREIGN KEY ("dropStopId") REFERENCES "route_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "journey_passengers_journeyId_childId_key" ON "journey_passengers"("journeyId", "childId");
CREATE INDEX "journey_passengers_organizationId_childId_idx" ON "journey_passengers"("organizationId", "childId");
