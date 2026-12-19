-- Kid T — Slot 4 Active Journey Location Samples & Idempotent Pickup/Drop Events

CREATE TYPE "PickupDropEventType" AS ENUM ('PICKUP', 'DROP');

CREATE TABLE "location_samples" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "journeyId" TEXT NOT NULL,
  "driverId" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "accuracyMeters" DOUBLE PRECISION,
  "recordedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "location_samples_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "location_samples_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "location_samples_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "location_samples_journeyId_recordedAt_idx" ON "location_samples"("journeyId", "recordedAt" DESC);
CREATE INDEX "location_samples_organizationId_createdAt_idx" ON "location_samples"("organizationId", "createdAt" DESC);

CREATE TABLE "pickup_drop_events" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "journeyId" TEXT NOT NULL,
  "childId" TEXT NOT NULL,
  "stopId" TEXT,
  "actorUserId" TEXT NOT NULL,
  "eventType" "PickupDropEventType" NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "notes" TEXT,
  "recordedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pickup_drop_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "pickup_drop_events_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "pickup_drop_events_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "pickup_drop_events_journeyId_idempotencyKey_key" ON "pickup_drop_events"("journeyId", "idempotencyKey");
CREATE INDEX "pickup_drop_events_organizationId_journeyId_childId_idx" ON "pickup_drop_events"("organizationId", "journeyId", "childId");
