# Initial Data Model

The Prisma schema in `packages/database/prisma/schema.prisma` is the first relational model.

- User: normalized unique E.164 phone, verification timestamp, public display name, status. Phone is never exposed by public DTOs.
- Category: controlled category vocabulary.
- Contest: lifecycle, opening/locking timestamps, immutable scoring rule version, result source.
- Prediction: versioned JSON payload, status, idempotency key.
- PointLedgerEntry: append-only signed points with unique reference key and explanation.
- AdminAuditLog: before/after snapshots and actor/request metadata.

Before production, add OTP challenge/session/role tables, result proposal and verification records, transactional outbox, leaderboard period/materialization tables, ad event tables, and retention/deletion support. Add a database-enforced partial unique index allowing only one ACTIVE prediction per user/contest. Implement these through reviewed migrations; do not rely solely on application checks.
