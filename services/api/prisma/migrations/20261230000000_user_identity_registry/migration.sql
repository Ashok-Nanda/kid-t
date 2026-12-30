-- Additive identity registry for passwordless authentication.
-- Existing users/email/phone columns are intentionally retained for compatibility.
-- Existing identities are NOT marked verified by this migration; verification must
-- be established by an approved OTP or verified Google identity flow.

CREATE TYPE "UserIdentityType" AS ENUM ('EMAIL', 'PHONE');

CREATE TABLE "user_identities" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "UserIdentityType" NOT NULL,
  "encryptedValue" TEXT NOT NULL,
  "blindIndex" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3),
  "isPrimary" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_identities_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_identities_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- A normalized identity can belong to only one account within its type.
CREATE UNIQUE INDEX "user_identities_type_blindIndex_key"
  ON "user_identities"("type", "blindIndex");

CREATE INDEX "user_identities_userId_type_verifiedAt_idx"
  ON "user_identities"("userId", "type", "verifiedAt");

-- At most one primary identity per user and identity type.
CREATE UNIQUE INDEX "user_identities_one_primary_per_type"
  ON "user_identities"("userId", "type")
  WHERE "isPrimary" = TRUE;
