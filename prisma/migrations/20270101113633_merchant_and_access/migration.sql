BEGIN;

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OWNER', 'FINANCE', 'REVIEWER', 'AUDITOR');

-- CreateEnum
CREATE TYPE "Mode" AS ENUM ('TEST', 'LIVE');

-- CreateTable
CREATE TABLE "merchants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "display_name" TEXT NOT NULL,
    "environment" "Mode" NOT NULL,
    "provider_account_ref" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "merchants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "issuer" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "member_version" INTEGER NOT NULL,
    "token_digest" BYTEA NOT NULL,
    "csrf_digest" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "trace_id" TEXT NOT NULL,
    "redacted_change" JSONB,
    "reason" TEXT,
    "outcome" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "merchants_provider_account_ref_key" ON "merchants"("provider_account_ref");

-- CreateIndex
CREATE UNIQUE INDEX "members_issuer_subject_key" ON "members"("issuer", "subject");

-- CreateIndex
CREATE UNIQUE INDEX "staff_sessions_token_digest_key" ON "staff_sessions"("token_digest");

-- CreateIndex
CREATE INDEX "staff_sessions_member_id_idx" ON "staff_sessions"("member_id");

-- CreateIndex
CREATE INDEX "staff_sessions_expires_at_idx" ON "staff_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "audit_events_trace_id_idx" ON "audit_events"("trace_id");

-- CreateIndex
CREATE INDEX "audit_events_created_at_id_idx" ON "audit_events"("created_at", "id");

-- AddForeignKey
ALTER TABLE "staff_sessions" ADD CONSTRAINT "staff_sessions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- There can be at most one configured merchant. Provision it only from real settings.
CREATE UNIQUE INDEX merchant_singleton ON merchants ((true));
ALTER TABLE merchants ADD CONSTRAINT merchant_settings CHECK (
  currency = 'INR' AND timezone = 'Asia/Kolkata' AND
  btrim(display_name) <> '' AND btrim(provider_account_ref) <> ''
);
CREATE FUNCTION protect_merchant_binding() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.id, NEW.environment, NEW.provider_account_ref) IS DISTINCT FROM
     (OLD.id, OLD.environment, OLD.provider_account_ref) THEN
    RAISE EXCEPTION 'Merchant binding is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER merchant_binding BEFORE UPDATE ON merchants
  FOR EACH ROW EXECUTE FUNCTION protect_merchant_binding();

ALTER TABLE members ADD CONSTRAINT valid_member CHECK (
  version >= 0 AND btrim(issuer) <> '' AND btrim(subject) <> '' AND btrim(display_name) <> ''
);
ALTER TABLE staff_sessions ADD CONSTRAINT valid_session CHECK (
  member_version >= 0 AND octet_length(token_digest) = 32 AND octet_length(csrf_digest) = 32
  AND created_at <= last_seen_at AND last_seen_at < expires_at
  AND expires_at <= created_at + interval '8 hours'
  AND (revoked_at IS NULL OR revoked_at >= created_at)
);

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO lf_web, lf_worker;
GRANT SELECT ON merchants TO lf_web, lf_worker;
GRANT SELECT, INSERT, UPDATE ON members TO lf_web;
GRANT SELECT, INSERT, UPDATE, DELETE ON staff_sessions TO lf_web;
GRANT INSERT ON audit_events TO lf_web, lf_worker;
GRANT SELECT ON audit_events TO lf_web;

COMMIT;
