# LedgerFlow + SkillHub Academy | Project steps

**Build guide for PRD 1.2 and API contract 1.2.0** · One developer · Windows PowerShell · One INR merchant · Razorpay Test Mode

**Start with a small system design, then write a backend test.** Your first signed-in milestone is a Next.js page that knows whether a real staff member is signed in. Your first payment milestone is one provider-confirmed payment, one balanced journal and no duplicate posting after a retry. SkillHub then sells a course using that same payment flow.

## How to use this file

Keep `PROJECT_STEPS.md`, `LedgerFlow-PRD.md` and `LedgerFlow-OpenAPI.yaml` together at the repository root. The contract was reconstructed from the PRD catalog. Confirm inferred field names, cookie names and filters before freezing client types. Checkboxes represent observed implementation results only.

- Work on **one part at a time**. Run the checks in that part and rerun earlier tests. Tick the box only after the observed result matches. If a required check fails, fix it before moving on.
- At each **Pass** line, record the commit, environment, test command or manual action, expected result, actual result and redacted evidence in `docs/test-log.md`. The developer reviews and commits from PowerShell. Leave changes unstaged and explain the purpose of each edited file. Never store tokens, personal details, checkout links or raw webhooks in evidence.
- If a conditional capability is unavailable, write **UNVERIFIED**, explain why, and leave that capability disabled. Never report it as passed. Missing payment credentials block the payment milestone. Missing live data does not block the Test Mode demo.
- For each feature, work in this order: read the relevant contract → write a failing test → add the smallest required migration → implement the service and endpoint → connect the screen → verify the full journey. A rough screen sketch can come first. Style it after the real data works.

| When | Parts | Deliverable |
|---|---|---|
| Week 1 | 0–3 | Local environment, staff login, first protected page |
| Weeks 2–3 | 4–5 | Private request link, provider order and signed event intake in isolation |
| Weeks 4–5 | 6–7 | Safe capture, ledger, dashboard and recovery |
| Weeks 6–8 | 8–10 | Refunds, reconciliation, risk review |
| Weeks 9–12 | 11 | Deployment rehearsal, hardening, test evidence and buffer |
| Weeks 13–15 | 12–15 | SkillHub, enrollment, support and published demo |
| Only when eligible | 16 | Live-data ML evaluation, separate from demo release |

This is a planning estimate. The PRD’s initial provider work is split from payment confirmation so that no customer sees a successful purchase before the accounting path is safe. Do not build the whole dashboard, introduce microservices or train a model in week one.

## Credentials and services, in order

| Needed by | Get or configure | Where it belongs |
|---|---|---|
| Part 1 | Git and a private repository, Node.js 24 LTS, Docker Desktop with Compose, npm | Local workstation. A paid cloud account is unnecessary for the first build. |
| Part 2 | PostgreSQL database, migration owner, restricted runtime user and a separate Keycloak database/user | Local secrets for Compose and Node.js. Generate different passwords. |
| Part 3 | Local Keycloak realm, confidential staff OIDC client, issuer URL, client ID and secret | Backend only. Use individual logins and MFA. |
| Part 5 | Authorized Razorpay account → Test Mode → API Keys. Generate a test key ID and secret. Create a separate strong webhook secret and register the HTTPS endpoint under Webhooks. | Server secret store. Only the public key ID for the active order reaches Checkout. Obtain access earlier if onboarding takes time. |
| Part 11 | Stable HTTPS origin and worker host, managed PostgreSQL, hosted Keycloak, GitHub Actions, Vercel project | Separate development and published demo secrets. The published portfolio remains TEST. |
| Part 12 | Separate SkillHub learner OIDC client with its own callback, secret and registration policy | Same backend with separate authentication chain. No staff privileges. |
| Part 16 | Restricted model database principal, approved training data and model storage | Private Python environment. No LLM API key required. |

Use a tracked `.env.example` containing names only. Keep actual values in untracked local environment files or the host’s secret settings. Explicitly inject the variables into each process. Compose interpolation alone does not configure an application running outside Docker.

- Validate process-specific settings with Zod at startup or first runtime use. Web uses `APP_MODE=TEST`, `PUBLIC_ORIGIN`, pooled `DATABASE_URL`, `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and `EXPECTED_ACCOUNT_ID` as features come online. Add separate learner equivalents later.
- Give the worker its own restricted `DATABASE_URL`, provider credentials, account and mode. Reserve direct `DIRECT_URL` for migration jobs. Use separate Compose credentials for Keycloak. Never expose secrets through `NEXT_PUBLIC_*`. Default checkout, settlement imports and ML to disabled until verified.
- Razorpay’s official Test Mode simulates money movement. Keep real sign-ins and real provider-created test records. No seeded customers, fabricated sales, model scores or fake success endpoint. Never run automated load against Razorpay. [8] [9] [10] [11]

## Part 0 · Decide boundaries before coding

**Read:** PRD pp. 2–8, 14–19 and 24. Spend one short design session here. [1] [2]

1. Write `docs/architecture.md`. Next.js pages call same-origin Route Handlers. Shared TypeScript services own authorization, price, payment and fulfillment. PostgreSQL enforces invariants. Razorpay hosts checkout. Keycloak authenticates. Python cannot modify finance tables.
2. Sketch the staff request form, guest checkout, payment detail and student library. Write the source of every displayed number. Decide what each page displays when data is empty, unavailable or pending.
3. Trace a lost browser response. Decide which IDs bind the business reference, request, Razorpay order, payment, journal and enrollment. Record uniqueness rules before writing SQL.

```mermaid
flowchart TD
    A["Staff or learner"] --> B["Next.js"]
    B --> C["Node.js Route Handlers"]
    C <--> D["Keycloak"]
    C <--> E["PostgreSQL"]
    H["Node.js worker"] <--> E
    H --> F["Razorpay"]
    F -->|Signed webhook| C
    E --> G["Private risk worker"]
    G -->|Predictions only| E
