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

PostgreSQL listens on 127.0.0.1 port 55432. Use `docker compose -f ops/compose.yaml stop postgres` to stop it without removing data. Changing a password file alone does not rotate a role on an existing volume. Start Keycloak for staff sign-in.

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

## Part 3 staff authentication

For an existing setup, start Docker Desktop and run the following from the repository root. Wait until Keycloak responds on localhost port 8180. Run the dev command only if the site is stopped.

```powershell
docker compose -f ops/compose.yaml up -d postgres keycloak
npx prisma migrate deploy
npm run dev
```

On a new installation only, run the Part 2 database setup first. After Keycloak starts and before starting Next.js, use `node ops/staff.mjs invite <username>` with a consenting person's username, followed by `node ops/staff.mjs owner <username>` once. The owner command verifies the exact enabled Keycloak identity and requires an empty membership table. It does not authenticate the user. The local operator uses admin credentials only in the setup script.

Visit http://localhost:3000/login. The invitation password is in the ignored local file `ops/.env.invite-<username>`. Complete password reset, any profile prompts and OTP enrollment in Keycloak. Discard the temporary password file after reset. Sign in again with password and OTP if enrollment alone did not issue both MFA claims. No roles are granted by ordinary login.

To add another consenting operator, invite them without running the owner command. Have them authenticate first. Access is denied pending provisioning. Get their verified subject locally with `node ops/staff.mjs subject <username>`. In Team, the owner can add that subject within 24 hours. Sensitive changes require MFA within five minutes. Refresh the team list after reauthentication.

Run `npm run test:integration` in a second terminal with the local development site, Keycloak and PostgreSQL running. Tests use the actual login form without submitting credentials. Verify the complete signed-in journey on trusted HTTPS separately. Configure PUBLIC_ORIGIN, the exact Keycloak /login/oauth2/code/keycloak redirect and /login post-logout redirect together. The localhost HTTP exception is development-only. Never deploy the local admin script or development realm credentials as application settings.

### Part 3 file guide

| File | Responsibility |
|---|---|
| ops/staff.mjs | Local realm, confidential client, required password and OTP flow, invitations and one-time owner bootstrap. |
| .env.example, .env.local | The example lists configuration names. The ignored local file supplies origin, issuer, client ID and secret. |
| package.json, package-lock.json | Declare openid-client and lock its dependency versions. |
| next.config.ts | Suppress development request logs containing callback query data. |
| prisma/schema.prisma | Describe time of authentication, one-use login challenges, verified unprovisioned identities and membership command records. |
| prisma/migrations/20270101120411_staff_auth/migration.sql | Apply those changes and grants without rewriting Part 2. |
| src/server/oidc.ts | Start PKCE, consume browser-bound state, validate identity and MFA, rotate sessions and construct provider sign-out. |
| src/server/staff.ts | Check cookie digests, expiration and current account state. Protect writes and normalize errors. |
| src/server/policy.ts | Enforce owner, last-owner, MFA age and request-origin rules. |
| src/server/members.ts | Authorize lists and changes, handle retries, serialize updates, audit decisions and revoke stale sessions. |
| src/app/oauth2/authorization/keycloak/route.ts | Begin the Keycloak redirect. |
| src/app/login/oauth2/code/keycloak/route.ts | Process the callback or redirect to a safe error screen. |
| src/app/api/v1/session/route.ts | Return the current session and CSRF token. |
| src/app/api/v1/session/logout/route.ts | Revoke the database session and expire the staff cookie. |
| src/app/api/v1/members/route.ts | List and enroll members. |
| src/app/api/v1/members/[id]/route.ts | Change a staff role or access state. |
| src/lib/api.ts | Send same-origin API calls with CSRF and command headers and handle errors. |
| src/app/page.tsx, layout.tsx, globals.css | Home links to staff sign-in. Layout retains the shared HTML shell. CSS styles the pages. |
| src/app/login/page.tsx, staff/page.tsx | Show login guidance and route staff by session status. |
| src/app/dashboard/page.tsx, staff/nav.tsx | Show signed-in identity and reporting availability, role-aware links and sign-out. |
| src/app/team/page.tsx, team/team.tsx | Gate the owner page and render the interactive team list and access controls. |
| src/server/policy.test.ts | Check authorization, MFA, CSRF and owner preservation rules. |
| tests/integration/session.test.ts | Exercise signed-out access, protected routes, Keycloak, PKCE and cancelled callback replay. |
| PROJECT_STEPS.md, docs/test-log.md | Track verified acceptance separately from implementation. |
