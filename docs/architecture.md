# LedgerFlow architecture

Accepted for Part 0 · PRD 1.2 · One merchant · INR · Razorpay TEST

**A browser can close after a successful charge.** Razorpay supplies payment evidence. PostgreSQL records what LedgerFlow has verified, posted and unlocked. A redirect can trigger a check but cannot mark an order paid.

## Who does what

| Boundary | Authority |
|---|---|
| Next.js on Vercel | Pages call same-origin Node.js Route Handlers under `/api/v1`. Keycloak authenticates staff and learners separately. Shared TypeScript services check current membership, ownership or guest scope, CSRF and Zod input. The web role writes sessions, commands, requests, reservations, audit, inbox and jobs. It cannot post journals or grant access. |
| Private Node.js worker | Lease PostgreSQL jobs. Call Razorpay outside transactions, verify account, order, amount, INR and capture. Only this role may execute the posting function. It also reconciles missing facts and recomputes enrollment. Neither runtime role may edit journal tables directly or change schema. |
| PostgreSQL and Prisma | A separate migration owner installs constraints and grants. Use one Prisma transaction client and lock request → payment → refund in order. Commit verified state, balanced journal, audit and fulfillment job together or roll them all back. |
| Optional Python scorer | Read only the restricted feature view and write predictions only. No finance, access or identity writes. Keep disabled until eligible real data exists. |

## Four screen sketches

| Screen in reading order | Source of displayed values | Empty / pending / unavailable |
|---|---|---|
| `/requests/new` · Reference → purpose → INR → expiry (IST) → preview → confirm | Owner or Finance enters decimal text. Preview exact integer paise. POST /requests validates 100–5,000,000 paise and 15 minutes–7 days, freezes the amount and returns the saved expiry. A correction requires a new request. | Blank form / lock submit / retain input and retry with the same command key |
| `/pay` · TEST → merchant → purpose → amount → pay → status | Scoped checkout session and status supply the request amount and expiry. Show the receipt reference only after verified posting. | Invalid or expired link / preparing order or confirming / disable pay and retry status |
| `/payments/[id]` · Attempts → capture → refunded → reserved → available → risk → actions | GET /payments/{id} supplies verified attempts and timestamps. Available equals captured less processed refunds and open reservations. Server recomputes under lock. Only authorized roles see journals. | Missing or inaccessible / show unresolved attempts / hide stale balances and disable refund |
| `/my/courses` · Course → access → open lesson or view order | GET /store/orders supplies owned purchases and access state. No invented progress counts. GET /store/lessons/{id} checks ownership, enrollment and current refund totals on each read. | Browse courses / confirming or preparing access / withhold protected text and offer retry |

For courses the learner submits only course ID and version. The server checks the published price and snapshots it. Reject stale versions. A standalone payment never grants a lesson.

## Identity and recovery

Within one merchant and mode, use internal UUIDs. A unique business reference identifies a request. Each request has at most one provider order with a unique receipt and unique assigned Razorpay order ID. Multiple attempts have distinct unique provider payment IDs. Each journal is unique by source type and provider payment or refund ID.

A course order has a unique reference, unique request and one primary payment. Allow one pending purchase and one active enrollment per learner and course, and one enrollment per purchase. Lock the purchase and recheck eligibility before granting access.

| What happened | What to trust and how to recover |
|---|---|
| Browser lost the response | Reuse the command UUID scoped to actor or grant, operation and target. Replay the committed result for the same payload, return 409 for changed input. A lost link returns 409 LINK_ALREADY_ISSUED. Rotate explicitly and revoke the old generation. For an UNKNOWN provider order, reconcile by receipt before any resubmission. |
| Payer closed Checkout | The request stays OPEN until confirmed, cancelled or expired. Authorization alone creates no journal. A signed webhook or reconciliation can recover a capture. Record late captures and investigate before fulfillment. |
| Razorpay delivered twice | Verify raw bytes, persist unique event ID and job before 204. A committed duplicate gets 204. Different events for the same capture share one posting key. Debit gateway clearing and credit collections control equally. A distinct second capture gets its own journal and investigation, with no extra enrollment. |
| Full refund | Owner or Finance reserves funds. A different Owner or Finance member decides. Require MFA within five minutes for both. Pending or partial refunds retain access. Each verified processed refund reverses the original entry direction once. When processed refunds cover the primary capture, deny the next lesson read immediately and revoke enrollment even if a prior capture is replayed. Refunding only an excess charge leaves primary access intact. |