```

**Test before continuing**

- [x] Explain who may change an amount, who may approve a refund, and what grants course access. Answers: the server fixes the price, a different authorized staff member approves, and verified capture plus an eligible purchase allows enrollment.
- [x] Trace an abandoned checkout, a duplicate event and a full refund on paper. A browser callback alone never grants access.

**Pass:** Identify authoritative state after each failure and distinguish the web, worker and Python database privileges.

## Part 1 · Create the Next.js application and test the server boundary

Work in the directory containing these documents. Initialize Git only if needed. Scaffold in an empty temporary subfolder to protect existing files. Inspect generated files for collisions before moving them to the root.

```powershell
node --version
npm --version
git --version
docker version
docker compose version
git init
npx create-next-app@latest ledgerflow --ts --tailwind --eslint --app --src-dir --use-npm --yes --disable-git
$files = Get-ChildItem -LiteralPath ./ledgerflow -Force
foreach ($file in $files) {
  if (Test-Path -LiteralPath (Join-Path $PWD $file.Name)) { throw "Resolve collision for $($file.Name)" }
}
foreach ($file in $files) { Move-Item -LiteralPath $file.FullName -Destination $PWD }
Remove-Item -LiteralPath ./ledgerflow
New-Item -ItemType Directory -Force -Path docs,ops,risk,tests,worker,src/server,src/lib
npm install zod server-only
npm install -D @types/node@24 vitest @redocly/cli openapi-typescript
npm pkg set "scripts.test=vitest run" "scripts.typecheck=tsc --noEmit" "scripts.contract=redocly lint LedgerFlow-OpenAPI.yaml --extends=minimal" "scripts.types=openapi-typescript LedgerFlow-OpenAPI.yaml -o src/lib/api.generated.ts"
```

1. Pin Node 24, strict TypeScript and the lockfile. Ignore local secrets, keys, logs, volumes, builds, traces and models. Track only sanitized environment examples. Keep one Git root. [3] [4]
2. Write a failing Vitest test for a Zod parser in `src/server/config.test.ts`. Require an explicit mode, reject missing or unknown modes and prevent live operation on demo deployments. Implement the parser. Display the validated mode on a minimal page. Do not create a simulated session or payment endpoint.
3. Generate browser types from the contract. Validate untrusted body, params and query data with strict Zod schemas. Map validation errors to redacted problem responses. Put HTTP adapters under `src/app/api/v1/**/route.ts` with `export const runtime = 'nodejs'`. Keep shared services independent of Next.js request globals. Use server-only import guards at the web boundary. Enforce role checks inside each service, including calls from server-rendered pages.
4. Run `npm run contract`, `npm run types`, `npm test` and `npm run dev`. Set APP_MODE in the local environment first. Reserve port 3000 for Next.js and 8180 for local Keycloak.

**Test before continuing**

- [x] Load http://localhost:3000 and check the TEST label. Confirm missing configuration fails closed and inspect client assets for secrets.
- [x] Stop development, run `npm run typecheck`, `npm run lint` and `npm run build`. Check `git status --short` for sensitive files and unexpected nested repositories.

**Pass:** A clean install passes configuration tests and builds without external services. Record actual versions in README.


## Part 2 · Make the first database migration

**Build:** Create `ops/compose.yaml` with services named `postgres` and `keycloak`. Pin supported images. Persist local data in named volumes. Give Keycloak its own database and credentials. Configure PostgreSQL health checks and startup dependencies. [5] [6] [7] [20]

1. Install matching Prisma packages with `npm install @prisma/client @prisma/adapter-pg pg dotenv` and `npm install -D prisma @types/pg @testcontainers/postgresql`. Initialize PostgreSQL with `npx prisma init --datasource-provider postgresql`. Configure `prisma.config.ts` to read process.env.DIRECT_URL for CLI migrations only. Generation must work without production credentials. Use a dedicated development shadow database if needed.
2. First write `tests/integration/migration.test.ts`. Start disposable PostgreSQL, apply migrations twice with a container-scoped direct URL, test constraints and verify denied DDL under a restricted runtime user. Never fall back to a shared URL. Add `test:integration` for Vitest integration tests and keep the unit suite separate.
3. Model merchant configuration, members, audit and opaque staff sessions in `prisma/schema.prisma`. Use UUIDs, timestamptz and immutable mode. Create a draft migration against an empty development database. Review SQL under `prisma/migrations` and add checks, grants and triggers. Never seed financial rows. Use Prisma Migrate exclusively.
4. Initialize PrismaClient with PrismaPg and a bounded pool once per warm process. Reuse during hot reload. Keep credentials out of logs. Explicitly load local variables for the CLI and worker, which run outside Next.js. Configure a separate worker role. Use bigint internally and check the safe integer range before returning JSON paise. [20]

```powershell
# Repository root
npm run db:setup
docker compose -f ops/compose.yaml config --quiet
docker compose -f ops/compose.yaml up -d --wait postgres
docker compose -f ops/compose.yaml ps
npx prisma validate
# The first migration is already reviewed. Replay it on fresh databases.
npx prisma migrate deploy
npx prisma generate
npm run test:integration
```

**Test before continuing**

- [x] A clean PostgreSQL container migrates successfully twice without duplicate objects. Prisma connects to its configured database. Runtime user cannot drop schema objects.
- [x] Restart the local database without deleting the volume. Existing configuration persists. Verify no fabricated activity on an empty installation. **T01** starts here.

**Pass:** A clean install is reproducible. Add later migrations in sequence and never edit a migration already deployed.

## Part 3 · First working feature — real staff login

**PRD:** pp. 4, 9, 25 and 33. [7] [12] [13]

1. Start Keycloak using `docker compose -f ops/compose.yaml up -d keycloak`. Use development mode only locally. Create a realm, staff client and exact callback `http://localhost:3000/login/oauth2/code/keycloak` for local development. Use trusted HTTPS locally for secure-cookie acceptance checks, updating both callback and public origin. Configure staff MFA.
2. Install `openid-client`. Implement the existing login and callback paths as Node.js Route Handlers using authorization code, PKCE S256, single-use state and nonce, exact redirect, issuer and audience checks. Store tokens server-side. Rotate opaque session IDs and validate CSRF and Origin on browser writes. Bootstrap the first owner by verified issuer and subject via a one-time operator command. Use a second consenting staff member for refunds.
3. Write `tests/integration/session.test.ts` before `src/app/api/v1/session/route.ts`. Check mode, CSRF and signed-out status without private details. Resolve active membership on every request. Verify MFA assurance and authentication time within five minutes on sensitive writes. Audit membership changes and revoke stale sessions.
4. Add `src/lib/api.ts` for same-origin requests, CSRF and normalized errors. In `src/app/login/page.tsx` start sign-in via `/oauth2/authorization/keycloak`. Add `/staff`, `/dashboard` and `/team`. Show a genuine empty state while the reporting endpoint is unfinished.

