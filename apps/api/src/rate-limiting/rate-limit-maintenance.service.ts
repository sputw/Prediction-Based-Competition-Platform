import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const CLEANUP_BATCH_SIZE = 1_000;

@Injectable()
export class RateLimitMaintenanceService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RateLimitMaintenanceService.name);
  private cleanupTimer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    void this.pruneExpiredBuckets().catch((error: unknown) => this.logFailure(error));
    this.cleanupTimer = setInterval(() => {
      void this.pruneExpiredBuckets().catch((error: unknown) => this.logFailure(error));
    }, CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.cleanupTimer) clearInterval(this.cleanupTimer);
  }

  async pruneExpiredBuckets(): Promise<number> {
    return this.prisma.$executeRaw`
      WITH expired AS (
        SELECT "key"
        FROM "rate_limit_buckets"
        WHERE "expires_at" <= CURRENT_TIMESTAMP
          AND ("blocked_until" IS NULL OR "blocked_until" <= CURRENT_TIMESTAMP)
        ORDER BY "expires_at"
        LIMIT ${CLEANUP_BATCH_SIZE}
        FOR UPDATE SKIP LOCKED
      )
      DELETE FROM "rate_limit_buckets" AS bucket
      USING expired
      WHERE bucket."key" = expired."key"
    `;
  }

  private logFailure(error: unknown): void {
    this.logger.error(
      'Unable to prune expired rate-limit buckets',
      error instanceof Error ? error.stack : String(error),
    );
  }
}
