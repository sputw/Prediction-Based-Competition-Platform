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

Before production use, add authenticated dead-letter inspection/replay,
monitoring for oldest pending age and expired leases, completed-event retention,
and preferably deploy the worker as a separate process rather than in each API
replica.


## Current event contract

| Event | Producer | Consumer | Idempotency |
|---|---|---|---|
| `CONTEST_RESULT_VERIFIED` | Admin result-verification transaction | Existing scoring service | Contest scoring status and unique ledger reference keys |

The admin endpoint now returns a queued event identifier instead of claiming
that scoring completed synchronously. If an administrator repeats a
verification request while the contest remains VERIFIED, the unique dedupe key
returns the existing event rather than creating a duplicate.
