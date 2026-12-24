-- CreateTable
CREATE TABLE "driver_trip_summaries" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "recurringRideId" TEXT,
    "routeName" TEXT NOT NULL,
    "direction" "RecurringRideDirection" NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "startedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "totalKids" INTEGER NOT NULL DEFAULT 0,
    "handledKids" INTEGER NOT NULL DEFAULT 0,
    "totalStops" INTEGER NOT NULL DEFAULT 0,
    "completedStops" INTEGER NOT NULL DEFAULT 0,
    "idScanCount" INTEGER NOT NULL DEFAULT 0,
    "manualConfirmCount" INTEGER NOT NULL DEFAULT 0,
    "studentSummaries" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "driver_trip_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "driver_trip_summaries_recurringRideId_key" ON "driver_trip_summaries"("recurringRideId");

-- CreateIndex
CREATE INDEX "driver_trip_summaries_organizationId_driverId_startedAt_idx" ON "driver_trip_summaries"("organizationId", "driverId", "startedAt" DESC);

-- AddForeignKey
ALTER TABLE "driver_trip_summaries" ADD CONSTRAINT "driver_trip_summaries_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_trip_summaries" ADD CONSTRAINT "driver_trip_summaries_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_trip_summaries" ADD CONSTRAINT "driver_trip_summaries_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_trip_summaries" ADD CONSTRAINT "driver_trip_summaries_recurringRideId_fkey" FOREIGN KEY ("recurringRideId") REFERENCES "recurring_rides"("id") ON DELETE SET NULL ON UPDATE CASCADE;