**API checklist** · Base `/api/v1`

- [x] `GET /session` · Bootstrap mode and CSRF token
- [ ] `POST /session/logout` · Clear local session and cookies
- [ ] `GET /members` · List provisioned staff, roles and account states
- [ ] `POST /members` · Enrol a verified Keycloak subject with one role
- [ ] `PATCH /members/{id}` · Change role or disable a member

**Test before continuing**

- [x] Start signed out. Inspect `http://localhost:3000/api/v1/session`. Expect TEST, authenticated false and a CSRF token. Confirm protected API calls reject anonymous access.
- [ ] Sign in, refresh, sign out and try the previous page. Suspend a member in another session and verify the next protected call fails. Test last-owner protection, missing CSRF and wrong roles. Start **T09**.

**Current evidence** — All five handlers exist. Unchecked operations require real authenticated acceptance. See `docs/test-log.md`.

**Pass:** The browser, real identity provider, backend and database work together without any payment credentials.

## Part 4 · Build an order request and secure link

**Build:** Add request, grant, guest session, command and status-history migrations. Separate owner/finance writes from staff reads. Write amount validation and command replay tests before rendering the form.

1. Parse the rupee input exactly into integer paise. Permit 100–5,000,000 paise and expiry from 15 minutes to seven days. Never use floating point for accounting. Reject duplicate references.
2. Add `/requests`, `/requests/new`, `/requests/[id]` and `/pay`. Generate an unguessable grant, persist only its digest and display the link once. Remove the fragment before loading any third-party script. Scope the cookie and CSRF token to the request.
3. For protected POST/PATCH commands follow the YAML header definitions. Persist a UUID key, principal, operation, target and canonical body digest. Same intent reuses one key. Changed payload conflicts. If link delivery is uncertain, require explicit rotation instead of replaying a secret.

**API checklist** · Base `/api/v1`

- [ ] `GET /requests` · Filter payment requests by status, time or exact business reference
- [ ] `POST /requests` · Save unique business reference, purpose, INR amount and expiry
- [ ] `GET /requests/{id}` · View lifecycle and checkout reference without exposing the secret link
- [ ] `POST /requests/{id}/link` · Issue or rotate a checkout grant for a draft or open request
- [ ] `POST /requests/{id}/cancel` · Stop new checkout sessions if unpaid
- [ ] `POST /checkout/session` · Redeem a high-entropy URL fragment for a short-lived scoped cookie and CSRF token

**Test before continuing**

- [ ] Create a request through the UI. Open the link in another browser. Compare purpose and amount with the staff record. Rotate it and confirm the old grant cannot start checkout.
- [ ] Submit twice, reuse the key with changed input, expire or cancel a request, and attempt cross-request access. Expect one record, a conflict for changed input and denied access outside scope. **T09**.

