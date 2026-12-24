-- Add onboardType ('ID_SCAN' | 'LIST_CHECK') to recurring_ride_events for 7-day child timeline
ALTER TABLE "recurring_ride_events"
ADD COLUMN IF NOT EXISTS "onboardType" TEXT NOT NULL DEFAULT 'ID_SCAN';
