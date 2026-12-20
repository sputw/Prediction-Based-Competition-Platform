# Local Development

## Prerequisites
Node.js 22+, npm 10+, Docker Engine/Desktop with Compose.

## Start dependencies
```bash
cp .env.example .env
docker compose up -d
docker compose ps
```

PostgreSQL binds to 127.0.0.1:5432 and Redis binds to 127.0.0.1:6379. Credentials in Compose are local-only.

## Install and run
```bash
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run dev       # Next.js web
npm run dev:api   # NestJS API in another terminal
```

The API listens on port 4000. The web app uses the Next.js development server defaults. The development OTP adapter logs codes locally and is intentionally unavailable in production; production startup fails until a real delivery provider is configured.

## Quality checks
```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

CI installs from the committed npm lockfile and applies migrations against a real PostgreSQL service. Never commit secrets. Use reviewed forward-only database migrations and periodically test backup restoration.
