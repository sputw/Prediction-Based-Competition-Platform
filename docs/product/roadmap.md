# Delivery Roadmap

## Phase 0 — Foundation
- [x] Repository conventions, architecture baseline, product invariants.
- [x] Local PostgreSQL and Redis dependencies.
- [x] CI workflow and contribution/security templates.
- [ ] Application packages and health endpoint.
- [ ] Prisma schema, migrations, and seed fixtures.

## Phase 1 — Identity and profiles
Implement OTP challenge request/verify with provider abstraction, development mock, E.164 normalization, expiry, keyed-hash storage, replay prevention, rate limits, resend cooldown, spend caps, and session revocation.
Acceptance: tests cover expiry, replay, throttling, duplicate phones, revocation, phone changes, and PII redaction.

## Phase 2 — Contests and predictions
Implement category/contest CRUD, role authorization, contest lifecycle, immutable scoring configuration, prediction submit/edit/lock behavior, idempotency, and admin audit.
Acceptance: concurrent writes cannot duplicate active predictions or bypass lock time.

## Phase 3 — Results and scoring
Implement result proposal/independent verification, deterministic versioned scoring, append-only point ledger, compensating adjustments, transactional outbox, retries, and operator visibility.
Acceptance: repeated processing never double-awards points; every score is explainable.

## Phase 4 — Leaderboards
Implement daily/weekly/monthly periods, materialized aggregates, cache strategy, pagination, and stable tie-breaks.
Acceptance: tests cover timezone, week/month boundaries, and ties.

## Phase 5 — Admin, ads, analytics
Implement admin console, moderation, ad inventory and privacy-safe measurement, aggregated sponsor reporting.
Acceptance: no mobile numbers or prediction-level personal data reach advertisers.

## Phase 6 — Production hardening
Security review, threat model, dependency/secret scanning, load tests, backup/restore, observability, SLOs, incident response, accessibility, privacy and legal sign-off.
Rewards remain disabled until written legal approval. Launch requires security, privacy, compliance, and operational readiness reviews.