**Pass:** A guest sees only the correct request. Payment remains disabled.

## Part 5 · Connect Razorpay Test Mode

**PRD:** pp. 12–16. Follow [Razorpay’s integration guide][9] and [Node.js SDK][10]. Use a stable HTTPS test endpoint that the provider can reach. Localhost alone cannot receive a public webhook.

1. Install `razorpay` for the server. Configure Test Mode keys, account binding and automatic capture. Register `/api/v1/webhooks/razorpay` for payment authorized, captured and failed, order paid, refund created, processed and failed. Limit request bytes, read `request.arrayBuffer()` once and verify the signature over the exact Buffer with the separate webhook secret before parsing or Zod validation.
2. Add provider orders, attempts, inbox and jobs. Install `tsx` as a runtime dependency and define `worker` as `tsx worker/index.ts`. Run `npm run worker` in a separate terminal with its own environment. Enforce one order job per request. Claim bounded batches using `FOR UPDATE SKIP LOCKED`, lease token and expiry. Commit before calling Orders. Enforce unique receipt and provider ID. Reconcile unknown outcomes before any resubmission. Fence stale completions, back off retries and alert on exhausted jobs.
3. Load official Standard Checkout only after order readiness. On return verify the signature on the server using the stored order ID. For webhooks, verify the unmodified raw body with the separate webhook secret before parsing. Commit durable receipt before acknowledging. Deduplicate by event ID and separately by underlying financial source. [11]
4. Add `/pay/status` and `/settings/integration`. Confirm by provider fetch, checking account, order, amount, currency and capture. Keep checkout restricted to your controlled Test Mode integration until Part 6. Store pending evidence for later processing. No receipt, course access or final paid state yet.

**API checklist** · Base `/api/v1`

- [ ] `POST /checkout/order` · Get or schedule one provider order per request
- [ ] `POST /checkout/verify` · Validate signed checkout fields against the stored order and queue a provider fetch
- [ ] `GET /checkout/status` · Show confirmation, pending state or retry eligibility for this request only
- [ ] `POST /webhooks/razorpay` · Authenticate raw bytes, deduplicate and persist a minimal event before acknowledgement
- [ ] `GET /integration` · Return mode, last accepted webhook, queue lag and connector readiness without secrets

**Test before continuing**

- [ ] Create a real provider test order and match amount, receipt and provider ID. Verify a repeated order call reuses it. Complete an official Test Mode journey and inspect the signed event in the inbox. Never paste keys or raw payloads into the test log.
- [ ] Close Checkout or use an official failed flow. No paid state appears. Reject missing signatures. Verify that browser closure cannot erase stored provider evidence. **T02–T03** continue in Part 6.

**Pass:** A genuine provider event survives restart and can be verified independently of the browser.

## Part 6 · Post money once and prove ACID

**PRD:** pp. 17–21. Start with a PostgreSQL integration test for two workers processing the same verified payment. Use the real, approved Test Mode reference from Part 5 in the isolated integration environment. [6] [14]

1. Migrate accounts, journals and entries. Restrict posting to a database function with a unique source type and ID, two positive equal lines on distinct accounts, INR only, and a deferred balance check. Revoke direct financial edits.
2. In a short Prisma interactive `$transaction`, use the transaction client for all operations. Acquire request, payment and refund locks in order using tagged `$queryRaw` with `FOR UPDATE`. Recheck versions and reservation sums. Post through the function, debit gateway clearing and credit collections control for capture, reverse for processed refunds. Commit state, entries, audit and outbox together. No journal for authorization or failure. Retry confirmed transaction conflicts up to three times with jitter. Keep remote I/O outside retries.
3. Route callback verification, webhooks and later reconciliation through a shared processor. Re-fetch conflicting facts. Never overwrite a capture with an older failure. Recover any pending Part 5 evidence and only now enable a confirmed receipt.
4. Build `/payments`, `/payments/[id]`, `/ledger` and `/ledger/[id]`. Show actual posting lines and receipt status. A reviewer must not see the journal.

**API checklist** · Base `/api/v1`

- [ ] `GET /payments` · Filter by provider status, date, request or exact provider payment ID
- [ ] `GET /payments/{id}` · Show attempts, posted amounts, refund reservations and linked journal IDs
- [ ] `POST /payments/{id}/sync` · Enqueue a read-only provider refresh
- [ ] `GET /ledger/accounts` · Return account codes and debit and credit totals for the requested window
- [ ] `GET /ledger/journals` · Filter postings by account, source ID, type and time window
- [ ] `GET /ledger/journals/{id}` · Show immutable header, entries, posting time and source references

**Test before continuing**

- [ ] **Atomicity:** in an isolated test transaction abort before commit. No partial journal, receipt or new work survives. **Consistency:** every committed journal balances and has exactly two valid entries.
- [ ] **Isolation:** run sync and reprocess the same verified provider reference concurrently. Count one capture journal. **Durability:** restart the service and PostgreSQL, then read the same journal.
- [ ] Complete **T02, T03, T04**. Repeat one flow with the browser closed before confirmation. A verified capture still posts once. An unconfirmed attempt stays unpaid.

