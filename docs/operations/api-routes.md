# Initial API Routes

Base URL: `/api/v1`. Interactive OpenAPI documentation: `/api/docs`.

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/auth/otp/request` | Public, throttled | Request mobile OTP |
| POST | `/auth/otp/verify` | Public, throttled | Verify OTP and issue HttpOnly session |
| POST | `/auth/logout` | Session cookie | Revoke current session |
| GET | `/me` | Session cookie | Read privacy-safe profile and totals |
| PATCH | `/me` | Session cookie | Update display name/avatar |
| POST | `/me/phone/change/request` | Session cookie | Send separate OTPs to the current and replacement numbers |
| POST | `/me/phone/change/verify` | Session cookie | Verify both numbers, update the number, and revoke prior sessions |
| GET | `/contests` | Public | List contests, optional category/status filters |
| GET | `/contests/:slug` | Public | Contest details and scoring rule |
| POST | `/contests/:slug/predictions` | Session cookie | Submit/edit prediction; requires Idempotency-Key |
| GET | `/me/predictions` | Session cookie | Prediction history |
| GET | `/leaderboards/:period` | Public | Daily, weekly or monthly leaderboard |
| POST | `/admin/contests` | ADMIN | Create contest |
| POST | `/admin/contests/:id/result/verify` | ADMIN | Verify result and enqueue asynchronous scoring; returns `queued` and `eventId` |
| GET | `/admin/outbox/events` | ADMIN | Inspect outbox events; supports status, limit (1–100), and cursor filters |
| POST | `/admin/outbox/events/:id/replay` | ADMIN | Requeue a dead-letter event and record an audit entry |
| GET | `/ads/:placement` | Public | Active sponsor campaigns for placement |
| POST | `/ads/:id/impression` | Public, throttled | Record deduplicated impression |
| POST | `/ads/:id/click` | Public, throttled | Record deduplicated click |
| POST | `/admin/ads/campaigns` | ADMIN | Create sponsor campaign |
| POST | `/admin/ads/campaigns/:id/activate` | ADMIN | Activate campaign |
| GET | `/admin/ads/campaigns/:id/metrics` | ADMIN | Aggregated estimated revenue metrics |
| GET | `/health` | Public | API health |

Phone-number changes require verification of both the existing and replacement numbers. Cookie-authenticated mutation requests also reject untrusted browser origins.

These routes represent the current initial implementation, not the complete planned product contract. Verify the live OpenAPI document before integrating clients.
