-- Kid T — Slot 5 Exception & Incident Escalation Migration

CREATE TYPE "IncidentCategory" AS ENUM (
  'MISSED_PICKUP',
  'INCORRECT_DROP',
  'LATE_JOURNEY',
  'GPS_OUTAGE',
  'DISPUTED_EVENT',
  'VEHICLE_BREAKDOWN',
  'OTHER'
);

CREATE TYPE "IncidentStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

CREATE TABLE "incidents" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "journeyId" TEXT,
  "reportedByUserId" TEXT NOT NULL,
  "category" "IncidentCategory" NOT NULL,
  "status" "IncidentStatus" NOT NULL DEFAULT 'OPEN',
  "summary" TEXT NOT NULL,
  "resolutionNotes" TEXT,
  "resolvedByUserId" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "incidents_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "incidents_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "incidents_journeyId_fkey" FOREIGN KEY ("journeyId") REFERENCES "journeys"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "incidents_organizationId_status_createdAt_idx" ON "incidents"("organizationId", "status", "createdAt" DESC);
