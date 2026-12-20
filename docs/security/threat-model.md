# Initial Threat Model

## Assets
Verified phone numbers, OTP challenges, sessions, profile data, predictions, point ledger, verified outcomes, admin privileges, ad measurement, and audit records.

| Threat | Primary controls |
|---|---|
| OTP brute force / SMS pumping | Per-number/IP/device/global limits, cooldown, CAPTCHA/risk checks, spend caps, alerts |
| Account takeover / SIM swap | Short OTP validity, anomaly detection, session revocation, verified phone-change flow |
| Duplicate/farmed accounts | Unique normalized phone, velocity signals, abuse review, no public phone exposure |
| Late prediction | Server UTC check in transaction, immutable lock, state validation |
| Duplicate scoring | Idempotency keys, unique ledger references, transaction |
| Result manipulation | Separate proposer/verifier, evidence, immutable result versions, audit |
| Admin compromise | Least privilege, MFA, short sessions, audit, break-glass procedure |
| Leaderboard tampering | Derive from ledger/verified aggregates, reconciliation jobs |
| Ad fraud | Event validation, deduplication, bot filtering, no click incentives |
| PII leakage | Data minimization, encryption, redaction, access controls, retention |

## Release gates
Dependency and secret scanning; secure headers; CSRF protections for cookie sessions; strict CORS; validation and output encoding; logs without OTP/full phone; incident response; tested backup/restore; independent penetration test before public launch.
