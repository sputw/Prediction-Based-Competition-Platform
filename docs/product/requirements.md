# Product Requirements

## Objective
Build a responsive, free-to-participate competition where people predict real-world outcomes and compare prediction skill using virtual points.

## Non-negotiable constraints
1. No deposits, entry fees, wagers, paid contests, or point purchases.
2. Points are virtual, non-transferable, and not redeemable for cash or benefits.
3. One account per verified, normalized mobile number.
4. SMS OTP is mandatory for registration and login; no email/password login.
5. Prize/reward functionality is disabled until documented legal approval.
6. Do not imply virtual points have monetary value.

## Roles
- Guest: browse public contest previews and public leaderboards.
- Participant: manage profile, join contests, submit/edit predictions before lock, inspect history and ranks.
- Content operator: draft and manage contests, schedules, categories, and result sources.
- Result verifier: verify outcomes; cannot silently rewrite finalized results.
- Administrator: manage access, ads, moderation, audit logs, and configuration.
- Auditor/support: scoped read-only access.

Privileged roles require MFA and least-privilege authorization independently of participant OTP login.

## Contest lifecycle
Draft → Scheduled → Open → Locked → Pending Result → Result Proposed → Verified → Scored → Archived.

A prediction is accepted only while the contest is Open and server UTC time is earlier than its lock timestamp. Enforce this inside the database transaction.

## Predictions
- Publish rules, question, options/input schema, scoring model, result source, opening and lock times.
- Enforce at most one active prediction per participant and contest with a database unique constraint.
- Preserve edits as versions/audit events; latest valid pre-lock version is active.
- Support idempotency keys for writes.
- Reject submissions after lock regardless of client clock.

## Scoring
Scoring rules are versioned and immutable once a contest opens. Each contest publishes deterministic scoring and tie-break rules. Verified results trigger idempotent scoring. Point-ledger entries are append-only and uniquely referenced by participant, contest, and scoring version. Corrections use compensating entries and audit records, never destructive updates.

## Leaderboards
Daily, weekly, and monthly periods use a configured platform timezone and stored UTC boundaries. Return rank, public display profile, points earned, prediction count, and accuracy numerator/denominator. Tie-breaking is deterministic and documented.

## Categories
Cricket, football, other sports, technology, entertainment, general knowledge, and current affairs. Additional categories require moderation.

## Advertising
Keep ad placement separate from prediction/scoring. Measure deduplicated impressions and valid clicks with fraud filtering. Label sponsored contests clearly. Advertisers receive aggregated reporting only—never mobile numbers or individual-level personal data. Never reward clicks or encourage invalid traffic.

## Rewards
Reward configuration is behind a server-side feature flag defaulting OFF. Do not implement cash wallets, withdrawals, paid entry, user-funded pools, or user-to-user transfers. Any prize requires written legal review of contest mechanics, eligibility, funding, tax/KYC, disputes, and disclosures.

## Privacy and abuse prevention
Minimize personal data. Mobile numbers are private and excluded from public DTOs. Moderate display names and safely render user content. Implement retention/deletion and notice/consent workflows as required. Rate-limit OTP and prediction writes; use proportionate anti-abuse controls.

## Out of scope
Real-money wagering, deposits, payment processing, cash-out, user-funded prizes, purchasable/transferable/redeemable points, social messaging, and unverified automated result scraping.
