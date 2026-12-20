# Prediction-Based Competition Platform

A free-to-participate prediction competition platform. Users predict real-world outcomes, earn non-transferable virtual points, and compete on leaderboards. Revenue is advertising- and sponsor-funded, never user-funded.

> **Compliance gate:** Do not activate cash-equivalent prizes, sponsor rewards, promotional contests, or related campaigns until qualified Indian counsel has reviewed the exact mechanics and documented applicable legal, tax, privacy, consumer-protection, and advertising requirements.

## Product invariants

- No deposits, entry fees, wagers, paid predictions, or point purchases.
- Points are virtual, non-transferable, and non-redeemable.
- Mobile number + OTP is the only participant authentication method.
- Phone numbers are private and never returned in public profile responses.
- Contest rules, lock times, result sources, scoring, and tie-breaks are transparent.
- Rewards remain disabled until documented legal clearance.

## Technology

- Web: Next.js App Router, React, TypeScript.
- API: NestJS, Node.js, TypeScript, REST.
- Data: PostgreSQL, Prisma.
- Async/cache: Redis and BullMQ (planned worker integration).
- Tests: Jest/Supertest, Playwright (phased).
- Tooling: npm workspaces, ESLint, Prettier, GitHub Actions.
- Local infrastructure: Docker Compose.

The initial architecture is a modular monolith with explicit domain boundaries. Avoid premature microservices.

## Repository layout

```
apps/api/                 NestJS API
apps/web/                 Next.js web application
packages/contracts/       Shared API/domain types
packages/database/        Prisma schema and migrations
docs/                     Product, architecture, security, operations
.github/workflows/        CI
```

## Local setup

Requirements: Node.js 22+, npm 10+, Docker Compose.

```bash
cp .env.example .env
docker compose up -d
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run dev
```

Run the API separately with `npm run dev:api`. The API listens on port 4000; web development uses Next.js defaults. The development OTP adapter logs codes locally and refuses to run in production. Production startup intentionally fails until a real OTP delivery provider is configured.

## Quality checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

## Engineering standards

- Keep changes small and reviewable; protect `main`.
- Never commit credentials, OTPs, real phone numbers, or production data.
- Validate input and authorize every privileged operation at the API boundary.
- Enforce idempotency and uniqueness in PostgreSQL, not only in application code.
- Use UTC for storage and explicit platform timezone boundaries for leaderboards.
- Point ledger is append-only; corrections use compensating entries.
- Audit admin actions and result verification.
- Test deadline races, duplicate submissions, scoring idempotency, and period boundaries.

See [product requirements](docs/product/requirements.md), [architecture](docs/architecture/overview.md), [roadmap](docs/product/roadmap.md), and [local development](docs/operations/local-development.md).
