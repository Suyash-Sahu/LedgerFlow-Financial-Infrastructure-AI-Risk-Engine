# LedgerFlow

Part 1 runs a Next.js App Router page that shows the validated payment environment. This demo accepts only TEST. No account, payment provider, database or Docker engine is needed yet.

## Start locally

Use Node 24 and npm. In PowerShell from the repository root run

```powershell
npm ci
$env:APP_MODE = 'TEST'
npm run dev
```

Open http://localhost:3000 and check the TEST label. Stop with Ctrl+C. Alternatively set APP_MODE=TEST in an untracked .env.local file. Set it for both build and runtime on a host. Missing, misspelled or LIVE values stop startup. Never put secrets in NEXT_PUBLIC_ variables.

## Trace the first page

- `src/server/config.test.ts` defines accepted and rejected settings.
- `src/server/config.ts` validates the explicit mode using Zod. Next.js checks it when loading `next.config.ts`.
- `src/server/environment.ts` isolates process settings behind a server-only import.
- `src/app/page.tsx` renders the validated label. No payment or sign-in routes are active.
- `LedgerFlow-OpenAPI.yaml` describes the planned API. Regenerate `src/lib/api.generated.ts` after contract edits. Use type-only imports.

## Verify

Stop development before building. Keep APP_MODE set in the build shell.

```powershell
npm run contract
npm run types
npm test
npm run typecheck
npm run lint
npm run build
```

## Part 2 database

Run from the repository root after npm ci with Docker Desktop running. These commands use a dedicated local volume. The first command preserves existing credentials. On a fresh machine keep the original volume and its credentials together.

```powershell
npm run db:setup
docker compose -f ops/compose.yaml config --quiet
docker compose -f ops/compose.yaml up -d --wait postgres
npx prisma migrate deploy
npx prisma migrate status
npm run test:integration
```

PostgreSQL listens on 127.0.0.1 port 55432. Use `docker compose -f ops/compose.yaml stop postgres` to stop it without removing data. Changing a password file alone does not rotate a role on an existing volume. Keep Keycloak stopped until Part 3.

| Local file | Consumer | Purpose |
|---|---|---|
| ops/.env | Compose | Bootstrap roles and Keycloak admin on first use |
| ops/.env.migrate | Prisma CLI | Owner direct URL and separate development shadow database |
| .env.local | Next.js | TEST mode and restricted web URL |
| worker/.env | Worker | TEST mode and restricted worker URL |

Keep these files out of Git. Run commands from a clean shell without unrelated database variables. For deployment inject process-specific credentials through the host. Only the migration job needs DIRECT_URL. Client generation runs at npm install and requires no database connection.

Prisma Migrate owns the application schema. The initialization SQL provisions roles and databases only. For future changes create a new migration with `npx prisma migrate dev --create-only --name change_name`, inspect its SQL and privileges, then apply with `npx prisma migrate dev` on the isolated development database. Never edit deployed SQL. Use the disposable integration suite for constraint checks.

## Versions used

Windows PowerShell · Git 2.51.0.windows.2 · Node 24.20.0 · npm 11.19.0 · Next.js 16.5.3 · React 19.3.1 · TypeScript 5.9.3 · Tailwind CSS 4.3.3 · Zod 4.6.7 · Vitest 5.1.2 · ESLint 10.17.0 · Redocly CLI 2.99.0 · openapi-typescript 7.13.0.

Docker CLI 29.1.2 and Compose 2.40.3 were detected. Use Docker Desktop for PostgreSQL and integration tests. The type generator is deprecated upstream and used only during development on the repository contract.

See [the build guide](PROJECT_STEPS.md), [architecture](docs/architecture.md) and [verification log](docs/test-log.md).
