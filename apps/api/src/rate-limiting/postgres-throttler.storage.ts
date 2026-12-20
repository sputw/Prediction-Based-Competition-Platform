import { createHash } from 'node:crypto';
import type { ThrottlerStorage } from '@nestjs/throttler';
import { PrismaService } from '../database/prisma.service';

interface ThrottlerStorageResult {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

interface RateLimitRow {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

/** Shared atomic PostgreSQL storage for Nest's throttler across API replicas. */
export class PostgresThrottlerStorage implements ThrottlerStorage {
  constructor(private readonly prisma: PrismaService) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageResult> {
    const storageKey = createHash('sha256').update(`${throttlerName}:${key}`).digest('hex');
    const rows = await this.prisma.$queryRaw<RateLimitRow[]>`
      WITH upserted AS (
        INSERT INTO "rate_limit_buckets"
          ("key", "hits", "expires_at", "blocked_until", "created_at", "updated_at")
        VALUES (
          ${storageKey}, 1, CURRENT_TIMESTAMP + (${ttl} * INTERVAL '1 millisecond'),
          NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
        ON CONFLICT ("key") DO UPDATE SET
          "hits" = CASE
            WHEN "rate_limit_buckets"."expires_at" <= CURRENT_TIMESTAMP THEN 1
            ELSE "rate_limit_buckets"."hits" + 1
          END,
          "expires_at" = CASE
            WHEN "rate_limit_buckets"."expires_at" <= CURRENT_TIMESTAMP
              THEN CURRENT_TIMESTAMP + (${ttl} * INTERVAL '1 millisecond')
            ELSE "rate_limit_buckets"."expires_at"
          END,
          "blocked_until" = CASE
            WHEN "rate_limit_buckets"."blocked_until" > CURRENT_TIMESTAMP
              THEN "rate_limit_buckets"."blocked_until"
            WHEN (CASE
              WHEN "rate_limit_buckets"."expires_at" <= CURRENT_TIMESTAMP THEN 1
              ELSE "rate_limit_buckets"."hits" + 1
            END) > ${limit}
              THEN CURRENT_TIMESTAMP + (${blockDuration} * INTERVAL '1 millisecond')
            ELSE NULL
          END,
          "updated_at" = CURRENT_TIMESTAMP
        RETURNING "hits", "expires_at", "blocked_until"
      )
      SELECT
        "hits"::int AS "totalHits",
        GREATEST(0, CEIL(EXTRACT(EPOCH FROM ("expires_at" - CURRENT_TIMESTAMP)) * 1000))::int AS "timeToExpire",
        COALESCE("blocked_until" > CURRENT_TIMESTAMP, FALSE) AS "isBlocked",
        CASE WHEN "blocked_until" > CURRENT_TIMESTAMP
          THEN GREATEST(0, CEIL(EXTRACT(EPOCH FROM ("blocked_until" - CURRENT_TIMESTAMP)) * 1000))::int
          ELSE 0 END AS "timeToBlockExpire"
      FROM upserted
    `;
    const row = rows[0];
    if (!row) throw new Error('Rate-limit storage did not return an updated bucket');
    return {
      totalHits: Number(row.totalHits),
      timeToExpire: Number(row.timeToExpire),
      isBlocked: row.isBlocked,
      timeToBlockExpire: Number(row.timeToBlockExpire),
    };
  }
}
