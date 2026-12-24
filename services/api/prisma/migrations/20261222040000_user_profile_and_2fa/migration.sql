-- AlterTable
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "twoFactorSecretEncrypted" TEXT,
  ADD COLUMN IF NOT EXISTS "twoFactorBackupCodesEncrypted" TEXT,
  ADD COLUMN IF NOT EXISTS "twoFactorEnabledAt" TIMESTAMP(3);
