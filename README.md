# Prediction-Based Competition Platform

A free-to-participate prediction competition platform. Users submit predictions on real-world events, earn non-transferable virtual points, and compete on time-bounded leaderboards. The product is funded by advertising and sponsorships—not user deposits or paid entries.

> **Compliance gate:** Cash-equivalent prizes, sponsor-funded rewards, promotional contests, and advertising integrations must remain disabled until qualified Indian counsel has reviewed the final mechanics and confirmed applicable legal, tax, consumer-protection, privacy, and advertising requirements.

## Product principles

- Free participation; no deposits, entry fees, wagers, or paid predictions.
- Virtual points are non-purchasable, non-transferable, and non-redeemable.
- Every contest has published rules, a prediction deadline, a result source, and an auditable scoring rule.
- Result verification and scoring are idempotent and auditable.
- Mobile number is the sole user authentication identifier; OTP is mandatory.
- Personal data is minimized and protected.

## Technology baseline

- **Web:** Next.js (App Router), TypeScript, responsive UI.
- **API:** Node.js, TypeScript, NestJS, REST/OpenAPI.
- **Data:** PostgreSQL, Prisma ORM, migrations.
- **Async work:** Redis + BullMQ.
- **Testing:** Vitest/Jest, Supertest, Playwright.
- **Quality:** ESLint, Prettier, type checking, GitHub Actions.
- **Runtime:** Docker Compose for local development; managed cloud services for production.

Start with a modular monolith. Keep domain boundaries explicit; extract services only when scale and operational needs justify it.

## Repository layout

```
apps/api/                 NestJS REST API
apps/web/                 Next.js web application
packages/config/          Shared tooling configuration
packages/contracts/       Shared API/domain contracts
packages/database/        Prisma schema and migrations
docs/architecture/        Architecture decisions and diagrams
docs/product/             Requirements and domain rules
docs/security/            Threat model and controls
docs/operations/          Setup, deployment and runbooks
.github/workflows/        CI
```

## Getting started

The initial commit establishes architecture, documentation, repository conventions, and local dependencies. Application packages are added in staged increments.

1. Install Node.js 22+, pnpm 10+, and Docker.
2. Copy `.env.example` to `.env` (local only).
3. Start dependencies: `docker compose up -d`.
4. Install packages: `pnpm install`.
5. Run checks: `pnpm lint`, `pnpm typecheck`, and `pnpm test`.

See [local development](docs/operations/local-development.md).

## Engineering standards

- Small, reviewable pull requests; protect `main`.
- Never commit secrets or real personal data.
- Validate every API boundary and authorize every privileged action.
- Store timestamps in UTC; define leaderboard periods explicitly.
- Enforce uniqueness and idempotency in the database, not only application code.
- Keep point-ledger entries append-only; correct with compensating entries.
- Audit administrative actions and result changes.
- Test authorization, deadline races, idempotency, scoring, and period boundaries.

See [delivery roadmap](docs/product/roadmap.md).
