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

## Versions used

Windows PowerShell · Git 2.51.0.windows.2 · Node 24.20.0 · npm 11.19.0 · Next.js 16.5.3 · React 19.3.1 · TypeScript 5.9.3 · Tailwind CSS 4.3.3 · Zod 4.6.7 · Vitest 5.1.2 · ESLint 10.17.0 · Redocly CLI 2.99.0 · openapi-typescript 7.13.0.

Docker CLI 29.1.2 and Compose 2.40.3 were detected. Start Docker Desktop before Part 2. The type generator is deprecated upstream and used only during development on the repository contract.

See [the build guide](PROJECT_STEPS.md), [architecture](docs/architecture.md) and [verification log](docs/test-log.md).
