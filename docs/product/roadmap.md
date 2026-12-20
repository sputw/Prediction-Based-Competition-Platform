# Delivery Roadmap

This roadmap distinguishes implemented foundations from production-ready completion. "Initial implementation" does not mean production approval.

## Phase 0 — Foundation
- [x] Repository conventions, product invariants, architecture and threat model.
- [x] npm workspaces, committed npm lockfile and reproducible `npm ci` installs.
- [x] GitHub Actions workflow with PostgreSQL-backed migration validation.
- [x] Local PostgreSQL and Redis dependencies.
- [x] NestJS API and Next.js web application scaffolds.
- [x] Initial Prisma schema and PostgreSQL migrations.
- [x] Shared contracts, health and domain service tests.
- [x] CI lint, typecheck, test and build validation.

## Phase 1 — Identity and profiles
- [x] OTP request/verify flow with HMAC-hashed OTP challenges.
- [x] Expiry, attempt limit, per-number resend cooldown and global API throttling.
- [x] Opaque session tokens stored as hashes; HttpOnly cookie; logout revocation.
- [x] Profile read/update with mobile number excluded from public profile DTO.
- [x] Phone changes require OTP proof of control of both existing and replacement numbers; old sessions are revoked.
- [x] DTO validation tests for E.164 numbers and OTP formats.
- [ ] Production SMS provider integration, delivery callbacks and spend controls.
- [ ] Stronger device/IP risk controls, distributed rate-limit storage, session inventory and consent/retention workflows.
- [ ] Integration tests for expiry, replay, brute force, duplicate phone and session revocation.
- [ ] MFA/stronger authentication for privileged administrators.

## Phase 2 — Contests and predictions
- [x] Public contest listing/detail and category filtering.
- [x] Draft contests excluded from public listing and direct lookup.
- [x] Admin contest creation with scoring rules, lock time and result source.
- [x] Authenticated prediction submit/edit with version history.
- [x] Server-side deadline checks, database idempotency and serializable transaction.
- [x] Prediction service tests for idempotent replay, locking and version replacement.
- [x] Admin result verification with audit log.
- [ ] Admin contest editing, cancellation, scheduled lifecycle worker and result proposal workflow.
- [ ] Contest-specific answer schema/options, richer prediction UI and end-to-end tests.

## Phase 3 — Results and scoring
- [x] Initial deterministic exact-match scoring engine.
- [x] Append-only point ledger with unique scoring reference.
- [x] Database constraints and triggers protect ledger and admin audit history from updates/deletes.
- [x] Persisted prediction correctness and awarded points.
- [x] Scoring service tests for verification, exact-match awards and repeat-scoring idempotency.
- [ ] Versioned scoring-rule registry, dispute/reversal workflow and reconciliation job.
- [ ] Worker queue/outbox, retries, dead-letter handling and operational dashboards.
- [ ] Property-based and concurrency tests for scoring idempotency.

## Phase 4 — Leaderboards
- [x] Daily, weekly and monthly API rankings using configured timezone.
- [x] Points, prediction count and accuracy from resolved predictions.
- [x] Initial leaderboard web page and deterministic ordering.
- [ ] Materialized aggregates/cache, pagination and load tests.
- [ ] Period-boundary and tie-policy tests.

## Phase 5 — Admin, ads, analytics
- [x] Admin-only sponsor campaign creation and activation.
- [x] Public active campaign inventory by placement.
- [x] Idempotent impression/click event collection and estimated INR revenue metrics.
- [x] Prevent reactivation of completed ad campaigns.
- [ ] Campaign edit/pause/complete workflows, fraud detection and sponsor reporting exports.
- [ ] Third-party ad network integration and privacy/consent review.
- [ ] Full admin dashboard, moderation queue and platform analytics.

## Phase 6 — Production hardening
- [x] Initial browser-origin checks for cookie-authenticated mutation requests.
- [x] Database constraints for core time windows, versions and nonnegative ad rates.
- [x] CI verifies migrations against PostgreSQL.
- [ ] Security review, threat model refresh, dependency and secret scanning.
- [ ] Load tests, SLOs, observability, alerting and incident response.
- [ ] Backup/restore drills, deployment automation and rollback procedures.
- [ ] Accessibility and supported-device/browser testing.
- [ ] Privacy, legal and advertising compliance sign-off.
- [ ] Independent security assessment.

**Rewards stay disabled.** Do not enable prize or cash-equivalent reward mechanics until qualified Indian counsel has reviewed the final product and the required written approvals are recorded.