**Pass:** Show a trace from business reference to provider ID to a balanced journal. A repeat changes no amounts.

## Part 7 · Build the operations dashboard

1. Add recipient-scoped notifications and an audit viewer. Compute overview totals from committed facts with IST reporting boundaries. Gross captures minus processed refunds gives net collections. Never count pending refunds as processed.
2. Connect `/dashboard`, `/notifications` and `/audit`. Link each metric to a filtered source list. Distinguish an empty result, stale result, unavailable integration and genuine zero. Avoid invented chart history.
3. Show TEST on every payment surface. Keep tokens, identities, sensitive notes and raw gateway data out of logs. Add trace IDs to problems.

**API checklist** · Base `/api/v1`

- [ ] `GET /overview` · Totals for the selected reporting window and outstanding work as of the response time
- [ ] `GET /audit` · Browse actions by time, actor, resource and trace
- [ ] `GET /notifications` · List only the signed-in member’s alerts and unseen count
- [ ] `POST /notifications/{id}/read` · Mark own alert read

**Test before continuing**

- [ ] Recompute the totals from the payment and journal views. Change the date window. Confirm a read notification stays read and another member cannot access it.
- [ ] Verify empty setup **T01**, access checks **T09** and worker counts **T12**. Record the observed sample size. Repeat after refunds.

**Pass:** A staff member can explain every displayed total from the underlying records.

## Part 8 · Two-person refunds and safe retries

**PRD:** p. 16. [14] [15] Use two different authorized staff identities. Prepare separate genuine test captures for concurrency and partial refund exercises.

1. Add refunds, reservations and decisions. Lock the payment before computing available paise as captured minus processed refunds minus outstanding reservations. Require a positive amount within that limit. Reject an unresolved source.
2. Build the refund dialog and `/refunds`, `/refunds/[id]`. Require recent MFA, distinct requester and approver, a reason and current version. Rejection releases the reservation. Approval queues work.
3. Persist the dispatch intent before the external call. Use the provider’s supported normal refund flow. Confirm support for the provider idempotency header before allowing any automated retry. After a timeout mark UNKNOWN, keep the reservation and look up the original refund. Never blindly resend.
4. Verify the provider state before posting the refund. Repeated processed events must not create a second reverse-direction journal. Refresh the Part 7 totals.

**API checklist** · Base `/api/v1`

- [ ] `POST /payments/{id}/refunds` · Reserve the requested amount and record the reason
- [ ] `GET /refunds` · List requested, submitting, pending, processed, rejected and failed items
- [ ] `GET /refunds/{id}` · Show initiator, decision, provider IDs, status and error category
- [ ] `POST /refunds/{id}/decision` · Approve or reject once with a reason

**Test before continuing**

- [ ] **T05:** send competing refund requests whose sum exceeds the available balance. Verify the database never reserves too much.
- [ ] **T06:** deny self-approval and stale versions. Approve a partial refund with a second person and verify the provider result and journal.
- [ ] **T07:** in the isolated test deployment interrupt the worker after submission. Recover by checking the provider. No duplicate refund. If uncertain, leave the operation reserved for investigation.

**Pass:** Refunds are traceable from request through approval to final outcome. Uncertain writes cannot be replayed automatically.

## Part 9 · Reconcile with the provider

1. Add runs, provider lines, discrepancy records and append-only notes. At 02:00 Asia/Kolkata compare the previous business day. Convert to UTC boundaries, follow every page and recheck unresolved items independently of their original dates.
2. Compare provider payments and refunds with local facts in both directions. Recover missing verified facts via the Part 6 processor. Keep mismatches open. Never create a new payment to fix a difference.
3. Build `/reconciliation` and `/reconciliation/[id]`. Include date coverage, pages, match status, evidence and a recheck action. Enable settlement reporting only when the account offers a real report. A settlement comparison does not prove bank receipt. [16]

**API checklist** · Base `/api/v1`

- [ ] `POST /reconciliation/runs` · Schedule a bounded payment and refund comparison or an enabled settlement report
- [ ] `GET /reconciliation/runs` · List runs, coverage, pages read, comparison counts and completion state
- [ ] `GET /reconciliation/runs/{id}` · Show a run and its coverage watermark
- [ ] `GET /reconciliation/issues` · Filter open differences by run, entity ID and category
- [ ] `POST /reconciliation/issues/{id}/review` · Record investigation notes or submit for recheck

**Test before continuing**

- [ ] **T08:** interrupt a paginated run. Verify PARTIAL or FAILED. Resume and rerun, checking that matched counts and ledger amounts stay stable.
- [ ] Pause a local worker during an authorized test transaction. Let reconciliation discover its status. Resume the worker and verify one posting. Test a midnight boundary using actual timestamps when available.

**Pass:** Finance can distinguish missing coverage from a clean check and explain outstanding differences.

## Part 10 · Risk review with no invented scores

