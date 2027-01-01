-- AlterTable
ALTER TABLE "staff_sessions" ADD COLUMN     "authenticated_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "staff_logins" (
    "state_hash" BYTEA NOT NULL,
    "browser_hash" BYTEA NOT NULL,
    "verifier" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_logins_pkey" PRIMARY KEY ("state_hash")
);

-- CreateTable
CREATE TABLE "verified_staff" (
    "issuer" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "verified_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "verified_staff_pkey" PRIMARY KEY ("issuer","subject")
);

-- CreateTable
CREATE TABLE "staff_commands" (
    "actor_id" UUID NOT NULL,
    "target" TEXT NOT NULL,
    "key" UUID NOT NULL,
    "digest" BYTEA NOT NULL,
    "result" JSONB NOT NULL,

    CONSTRAINT "staff_commands_pkey" PRIMARY KEY ("actor_id","target","key")
);

-- CreateIndex
CREATE INDEX "staff_logins_expires_at_idx" ON "staff_logins"("expires_at");

GRANT SELECT, INSERT, DELETE ON staff_logins TO lf_web;
GRANT SELECT, INSERT, UPDATE ON verified_staff TO lf_web;
GRANT SELECT, INSERT ON staff_commands TO lf_web;
