# Local Development

## Prerequisites
Node.js 22+, pnpm 10+, Docker Engine/Desktop with Compose.

## Start local services
```bash
cp .env.example .env
docker compose up -d
docker compose ps
```

PostgreSQL binds to 127.0.0.1:5432; Redis binds to 127.0.0.1:6379. The included credentials are local-only.

## Workspace commands
```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
```

Application packages are introduced incrementally. Until then, recursive scripts may have no package tasks to execute.

## Configuration and data
Commit only placeholder environment templates. Never commit provider credentials, JWT secrets, real mobile numbers, OTPs, or production data. Use reviewed forward-only migrations. Backups must be tested by restore drills.