1. Implement feature snapshots and versioned rules. Flag three distinct failures on one order in 30 minutes, five attempts in 10 minutes, or a capture above five times the prior 30-day median after 30 previous captures. Count attempts by provider ID. Skip missing baselines.
2. Add assessment history, one active case per payment, reviewer claims, disposition and reasons. Create the restricted feature view and model-readiness screen. Start in RULES mode. No risk function can move money.
3. Build `/risk`, `/risk/[id]` and an evidence panel in payment detail. Show measured counts, time window, baseline availability and review history. Protect detailed evidence by role.

**API checklist** · Base `/api/v1`

- [ ] `GET /risk/assessments/{id}` · Fetch a payment’s evidence, rule hits, assessment version and model availability by payment ID
- [ ] `GET /risk/cases` · Filter queue by priority, assignee and disposition
- [ ] `GET /risk/cases/{id}` · Read feature evidence, assignment, assessment and review history
- [ ] `POST /risk/cases/{id}/claim` · Claim an unassigned case
- [ ] `POST /risk/cases/{id}/decision` · Record reviewer outcome and reason
- [ ] `GET /risk/model` · Show eligibility, active version, evaluation window, health and review metrics if available

**Test before continuing**

- [ ] **T13:** with no training history, confirm the UI shows rules only. A stopped or absent model does not interrupt payment posting.
- [ ] **T14:** if the provider supports the required test flow, observe a genuine rule hit, claim it and submit a disposition. If unavailable, mark that scenario unverified. Never plant a case to impress a reviewer.

**Pass:** Rule behavior and missing-data handling are documented. Freeze any unverified review feature before sharing. Training is deferred to Part 16.

## Part 11 · Rehearse deployment and recovery privately

**PRD:** pp. 33–38. Establish infrastructure before adding learners. Keep the deployment restricted until Part 15. [17] [18]

1. Run the repeatable checks below in GitHub Actions. Compare OpenAPI operations, authorization, Zod inputs and serialized responses with actual handlers. Use Vitest for units, isolated PostgreSQL Testcontainers for concurrency and Playwright for first-party journeys. Scan dependencies and secrets. Keep provider writes under operator control.
2. Provision managed PostgreSQL with TLS and tested backups, hosted Keycloak and an always-on private worker container. Run `npx prisma migrate deploy` once in a protected release job using DIRECT_URL. Generate the client during each build. Run `npm run worker` with graceful shutdown, lease recovery and backlog monitoring. Test a restart during work.
3. Import the repository root into Vercel. Select Node 24 and run `npx prisma generate && npm run build` in the build environment. Choose a region near PostgreSQL, use pooled DATABASE_URL and budget connections across instances. Set PUBLIC_ORIGIN to the stable HTTPS origin. Register exact callbacks and the signed webhook there. Use host-only Secure, HttpOnly cookies, distinct session scopes and CSRF. Verify provider access through deployment protection without opening staff pages.
4. Disable gateway writes on branch previews. Keep staff and learner APIs uncached. Set no-referrer, a tested content security policy, checkout rate limits, log redaction and monitoring for timeouts, failed jobs and imbalances. Confirm financial writes are paused during a restore.
5. Prepare a failure runbook. If a release fails, disable new checkout, preserve signed event intake and investigate pending payments before resuming. Roll back the application only to a compatible schema.

**Test before continuing**

- [ ] **T09, T10:** repeat role checks through the final origin. Restore an encrypted backup into an isolated database with provider writes disabled. Compare journal counts and totals. Restart alone does not prove restore readiness.
- [ ] **T11–T12:** measure real read-only sessions and event processing. Aim for 5–10 concurrent sessions, at least 100 authenticated reads and p95 list latency below 500 ms. Measure receipt-to-post within 30 seconds for 95% of healthy captures. Report actual results and limitations.
- [ ] **T16:** keyboard navigation, mobile layout, slow network, signed-out cache and TEST labels. No secret in browser bundles, build logs or screenshots.

**Pass:** A protected deployment works through HTTPS. Keep performance goals explicitly unverified if the sample is insufficient. Never invent traffic figures.

## Part 12 · Publish SkillHub’s first course

**PRD:** pp. 5–6, 11, 23 and 29–30. Reuse the existing Next.js app. Make `/` the storefront and retain `/staff` as the staff entrance.

1. Create learners, courses and lessons. Configure a separate learner OIDC client, exact `/login/oauth2/code/skillhub` callback, separate session cookie and CSRF token. Start at `/oauth2/authorization/skillhub`. Never auto-provision staff roles.
2. Implement owner-only `/staff/courses` with draft, preview, publish, price versioning and archive. Publish **Web APIs for Beginners** from PRD p. 6 at the proposed ₹499 price (49,900 paise). The lesson is real authored content. Do not seed orders.
3. Implement `/courses`, `/courses/[id]` and `/student/login`. Show the syllabus, price, terms, refund window and demo notice. Store protected text on the server. Keep Buy disabled until the next part passes.

**API checklist** · Base `/api/v1`

- [ ] `GET /store/courses` · List available courses and prices
- [ ] `GET /store/courses/{id}` · Return the published description, syllabus and price version
- [ ] `GET /store/session` · Bootstrap mode, learner identity if signed in and learner CSRF
- [ ] `POST /store/logout` · End the local learner session and clear its checkout cookie
- [ ] `GET /academy/courses` · Include drafts and archived courses in the staff view
- [ ] `POST /academy/courses` · Create a draft with original lesson content and an INR price
- [ ] `PATCH /academy/courses/{id}` · Publish, archive or change the price by version

