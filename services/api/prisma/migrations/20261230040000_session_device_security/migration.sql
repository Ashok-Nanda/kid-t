-- Additive session and device-token security metadata.
-- Existing refresh-token hashes and legacy push-token column are retained for compatibility.

ALTER TABLE "sessions"
  ADD COLUMN "revokeReason" TEXT,
  ADD COLUMN "deviceId" TEXT,
  ADD COLUMN "deviceName" TEXT,
  ADD COLUMN "platform" TEXT,
  ADD COLUMN "ipAddressHash" TEXT,
  ADD COLUMN "userAgentHash" TEXT,
  ADD COLUMN "lastSeenAt" TIMESTAMP(3);

ALTER TABLE "device_tokens"
  ADD COLUMN "tokenHash" TEXT,
  ADD COLUMN "tokenEncrypted" TEXT,
  ADD COLUMN "deviceId" TEXT,
  ADD COLUMN "lastSeenAt" TIMESTAMP(3),
  ADD COLUMN "revokedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "device_tokens_tokenHash_key"
  ON "device_tokens"("tokenHash");

CREATE INDEX "sessions_userId_revokedAt_expiresAt_idx"
  ON "sessions"("userId", "revokedAt", "expiresAt");

CREATE INDEX "device_tokens_userId_revokedAt_isActive_idx"
  ON "device_tokens"("userId", "revokedAt", "isActive");

CREATE INDEX "device_tokens_userId_isActive_idx"
  ON "device_tokens"("userId", "isActive");

ALTER TABLE "device_tokens"
  ADD CONSTRAINT "device_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE NOT VALID;
