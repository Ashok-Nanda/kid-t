-- CreateEnum
CREATE TYPE "ConfirmationRequestStatus" AS ENUM ('PENDING', 'CONFIRMED', 'DECLINED', 'EXPIRED');

-- CreateTable
CREATE TABLE "manual_confirmation_requests" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "rideId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "parentUserId" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "eventType" "PickupDropEventType" NOT NULL,
    "stopName" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "status" "ConfirmationRequestStatus" NOT NULL DEFAULT 'PENDING',
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "manual_confirmation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "manual_confirmation_requests_organizationId_parentUserId_st_idx" ON "manual_confirmation_requests"("organizationId", "parentUserId", "status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "manual_confirmation_requests_organizationId_rideId_status_idx" ON "manual_confirmation_requests"("organizationId", "rideId", "status");

-- AddForeignKey
ALTER TABLE "manual_confirmation_requests" ADD CONSTRAINT "manual_confirmation_requests_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_confirmation_requests" ADD CONSTRAINT "manual_confirmation_requests_rideId_fkey" FOREIGN KEY ("rideId") REFERENCES "recurring_rides"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_confirmation_requests" ADD CONSTRAINT "manual_confirmation_requests_childId_fkey" FOREIGN KEY ("childId") REFERENCES "children"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_confirmation_requests" ADD CONSTRAINT "manual_confirmation_requests_parentUserId_fkey" FOREIGN KEY ("parentUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_confirmation_requests" ADD CONSTRAINT "manual_confirmation_requests_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "drivers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