**Test before continuing**

- [ ] Visit as a signed-out user. Confirm published summaries only. Inspect HTML, network responses and static assets for leaked lesson content. A learner cannot publish, change price or reach staff APIs.
- [ ] Confirm draft and archived items cannot be purchased. Verify learner logout and staff login use separate sessions.

**Pass:** The academy sells original content and remains empty of purchase records until someone actually checks out.

## Part 13 · Buy, verify and unlock one lesson

1. Add course orders with immutable price snapshots, terms version and unique request ID. The browser sends only course ID and course version. Reject stale prices. Lock the learner/course pair and prevent simultaneous pending orders.
2. Create the purchase and its OPEN payment request together. Reuse the existing checkout session, provider order, callback and webhook logic. Never create a second payment implementation for SkillHub.
3. Enqueue fulfillment in the verified capture transaction. The worker rechecks ownership, current payment and total refunds before granting one active enrollment. Post the payment even if fulfillment is delayed. Alert staff after 60 seconds of paid-but-locked state.
4. Implement `/checkout/[id]`, `/my/orders`, `/my/orders/[id]`, `/my/courses`, `/learn/[id]` and `/staff/orders`. Reauthorize every lesson read. The learner sees a receipt reference, not the full staff record. Offer staff a safe lookup and refresh.

**API checklist** · Base `/api/v1`

- [ ] `POST /store/orders` · Snapshot price and bind the learner to one course request
- [ ] `GET /store/orders` · Return own purchase history and pending, refunded or active access
- [ ] `GET /store/orders/{id}` · View receipt reference, status and refund request for one owned order
- [ ] `POST /store/orders/{id}/pay` · Resume the same unpaid request
- [ ] `GET /store/lessons/{id}` · Recheck active enrollment and lesson ownership at every read
- [ ] `GET /academy/orders` · Locate an order by business reference, request ID or payment ID
- [ ] `GET /academy/orders/{id}` · Inspect payment and enrollment history with the matching reference
- [ ] `POST /academy/orders/{id}/sync` · Verify the payment and recalculate enrollment

**Test before continuing**

- [ ] **T17:** double-click Buy, refresh and close the browser during a provider-approved journey. Reopen My Orders. Verify one course order, one capture journal and one enrollment after verified success.
- [ ] **T18:** verify denial before capture and under a different learner. Replay verified work. Confirm no duplicate enrollment. Existing owners keep their lesson when the course is archived.

**Pass:** Follow one business reference from checkout to ledger to protected content. A payment timeout never grants free access.

## Part 14 · Connect support and refund access changes

1. Add learner support and `/staff/support`. Accept missing-payment, duplicate-charge, access and refund issues. Verify ownership and restrict staff notes. Apply the proposed 24-hour demo refund request window.
2. A ticket can link only to the same order’s finance refund. The ticket itself cannot issue money. Use Part 8 approval. Keep access during pending, rejected, failed or partial refunds under the demo rules.
3. Once verified refunds cover the original purchase price, deny the next lesson read and revoke enrollment. Recompute from current facts so an old capture cannot restore it. Investigate an extra genuine capture separately.

**API checklist** · Base `/api/v1`

- [ ] `POST /store/orders/{id}/support` · Request refund or flag a missing receipt, duplicate charge or access problem
- [ ] `GET /academy/tickets` · Filter complaints and refund requests by state and order
- [ ] `POST /academy/tickets/{id}/review` · Record a decision

**Test before continuing**

- [ ] **T18–T19:** confirm that a partial refund retains access and a full processed refund revokes it. Reprocess the old capture reference. Confirm it stays revoked. A support note alone never changes finance state.
- [ ] Verify ticket isolation with a second learner. Recheck payment totals, dashboard counts and journal balances.

**Pass:** Both learner and finance views explain the same outcome. Record any unsupported provider scenario as unverified.

## Part 15 · Publish and rehearse the company demo

1. Deploy compatible migrations first, then workers, then Next.js. Confirm the stable URL, learner and staff redirects, direct webhook, preview isolation and TEST configuration. Protect operational screens. Never give visitors a shared admin login.
2. Run **T20** from a private browser and a phone. Test real Test Mode checkout, stale session recovery, authorized access and logout. Rerun T01–T14 and T16–T19 as applicable. Keep blocked features disabled and record gaps.
3. Show the five-minute flow on PRD p. 39. Buy the course, copy the reference, open the lesson, find the matching journal in a separate staff browser and request a safe sync. Show actual reconciliation and risk evidence. Submit a ticket and demonstrate independent approval when available.
4. Publish a sanitized README with URL, architecture, setup, test status, limitations and recovery notes. Remove test secrets, private footage and personal data. Never describe Test Mode activity as real revenue.

**Test before continuing**

- [ ] A new visitor can complete the learner flow from the shared URL without your local computer running. Protected pages deny access from a clean browser.
- [ ] Verify the deployment after a restart. Review all unresolved outcomes. If a critical access or payment invariant fails, disable checkout and return to the failing part.

