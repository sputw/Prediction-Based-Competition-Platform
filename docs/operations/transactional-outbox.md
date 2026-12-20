# Transactional outbox and worker

Business state changes insert outbox rows in the same PostgreSQL transaction.
Workers claim due rows in bounded batches with `FOR UPDATE SKIP LOCKED`, so
multiple API replicas do not claim the same available row concurrently.

Delivery is at-least-once. A worker holds a 60-second lease; another process can
reclaim a row after a crash. Event handlers must therefore be idempotent. The
initial handler invokes the existing idempotent scoring service for verified
contest results.

Failures return to PENDING with exponential backoff capped at one hour. After
eight attempts, events move to DEAD_LETTER and retain the last error.

Operational controls are exposed through ADMIN-only API routes for inspecting
outbox events and replaying dead-letter events. Replay resets the attempt count,
clears the previous lease/error, and writes an admin audit record in the same
transaction. Monitoring for oldest pending age and expired leases, completed-
event retention, and a separate worker deployment are still required before
production.


## Current event contract

| Event | Producer | Consumer | Idempotency |
|---|---|---|---|
| `CONTEST_RESULT_VERIFIED` | Admin result-verification transaction | Existing scoring service | Contest scoring status and unique ledger reference keys |

The admin endpoint now returns a queued event identifier instead of claiming
that scoring completed synchronously. If an administrator repeats a
verification request while the contest remains VERIFIED, the unique dedupe key
returns the existing event rather than creating a duplicate.


## Admin operations

- `GET /api/v1/admin/outbox/events` lists recent events, including payload and
  last error. Optional query parameters: `status` (PENDING, PROCESSING,
  COMPLETED, DEAD_LETTER), `limit` (1–100, default 50), and `cursor` (event UUID).
- `POST /api/v1/admin/outbox/events/:id/replay` requeues only DEAD_LETTER events.
  It resets attempts to zero and makes the event immediately eligible. The
  operation is guarded by the ADMIN role and recorded in the immutable admin
  audit log. Replaying a non-dead-letter event returns a conflict.

Treat payloads and error messages as operational data: restrict access to
trusted administrators and avoid copying sensitive values into tickets or logs.
