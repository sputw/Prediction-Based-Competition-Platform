# Architecture Overview

## Approach
Begin with a modular monolith. A single API owns domain transactions; workers handle OTP delivery, scoring, and leaderboard aggregation. Keep module boundaries explicit and extract services only when operationally justified.

## Components
- Web: Next.js App Router, TypeScript, accessible responsive UI.
- API: NestJS REST, DTO validation, OpenAPI, auth guards, request IDs.
- Identity: phone normalization, OTP challenge lifecycle, sessions.
- Contest: categories, lifecycle, result sources.
- Prediction: submission versions, deadline enforcement, idempotency.
- Scoring: immutable rule versions, deterministic evaluator, point ledger.
- Leaderboard: period definitions, aggregates, tie-breaking.
- Advertising: placements and privacy-safe measurement.
- Administration: RBAC, moderation, audit.
- Infrastructure: PostgreSQL source of truth, Redis queues/cache/rate limits, object storage.

## Consistency
PostgreSQL is authoritative. Use transactions for prediction writes and ledger posting; database uniqueness is the final concurrency guard. Point-ledger and admin-audit rows are append-only at the database layer; corrections use compensating entries. Redis is never authoritative for points or verified outcomes. Use a transactional outbox for worker events. Workers must be idempotent, retry transient failures with bounded backoff, and expose poison jobs for operator intervention.

## Security
OTPs are stored as keyed hashes, never plaintext. Public profile DTOs exclude phone numbers. Phone-number changes require proof of control of both the current and replacement numbers. Admin/verifier roles are least-privilege and audited. State transitions validate actor, state, and time server-side. Browser cookie sessions use HttpOnly/SameSite settings and reject untrusted origins and cross-site mutation requests. The development OTP adapter is blocked in production; production must configure a real provider before startup. Production secrets come from a secret manager.

## Initial deployment
CDN/WAF → Next.js web → API → PostgreSQL/Redis; separate worker process consumes queues. Production data services use private networking, encrypted backups, central logs, metrics, tracing, and tested restore procedures.

## Decisions
1. Modular monolith before microservices.
2. PostgreSQL point ledger is authoritative and append-only.
3. OTP provider is abstracted for portability; production provider integration remains a release gate.
4. Scoring rules are immutable after contest opening.
5. Rewards remain feature-flagged OFF pending compliance sign-off.


## Transactional outbox

Contest result verification writes the verified result, admin audit record, and a uniquely keyed `CONTEST_RESULT_VERIFIED` outbox event in one PostgreSQL transaction. A leased worker claims events with `FOR UPDATE SKIP LOCKED`, renews leases while processing, retries failures with bounded exponential backoff, and dead-letters events after eight attempts. Scoring remains idempotent through the existing contest status and unique point-ledger reference keys. Delivery is at-least-once; dead-letter replay, metrics/alerts, retention, and a separately deployed worker remain production follow-ups.
