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
