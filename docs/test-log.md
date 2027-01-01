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
