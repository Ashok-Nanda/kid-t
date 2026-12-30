-- Organization-level driver coin eligibility setting and immutable assignment-time snapshot.
-- Existing assignments remain ineligible by default; new accepted assignments snapshot the current setting.

CREATE TABLE "driver_coin_settings" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "isEnabled" BOOLEAN NOT NULL DEFAULT false,
  "coinsPer30DayCycle" INTEGER NOT NULL DEFAULT 0,
  "coinValuePaise" INTEGER NOT NULL DEFAULT 1,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "driver_coin_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "driver_coin_settings_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "driver_coin_settings_coinsPer30DayCycle_check"
    CHECK ("coinsPer30DayCycle" >= 0),
  CONSTRAINT "driver_coin_settings_coinValuePaise_check"
    CHECK ("coinValuePaise" > 0),
  CONSTRAINT "driver_coin_settings_version_check"
    CHECK ("version" > 0)
);

CREATE UNIQUE INDEX "driver_coin_settings_organizationId_key"
  ON "driver_coin_settings"("organizationId");

ALTER TABLE "driver_child_assignments"
  ADD COLUMN "coinEarningEligible" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "coinEarningSettingsVersion" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "coinEarningEnabledAt" TIMESTAMP(3);

CREATE INDEX "driver_child_assignments_coinEarningEligible_idx"
  ON "driver_child_assignments"("organizationId", "coinEarningEligible");

CREATE TABLE "driver_coin_assignment_snapshots" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "driverChildAssignmentId" TEXT NOT NULL,
  "coinEarningEligible" BOOLEAN NOT NULL,
  "settingsVersion" INTEGER NOT NULL,
  "coinEarningEnabledAt" TIMESTAMP(3),
  "acceptedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "driver_coin_assignment_snapshots_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "driver_coin_assignment_snapshots_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "driver_coin_assignment_snapshots_driverChildAssignmentId_fkey"
    FOREIGN KEY ("driverChildAssignmentId") REFERENCES "driver_child_assignments"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "driver_coin_assignment_snapshots_org_assignment_accepted_idx"
  ON "driver_coin_assignment_snapshots"("organizationId", "driverChildAssignmentId", "acceptedAt");