**Pass:** The public portfolio milestone is complete when its enabled features pass. This is not approval for live collection.

## Part 16 · Conditional ML and company pilot

This part is independent of the portfolio milestone. Never train on public Test Mode activity. A business must first complete the PRD p. 34 launch review, including approved merchant activation, data authorization, independent refund oversight, security review and recovery testing. Do not turn on live mode as a demo step.

1. Once at least 200 authorized live attempts span at least 30 days, assess variation and independent order count. These are eligibility checks only. With insufficient evidence remain in RULES.
2. In `risk/`, build a private Python scorer with NumPy, psycopg and scikit-learn Isolation Forest. Use as-of features, pseudonymous IDs and chronological splits with the most recent 20% held out. Keep attempts for one order together. Fit transforms only on training data. [19]
3. Register code version, artifact digest, feature version and metrics. Shadow for at least two weeks. Compare reviewer evidence and queue burden. Require owner sign-off before assisted ranking. Never display an anomaly percentile as a fraud probability.

**Test before continuing**

- [ ] **T15:** compare against an untouched time window, document denominators, stop the worker and verify fallback to rules with normal payment posting.
- [ ] Confirm the Python principal cannot write journals or decisions. Reject stale features and incompatible model versions.

**Pass:** Only enable assisted ranking with documented evidence and working rollback. Otherwise keep the model off and record why.

## Repeatable checks and handoff

Run from the root once each suite exists. Use `npm install -D @playwright/test` and `npx playwright install` for browser testing. Configure Playwright webServer and baseURL for the built app with isolated services. Keep financial actions operator-controlled. Run the worker separately for journeys requiring queued work.

```powershell
npm ci
npx prisma validate
npx prisma generate
npm run contract
npm run types
git diff --exit-code -- src/lib/api.generated.ts
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
npx playwright test
git diff --check
git status --short
```

Stop at a nonzero exit code and inspect the first failure. A missing suite does not count as a passing test. Keep the database used by CI separate from the shared demonstration. Never drop the shared database to rerun a test.

**Copy this entry for each milestone**

| Part / test ID | Build / environment | Action | Expected | Observed | Evidence | Status / next step |
|---|---|---|---|---|---|---|
| | | | | | | NOT RUN |

**Prompt to use with Codex**

> Read PROJECT_STEPS.md, LedgerFlow-PRD.md and LedgerFlow-OpenAPI.yaml. Find the first unfinished required part. Inspect the repository and test log. Implement only that part, including tests and minimal UI. Reuse working code and keep all payment testing in TEST. Never generate transaction records, credentials or fake results. Run the relevant tests and earlier regressions. Record what actually passed, failed or needs external verification. Stop at the part boundary and summarize changed files, commands, evidence and the next part. Never paste secrets into chat.

## Research and references

The part order is a project-specific recommendation. The references support incremental delivery, test design and the integration details. PRD workload thresholds, proposed prices and timelines are planning choices.

1. [What is Incremental Development? — Agile Alliance][1]
2. [The Practical Test Pyramid][2]
3. [Next.js Route Handlers][3]
4. [Next.js installation][4]
5. [Control startup and shutdown order in Compose — Docker Docs][5]
6. [Testcontainers for Node.js][6]
7. [Docker - Keycloak][7]
8. [Set up a Razorpay Account - Razorpay][8]
9. [Integration Steps - Razorpay][9]
10. [Razorpay Node.js SDK][10]
11. [Validate and Test Webhooks - Razorpay][11]
12. [OpenID Connect client][12]
13. [OWASP CSRF prevention][13]
14. [PostgreSQL explicit locking][14]
15. [Create a Normal Refund - Razorpay][15]
16. [Fetch Settlement Recon Details - Razorpay][16]
17. [Vercel function limits][17]
18. [Installation — Playwright][18]
19. [12. Common pitfalls and recommended practices — scikit-learn 1.10.0 documentation][19]
20. [Prisma transactions][20]

[1]: https://agilealliance.org/glossary/incremental-development/
[2]: https://www.martinfowler.com/articles/practical-test-pyramid.html
[3]: https://nextjs.org/docs/app/getting-started/route-handlers
[4]: https://nextjs.org/docs/app/getting-started/installation
[5]: https://docs.docker.com/compose/how-tos/startup-order/
[6]: https://node.testcontainers.org/modules/postgresql/
[7]: https://www.keycloak.org/getting-started/getting-started-docker
[8]: https://razorpay.com/docs/payments/set-up/
[9]: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/
[10]: https://github.com/razorpay/razorpay-node
[11]: https://razorpay.com/docs/webhooks/validate-test/
[12]: https://github.com/panva/openid-client
[13]: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
[14]: https://www.postgresql.org/docs/current/explicit-locking.html
[15]: https://razorpay.com/docs/api/refunds/create-normal/
[16]: https://razorpay.com/docs/api/settlements/fetch-recon/
[17]: https://vercel.com/docs/functions/limitations
[18]: https://playwright.dev/docs/intro
[19]: https://scikit-learn.org/stable/common_pitfalls.html
[20]: https://www.prisma.io/docs/orm/prisma-client/queries/transactions
