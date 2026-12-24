-- Kid T — Grouped Migration: Parent Referrals & Direct Auto Rides
-- Replaces in-memory referral and direct-ride stores with durable PostgreSQL tables.

CREATE TYPE "ReferralStatus" AS ENUM ('WAITING_FOR_SUBSCRIPTION', 'SUBSCRIBED');

CREATE TYPE "DirectRideStatus" AS ENUM (
  'REQUESTED',
  'DRIVER_ASSIGNED',
  'EN_ROUTE_TO_PICKUP',
  'ARRIVED_AT_PICKUP',
  'IN_TRANSIT',
  'ARRIVED_AT_DROPOFF',
  'COMPLETED',
  'CANCELLED'
);

-- 1. Parent referrals (0 pts while waiting; +500 pts credited idempotently on subscription)
CREATE TABLE "referrals" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "referrerUserId" TEXT NOT NULL,
  "referredName" TEXT NOT NULL,
  "referredContactMasked" TEXT NOT NULL,
  "status" "ReferralStatus" NOT NULL DEFAULT 'WAITING_FOR_SUBSCRIPTION',
  "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
  "subscribedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "referrals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "referrals_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "referrals_referrerUserId_fkey" FOREIGN KEY ("referrerUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "referrals_organizationId_referrerUserId_createdAt_idx" ON "referrals"("organizationId", "referrerUserId", "createdAt" DESC);
CREATE INDEX "referrals_organizationId_status_idx" ON "referrals"("organizationId", "status");

-- 2. Direct parent <-> auto driver rides with 4-digit OTP safety gates & active-only GPS
CREATE TABLE "direct_rides" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "parentUserId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "childDisplayCode" TEXT NOT NULL,
  "pickupAddress" TEXT NOT NULL,
  "dropoffAddress" TEXT NOT NULL,
  "instructions" TEXT,
  "status" "DirectRideStatus" NOT NULL DEFAULT 'REQUESTED',
  "driverId" TEXT,
  "driverUserId" TEXT,
  "driverName" TEXT,
  "autoRegistration" TEXT,
  "pickupVerificationCode" TEXT NOT NULL,
  "handoverVerificationCode" TEXT NOT NULL,
  "failedPickupAttempts" INTEGER NOT NULL DEFAULT 0,
  "failedHandoverAttempts" INTEGER NOT NULL DEFAULT 0,
  "pickupConfirmedAt" TIMESTAMP(3),
  "handoverConfirmedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "declinedByDriverIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "latestLatitude" DOUBLE PRECISION,
  "latestLongitude" DOUBLE PRECISION,
  "latestAccuracyMeters" DOUBLE PRECISION,
  "latestLocationAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "direct_rides_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "direct_rides_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "direct_rides_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "direct_rides_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "direct_rides_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "direct_rides_organizationId_status_createdAt_idx" ON "direct_rides"("organizationId", "status", "createdAt" DESC);
CREATE INDEX "direct_rides_organizationId_parentUserId_createdAt_idx" ON "direct_rides"("organizationId", "parentUserId", "createdAt" DESC);
CREATE INDEX "direct_rides_organizationId_driverId_status_idx" ON "direct_rides"("organizationId", "driverId", "status");
