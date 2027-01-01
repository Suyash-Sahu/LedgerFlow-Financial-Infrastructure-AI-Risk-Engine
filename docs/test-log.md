# LedgerFlow verification log

## Part 0 · PASS · Design review

Reviewed commit `0964726` on Windows with PowerShell and Python. No runtime services or provider data used.

| Action | Expected | Observed evidence |
|---|---|---|
| Compare screen sketches with PRD sections 9–11 and parse the YAML with PyYAML | Four routes, documented value sources and recovery states, valid API references | All four screens matched. POST /requests and GET /payments/{id}, /store/orders and /store/lessons/{id} exist. Both refund writes require OF+. |
| Review price, approval and access against PRD sections 4, 14 and 16 | No client override, self-approval or callback-only access | Frozen server amounts, distinct approver with fresh MFA, eligible primary capture and enrollment checks documented. |
| Trace lost response, abandonment, duplicate delivery and full refund against sections 14–21 and 23–24 | Identify durable state and prevent repeated effects | Command replay or explicit link rotation, pending collection, unique event and posting keys, immediate lesson denial at full primary refund. See architecture.md. |
| Compare process privileges with PRD sections 7–8 and 22 | Separate web, worker and scorer permissions | Worker alone invokes posting. Python writes predictions only. Migration owner controls DDL. |

These are paper walkthroughs. Database enforcement and provider behavior remain untested until implementation.

## Part 1 · PASS · Next.js application

Reviewed 6cf65f7 on Windows, Node 24.20.0 and npm 11.19.0. Versions in README.

| Action | Expected | Observed |
|---|---|---|
| npm ci and npm test | Accept only TEST | Missing module failed before implementation. All seven tests passed after clean install. ESLint peer warnings and deprecated type generator reported. |
| npm run contract and npm run types | Valid schema and browser types | Passed after clarifying the pricePaise exclusion. |
| Next dev, GET localhost port 3000 | TEST visible | HTTP 200 and TEST. Stopped before build. |
| npm run typecheck, npm run lint, npm run build | All exit successfully | Passed. Home prerendered with TEST. |
| Inspect HTML, static assets and git status | No private probe or secret markers, single repository | 11 files scanned without matches. Local environment ignored. One Git root. |

Docker engine offline. No external services required or tested.

## Part 2 · PASS · PostgreSQL and Prisma

Working tree based on f55bc25. Developer commit pending. Windows, Node 24.20.0, PostgreSQL 17.11, Prisma 7.10.1, Testcontainers 12.2.4.

| Action | Expected | Observed |
|---|---|---|
| Compose config, start postgres, Prisma validate and migrate dev | Healthy local database with one reviewed migration | Healthy on loopback port 55432. Migration 20270101113633_merchant_and_access applied. |
| npm run test:integration | Repeatable migrations on disposable PostgreSQL, constrained data and restricted roles | First failed before schema existed. Passed after implementation and clean install. Deploy ran twice. Checked Prisma web reads, singleton merchant, immutable binding, identity uniqueness, session lifetime, denied DDL and audit edits, worker session denial. |
| Restart postgres, compare system identifier and migration timestamp, check Prisma status | Volume preserved and no activity | Same cluster and migration, fully applied. All four tables empty before and after. No provider account configured. T01 database portion only. |
| npm ci, npm test, contract, types, typecheck, lint and build | Reproducible client generation and passing regressions | Clean install passed after stopping development to release a Windows file lock. Eight unit tests passed, contract validated, types regenerated and production build passed. Restored localhost port 3000 with HTTP 200 and TEST. |

Keycloak image pulled and Compose configuration validated. Login remains for Part 3.

## Part 3 · Implemented, authenticated acceptance pending

Working tree based on 7d550cc. Developer commit pending. Windows, local Next.js development, Keycloak 26.8.4, PostgreSQL 17, openid-client 6.9.1.

| Check | Expected and observed |
|---|---|
| First run before handlers | Session and protected routes returned 404 as expected before implementation. |
| Local operator setup | Verified required password and OTP executions, exact provider subject and one audited bootstrap. No additional staff identities created. |
| npm test | 12 passed, including missing or stale MFA, CSRF, untrusted origin, wrong roles and last-owner checks at policy level. |
| npm run test:integration | Four passed. Disposable migration replay, anonymous TEST session, protected API 401 responses, protected page redirects, real Keycloak form, PKCE, cookie attributes and cancellation followed by rejected state replay. |
| npm run contract, typecheck, lint and build | Valid contract, types and production build. No lint errors. Four warnings in an unrelated local modernize hook. Dev server restored, login HTTP 200. |
| Browser and T09 | Keycloak enrollment completed. The user reported a rejected MFA callback. Successful dashboard login, refresh, protected team listing, sign-out, browser back and HTTPS cookie behavior remain UNVERIFIED. Verify staff creation, role changes and suspension using a second consenting person when available. |
| MFA repair | Both required executions had no AMR lifetime configured. Applied and read back 300 seconds for pwd and otp. Ran the local operator setup twice without reprovisioning accounts. All 12 unit tests and 3 HTTP integration checks passed. These checks do not submit credentials. |
