CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE "ContestStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'OPEN', 'LOCKED', 'PENDING_RESULT', 'RESULT_PROPOSED', 'VERIFIED', 'SCORED', 'ARCHIVED');
CREATE TYPE "ContestCategory" AS ENUM ('CRICKET', 'FOOTBALL', 'OTHER_SPORTS', 'TECHNOLOGY', 'ENTERTAINMENT', 'GENERAL_KNOWLEDGE', 'CURRENT_AFFAIRS');
CREATE TYPE "PredictionStatus" AS ENUM ('ACTIVE', 'SUPERSEDED', 'INVALIDATED');
CREATE TYPE "LedgerEntryType" AS ENUM ('EARNED', 'ADJUSTMENT', 'REVERSAL');

CREATE TABLE "users" (
  "id" UUID NOT NULL,
  "phone_e164" VARCHAR(16) NOT NULL,
  "phone_verified_at" TIMESTAMPTZ(6),
  "display_name" VARCHAR(40) NOT NULL,
  "avatar_url" TEXT,
  "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_phone_e164_key" ON "users"("phone_e164");

CREATE TABLE "user_sessions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "token_hash" VARCHAR(128) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "revoked_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "user_sessions_token_hash_key" ON "user_sessions"("token_hash");
CREATE INDEX "user_sessions_user_id_expires_at_idx" ON "user_sessions"("user_id", "expires_at");
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "user_roles" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" VARCHAR(40) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "user_roles_user_id_role_key" ON "user_roles"("user_id", "role");
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "otp_challenges" (
  "id" UUID NOT NULL,
  "phone_e164" VARCHAR(16) NOT NULL,
  "code_hash" VARCHAR(128) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "consumed_at" TIMESTAMPTZ(6),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "otp_challenges_phone_e164_created_at_idx" ON "otp_challenges"("phone_e164", "created_at");

CREATE TABLE "categories" (
  "id" UUID NOT NULL,
  "key" "ContestCategory" NOT NULL,
  "label" VARCHAR(80) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "categories_key_key" ON "categories"("key");

CREATE TABLE "contests" (
  "id" UUID NOT NULL,
  "slug" VARCHAR(120) NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "description" TEXT,
  "category_id" UUID NOT NULL,
  "status" "ContestStatus" NOT NULL DEFAULT 'DRAFT',
  "opens_at" TIMESTAMPTZ(6) NOT NULL,
  "locks_at" TIMESTAMPTZ(6) NOT NULL,
  "scoring_rule" JSONB NOT NULL,
  "scoring_version" INTEGER NOT NULL DEFAULT 1,
  "result_source" VARCHAR(500) NOT NULL,
  "verified_result" JSONB,
  "verified_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "contests_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "contests_slug_key" ON "contests"("slug");
CREATE INDEX "contests_status_opens_at_locks_at_idx" ON "contests"("status", "opens_at", "locks_at");
CREATE INDEX "contests_category_id_status_idx" ON "contests"("category_id", "status");
ALTER TABLE "contests" ADD CONSTRAINT "contests_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "predictions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "contest_id" UUID NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "payload" JSONB NOT NULL,
  "status" "PredictionStatus" NOT NULL DEFAULT 'ACTIVE',
  "is_correct" BOOLEAN,
  "awarded_points" INTEGER,
  "idempotency_key" VARCHAR(100) NOT NULL,
  "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "predictions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "predictions_user_id_contest_id_version_key" ON "predictions"("user_id", "contest_id", "version");
CREATE UNIQUE INDEX "predictions_user_id_idempotency_key_key" ON "predictions"("user_id", "idempotency_key");
CREATE INDEX "predictions_contest_id_status_idx" ON "predictions"("contest_id", "status");
CREATE UNIQUE INDEX "predictions_one_active_per_user_contest_key" ON "predictions"("user_id", "contest_id") WHERE "status" = 'ACTIVE';
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "contests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "point_ledger_entries" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "contest_id" UUID NOT NULL,
  "type" "LedgerEntryType" NOT NULL,
  "points" INTEGER NOT NULL,
  "scoring_version" INTEGER NOT NULL,
  "reference_key" VARCHAR(160) NOT NULL,
  "explanation" VARCHAR(500) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "point_ledger_entries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "point_ledger_entries_reference_key_key" ON "point_ledger_entries"("reference_key");
CREATE INDEX "point_ledger_entries_user_id_created_at_idx" ON "point_ledger_entries"("user_id", "created_at");
CREATE INDEX "point_ledger_entries_contest_id_user_id_idx" ON "point_ledger_entries"("contest_id", "user_id");
ALTER TABLE "point_ledger_entries" ADD CONSTRAINT "point_ledger_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "point_ledger_entries" ADD CONSTRAINT "point_ledger_entries_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "contests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "admin_audit_logs" (
  "id" UUID NOT NULL,
  "actor_user_id" UUID NOT NULL,
  "action" VARCHAR(100) NOT NULL,
  "entity_type" VARCHAR(80) NOT NULL,
  "entity_id" VARCHAR(100) NOT NULL,
  "before" JSONB,
  "after" JSONB,
  "request_id" VARCHAR(100),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "admin_audit_logs_actor_user_id_created_at_idx" ON "admin_audit_logs"("actor_user_id", "created_at");
CREATE INDEX "admin_audit_logs_entity_type_entity_id_idx" ON "admin_audit_logs"("entity_type", "entity_id");

CREATE TYPE "AdCampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED');
CREATE TYPE "AdEventType" AS ENUM ('IMPRESSION', 'CLICK');

CREATE TABLE "ad_campaigns" (
  "id" UUID NOT NULL,
  "sponsor_name" VARCHAR(120) NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "creative_url" VARCHAR(1000) NOT NULL,
  "target_url" VARCHAR(1000) NOT NULL,
  "placement" VARCHAR(40) NOT NULL,
  "status" "AdCampaignStatus" NOT NULL DEFAULT 'DRAFT',
  "starts_at" TIMESTAMPTZ(6) NOT NULL,
  "ends_at" TIMESTAMPTZ(6) NOT NULL,
  "cpm_paise" INTEGER NOT NULL DEFAULT 0,
  "cpc_paise" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "ad_campaigns_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ad_campaigns_status_placement_starts_at_ends_at_idx" ON "ad_campaigns"("status", "placement", "starts_at", "ends_at");

CREATE TABLE "ad_events" (
  "id" UUID NOT NULL,
  "campaign_id" UUID NOT NULL,
  "event_type" "AdEventType" NOT NULL,
  "dedupe_key" VARCHAR(180) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ad_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ad_events_dedupe_key_key" ON "ad_events"("dedupe_key");
CREATE INDEX "ad_events_campaign_id_event_type_created_at_idx" ON "ad_events"("campaign_id", "event_type", "created_at");
ALTER TABLE "ad_events" ADD CONSTRAINT "ad_events_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "ad_campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
