import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { OutboxEventStatus, Prisma } from '@prisma/client';
import { ScoringService } from '../scoring/scoring.service';
import { PrismaService } from '../database/prisma.service';

const POLL_INTERVAL_MS = 2_000;
const CLAIM_BATCH_SIZE = 20;
const MAX_ATTEMPTS = 8;
const LEASE_TIMEOUT_MS = 60_000;

interface ClaimedOutboxEvent {
  id: string;
  eventType: string;
  aggregateId: string;
  payload: Prisma.JsonValue;
  attempts: number;
}

@Injectable()
export class OutboxWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxWorker.name);
  private readonly workerId = randomUUID();
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(private readonly prisma: PrismaService, private readonly scoring: ScoringService) {}

  onModuleInit(): void {
    void this.processBatchSafely();
    this.timer = setInterval(() => void this.processBatchSafely(), POLL_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async processBatch(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      const events = await this.claimBatch();
      for (const event of events) await this.processOne(event);
      return events.length;
    } finally {
      this.running = false;
    }
  }

  private async claimBatch(): Promise<ClaimedOutboxEvent[]> {
    return this.prisma.$queryRaw<ClaimedOutboxEvent[]>`
      WITH candidates AS (
        SELECT "id" FROM "outbox_events"
        WHERE ("status" = 'PENDING'::"OutboxEventStatus" AND "available_at" <= CURRENT_TIMESTAMP)
           OR ("status" = 'PROCESSING'::"OutboxEventStatus"
               AND "locked_at" <= CURRENT_TIMESTAMP - (${LEASE_TIMEOUT_MS} * INTERVAL '1 millisecond'))
        ORDER BY "available_at", "created_at"
        LIMIT ${CLAIM_BATCH_SIZE}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE "outbox_events" AS event
      SET "status" = 'PROCESSING'::"OutboxEventStatus",
          "locked_at" = CURRENT_TIMESTAMP,
          "locked_by" = ${this.workerId},
          "attempts" = event."attempts" + 1
      FROM candidates
      WHERE event."id" = candidates."id"
      RETURNING event."id", event."event_type" AS "eventType",
        event."aggregate_id" AS "aggregateId", event."payload", event."attempts"
    `;
  }

  private async processOne(event: ClaimedOutboxEvent): Promise<void> {
    const heartbeat = setInterval(() => {
      void this.prisma.outboxEvent.updateMany({
        where: {
          id: event.id,
          status: OutboxEventStatus.PROCESSING,
          lockedBy: this.workerId,
        },
        data: { lockedAt: new Date() },
      }).catch((error: unknown) => {
        this.logger.error(
          'Unable to renew outbox lease for ' + event.id,
          error instanceof Error ? error.stack : String(error),
        );
      });
    }, 15_000);
    heartbeat.unref();

    try {
      await this.dispatch(event);
      await this.prisma.outboxEvent.updateMany({
        where: { id: event.id, status: OutboxEventStatus.PROCESSING, lockedBy: this.workerId },
        data: { status: OutboxEventStatus.COMPLETED, completedAt: new Date(), lockedAt: null, lockedBy: null, lastError: null },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown worker error';
      const deadLetter = event.attempts >= MAX_ATTEMPTS;
      const backoffMs = Math.min(3_600_000, 1_000 * 2 ** Math.min(event.attempts - 1, 12));
      await this.prisma.outboxEvent.updateMany({
        where: { id: event.id, status: OutboxEventStatus.PROCESSING, lockedBy: this.workerId },
        data: {
          status: deadLetter ? OutboxEventStatus.DEAD_LETTER : OutboxEventStatus.PENDING,
          availableAt: deadLetter ? new Date() : new Date(Date.now() + backoffMs),
          lockedAt: null, lockedBy: null, lastError: message.slice(0, 2_000),
        },
      });
      this.logger.error('Outbox event ' + event.id + ' failed on attempt ' + event.attempts + (deadLetter ? ' and was dead-lettered' : '') + ': ' + message);
    } finally {
      clearInterval(heartbeat);
    }
  }

  private async dispatch(event: ClaimedOutboxEvent): Promise<void> {
    switch (event.eventType) {
      case 'CONTEST_RESULT_VERIFIED':
        await this.scoring.scoreVerifiedContest(event.aggregateId);
        return;
      default:
        throw new Error('Unsupported outbox event type: ' + event.eventType);
    }
  }

  private async processBatchSafely(): Promise<void> {
    try { await this.processBatch(); }
    catch (error) { this.logger.error('Outbox polling failed', error instanceof Error ? error.stack : String(error)); }
  }
}
