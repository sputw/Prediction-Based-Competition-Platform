CREATE TYPE "OutboxEventStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'DEAD_LETTER');

CREATE TABLE "outbox_events" (
  "id" UUID NOT NULL,
  "event_type" VARCHAR(100) NOT NULL,
  "aggregate_id" VARCHAR(100) NOT NULL,
  "payload" JSONB NOT NULL,
  "dedupe_key" VARCHAR(180) NOT NULL,
  "status" "OutboxEventStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "locked_at" TIMESTAMPTZ(6),
  "locked_by" VARCHAR(80),
  "last_error" VARCHAR(2000),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMPTZ(6),
  CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "outbox_events_dedupe_key_key" UNIQUE ("dedupe_key"),
  CONSTRAINT "outbox_events_attempts_nonnegative" CHECK ("attempts" >= 0)
);

CREATE INDEX "outbox_events_status_available_at_created_at_idx"
  ON "outbox_events" ("status", "available_at", "created_at");
CREATE INDEX "outbox_events_status_locked_at_idx"
  ON "outbox_events" ("status", "locked_at");
