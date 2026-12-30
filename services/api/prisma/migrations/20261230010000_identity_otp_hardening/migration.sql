-- Harden the existing OTP challenge model and record identity verification method.
-- Additive compatibility migration. No OTP rows are deleted and no existing
-- identity is automatically marked verified.

CREATE TYPE "OtpChallengePurpose" AS ENUM (
  'REGISTER',
  'LOGIN',
  'EMAIL_VERIFY',
  'PHONE_VERIFY',
  'IDENTITY_LINK',
  'ACCOUNT_RECOVERY'
);

CREATE TYPE "OtpChannel" AS ENUM ('SMS', 'EMAIL');

CREATE TYPE "IdentityVerificationMethod" AS ENUM (
  'SMS_OTP',
  'EMAIL_OTP',
  'GOOGLE_OAUTH'
);

ALTER TABLE "user_identities"
  ADD COLUMN "verificationMethod" "IdentityVerificationMethod",
  ADD COLUMN "lastUsedAt" TIMESTAMP(3);

-- Replace the original CHECK-constrained text columns with typed enums.
ALTER TABLE "otp_challenges"
  DROP CONSTRAINT IF EXISTS "otp_challenges_purpose_check",
  DROP CONSTRAINT IF EXISTS "otp_challenges_channel_check";

ALTER TABLE "otp_challenges"
  ALTER COLUMN "purpose" TYPE "OtpChallengePurpose"
    USING "purpose"::"OtpChallengePurpose",
  ALTER COLUMN "channel" TYPE "OtpChannel"
    USING "channel"::"OtpChannel";

ALTER TABLE "otp_challenges"
  ADD COLUMN "supersededAt" TIMESTAMP(3),
  ADD COLUMN "lockedAt" TIMESTAMP(3),
  ADD COLUMN "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN "resendAvailableAt" TIMESTAMP(3),
  ADD COLUMN "requestIpHash" TEXT,
  ADD COLUMN "requestDeviceHash" TEXT;

ALTER TABLE "otp_challenges"
  ADD CONSTRAINT "otp_challenges_maxAttempts_positive"
    CHECK ("maxAttempts" > 0);

DROP INDEX IF EXISTS "otp_challenges_destinationBlindIndex_expiresAt_idx";

CREATE INDEX "otp_challenges_active_lookup_idx"
  ON "otp_challenges"(
    "destinationBlindIndex",
    "channel",
    "purpose",
    "expiresAt" DESC
  )
  WHERE "consumedAt" IS NULL
    AND "supersededAt" IS NULL
    AND "lockedAt" IS NULL;

CREATE INDEX "otp_challenges_userId_createdAt_idx"
  ON "otp_challenges"("userId", "createdAt" DESC);
