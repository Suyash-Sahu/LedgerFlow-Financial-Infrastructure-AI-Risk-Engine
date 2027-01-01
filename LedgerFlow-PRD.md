# LedgerFlow — Distributed Payment Infrastructure & AI Risk Engine
Product requirements 1.2 · 1 January 2027 · India · INR · Single merchant
Companion contract — LedgerFlow-OpenAPI.yaml
## Contents
- [Product](#s2)
- [Engineering](#s7)
- [Frontend](#s9)
- [Payments](#s12)
- [Finance](#s17)
- [Data model](#s20)
- [API contract](#s24)
- [API catalog](#s25)
- [Risk engine](#s31)
- [Protection](#s33)
- [Operations](#s35)
- [Verification](#s37)
- [Build plan](#s40)
- [References](#s41)

<a id="s2"></a>
## Product / The company problem

A small business needs a reliable answer to three questions. Was the customer charged, what has been refunded, and which records still need a human decision?

### Who buys this and why

A training company, studio or small software vendor can use LedgerFlow to collect payment for an existing order. Finance issues a private payment link. A customer pays through Razorpay. Operations can trace the request through capture, the ledger, refunds and provider reconciliation from one reference.

### Pilot scope

| Decision | Requirement and acceptance condition |
| --- | --- |
| Customer | One Indian business with one dedicated Razorpay merchant account per environment. One currency, INR. The merchant is the seller and receives settlement directly. |
| Primary outcome | Finance can look up a reference and explain the amount, latest confirmed state, pending work and source of each change without querying a database. |
| Financial control | Every posted journal balances in paise. Each verified economic event has one posting. Replayed deliveries cannot increase the captured or refunded amount. |
| Risk control | Every alert exposes evidence, version and review history. A missing model is visible and cannot stop payment recording. |
| Product boundary | This is merchant operations software. It does not hold customer funds, offer wallets, route payouts to other sellers, issue credit or prepare statutory books. |

### A buildable first release

Use a single Next.js application with separate Node.js workers and one PostgreSQL database. Add a private Python scoring job once actual transaction history exists. Network failures can separate a successful provider payment from its local record. A durable event inbox and comparison jobs close that gap.

> **Release decision**  
> Deploy the first build in Test Mode. A company pilot requires a genuine merchant, permission to integrate its account and the final launch checklist. All performance figures in this document are targets.


<a id="s3"></a>
## Product / Users, workload and evidence

Keep the pilot small enough to observe every failure. Distinguish actual users from test participants, and application records from money that has moved.

### Planning envelope

| Dimension | Initial design target | How to verify |
| --- | --- | --- |
| Company team | 2–5 staff, including two different refund actors | Count distinct active staff and verify separate identities. |
| Customers | Up to 100 distinct paying customers in a pilot month | Merchant confirms its own count. LedgerFlow does not infer unique people from links or IPs. |
| Activity | Up to 300 payment attempts per month, including failures | Count provider payment IDs. Report the actual observation period and mode. |
| Concurrency | 5–10 simultaneous browser sessions | Run with consenting testers on the test deployment. Report actual overlap, device mix and duration. |
| Read latency | p95 below 500 ms on the internal payment list | Measure at the server over at least 100 real reads. Record query, pagination, sample and database size. |
| Freshness | 95% of accepted capture events reflected within 30 seconds when dependencies are healthy | Measure from durable receipt to committed journal. Report outage periods separately. |

### Rules for genuine data

Use real staff logins, explicit actions, provider-issued object IDs and records created by those actions. No seed transactions, fabricated names, prefilled charts, invented fraud labels, mock payment endpoint or simulated success button. Only reference configuration such as account codes and roles may be installed with migrations.

Razorpay Test Mode uses the provider’s test instruments and simulates payments. Label every view, export and receipt TEST. If even simulated money is unacceptable, stop before checkout until an approved merchant can collect a genuine sale. Never create a live charge purely to populate a demo. [01–02]

> **Evidence rule**  
> No data means an empty state. An unavailable report means “Unavailable”. A count of zero is valid only after a successful query with known coverage. Display sample sizes alongside rates.


<a id="s4"></a>
## Product / Permissions and journeys

Staff authenticate with Keycloak. Standalone payers use scoped links. Course buyers sign in separately. A browser role changes navigation, while the API authorizes every action.

| Actor | Allowed work | Explicit restrictions |
| --- | --- | --- |
| Owner (O) | Manage staff, integrations and audit. Perform finance and risk actions. | Cannot approve own refund, rewrite history or change mode in the UI. |
| Finance (F) | Create links, monitor collections, request or approve refunds, reconcile and read journals. | Cannot manage staff, read full risk evidence or decide own refund. |
| Reviewer (R) | Inspect payment context, claim risk cases and record decisions. | Cannot issue links, see ledger details or initiate money actions. |
| Auditor (V) | Read transactions, ledger, risk history, reconciliation and audit records. | No business writes. May mark own notifications read. |
| Payer | View one purpose and amount, complete Checkout, see status and receipt reference. | No staff data, payment history or predictable lookup by order ID. |

### Journey A  /  Collect payment

Finance enters the merchant’s order reference, purpose, exact amount and expiry. The system creates a draft. Finance issues a one-time display of a private link and shares it through the merchant’s existing channel. The payer completes hosted Checkout. The status page waits for server confirmation before offering a receipt.

### Journey B  /  Investigate a refund

Finance opens a captured payment and sees posted, reserved and available amounts. A second staff member checks reason and amount, reauthenticates and approves or rejects. Both receive internal alerts. If no second member exists, leave the request pending.

### Journey C  /  Close the day

Finance compares the prior business day against the provider, opens discrepancies and requests a recheck. Reviewers handle risk flags separately. A clean operational comparison does not prove that a bank deposit arrived.


<a id="s5"></a>
## Product / SkillHub Academy

SkillHub Academy is the proposed demo business. It sells one short course at a time. SkillHub owns the learning experience, LedgerFlow owns payment records and Razorpay processes checkout.

### What a visitor can prove

A visitor signs in as a learner, purchases a course through Razorpay Test Mode and opens the first lesson. The presenter locates the very same purchase by reference in the private LedgerFlow dashboard. The learner can request help without seeing the merchant’s other transactions.

| Surface | Purpose and release requirement |
| --- | --- |
| Public website | Label the site “SkillHub Academy • Portfolio demo”. Show a permanent Test Mode notice, the syllabus, one-time price, support contact, refund policy and clear invitation to try checkout without real bank details. |
| Student account | Use real OIDC sign-in. Keep an order history, pending-payment recovery, protected reading area and support status. No preloaded student identities or simulated receipt pages. |
| Staff console | Restrict access to individually provisioned staff. Link the purchase to the request, provider payment, posted journal, enrollment, alerts and any refund. Search by the reference the learner sees. |
| Payment boundary | One merchant and INR only. The course module calls LedgerFlow through the shared TypeScript services. Only the provider adapter contacts Razorpay. An ordinary payment link has no enrollment effect. |

### First product to publish

Offer “Web APIs for Beginners”, a short reading course with a proposed one-time price of INR 499.00 (49,900 paise). The owner publishes the original lesson on the next page through the admin form. The price is a catalog decision. All sales, payment attempts and reviews must come from actual actions.

Display the policy before checkout. For the portfolio demo, allow a full Test Mode refund request within 24 hours of capture. Staff review the request and a second authorized person approves any refund. A real merchant must replace these proposed terms before launch.

> **Honest demonstration**  
> The academy is an illustrative storefront. Do not claim it is a paying client. Use genuine written content and provider-generated Test Mode records. Do not display invented ratings, purchases, earnings or testimonials.


<a id="s6"></a>
## Product / Ready-to-publish course content

Web APIs for Beginners   /   Lesson 1   /   What happens after you click Pay?

### Public course description

Learn how a browser asks a server to do something, why your payment can succeed even after you lose your connection and how a website decides when to open a paid lesson. No coding setup required.

### Protected lesson text

Imagine you press Pay and the Wi-Fi disconnects before the page loads. Did the payment fail? The screen alone cannot tell you. The browser sent a request and then lost the connection. The server may already have received it.

An API is an agreement about what one program can ask another to do. Your browser sends a request to start an order. The server looks up the course price and returns an order reference. That reference lets both sides find the same purchase later, even after you close the tab.

Two common operations are GET and POST. GET asks for information, such as the current state of your order. POST asks the server to do something, such as start a purchase. If a connection drops, it is safer to check the existing order first than to start another one.

The payment provider also contacts the merchant’s server directly. That message is called a webhook. The server checks that it came from the provider and confirms the payment amount and order. Only then can the academy unlock your course.

What if the same message arrives twice? The system recognizes the payment ID and checks whether it has already recorded that event. Processing a repeated message without repeating its effect is called idempotency. You still get one enrollment and the business records one collection.

### Try it yourself

Find the order reference on your receipt. Refresh My Courses and reopen this lesson. Does your order reference change? What would you expect to see if your browser disconnected before the provider confirmed your payment?

### Answer

The reference stays the same. While confirmation is missing, the order stays pending. When the merchant verifies capture, the same order unlocks the course. A browser refresh alone should never create a second purchase.

> **Content protection**  
> Publish the description and title publicly. Store the lesson, exercise and answer as protected plain text in PostgreSQL. Do not embed them in public HTML, JavaScript, metadata or a static asset.


<a id="s7"></a>
## Engineering / Architecture and stack

Web and worker share one financial domain. Razorpay supplies external payment facts. A separate process may compute risk signals without write access to the ledger.

```mermaid
flowchart TD
 W[Next.js UI] --> B[Node.js Route Handlers]
 B --> D[TypeScript services]
 J[Node.js worker] --> D
 K[Keycloak] <--> B
 J <--> R[Razorpay]
 R --> B
 D <--> P[PostgreSQL via Prisma]
 P <--> S[Python scorer]
```

| Layer | Selected technology and responsibility |
| --- | --- |
| Web | Next.js App Router, React, TypeScript, Tailwind CSS and shadcn/ui. React Hook Form + Zod for input, TanStack Query for fetching and polling. Recharts for measured trends only. |
| Backend | Next.js App Router on Node.js 24, strict TypeScript, Zod and server-only adapters. Thin Route Handlers authenticate, validate and call shared domain services. A separate Node.js worker executes durable jobs. |
| Data and identity | Prisma ORM with @prisma/adapter-pg and pg. PostgreSQL owns constraints, sessions and leases. Keycloak OIDC via openid-client, separate clients, staff MFA and isolated identity storage. |
| Payments | Razorpay Standard Checkout and official razorpay Node.js SDK. Use bounded native fetch for documented gaps. Keep secrets server-side. [02–03] |
| Risk | Python, scikit-learn, NumPy and psycopg. A scheduled private process uses a restricted feature view and result staging table. No internet-facing Python API. |
| Delivery | Vercel, Docker Compose, GitHub Actions, Vitest, PostgreSQL Testcontainers, Playwright, OpenTelemetry and private Prometheus metrics. |

> **Cost control**  
> PostgreSQL handles jobs, sessions and uniqueness. Defer Redis, Kafka, Kubernetes, vector search and separate microservices until measurements justify additional infrastructure.


<a id="s8"></a>
## Engineering / Repository and service ownership

Keep one repository and clear boundaries so a single developer can ship one vertical feature at a time.

| Location | Contents and ownership |
| --- | --- |
| src/app | App Router pages, api/v1/**/route.ts, oauth2 and login/oauth2 handlers. Use the Node.js runtime. Keep role-filtered responses uncached. |
| src/server and src/lib | Domain services and database adapters stay on the server. Only browser-safe types and the typed fetch client enter src/lib. |
| worker | Separate Node.js entry point for leases, provider I/O, reconciliation, notifications, risk jobs and enrollment. Only its restricted role may call the posting function. |
| prisma | Schema and reviewed SQL migrations for keys, grants, partial indexes, functions and deferred triggers. |
| risk | Private Python training, time-based evaluation, scoring and version manifest. Restricted feature reads and prediction writes. |
| Repository root and tests | LedgerFlow-OpenAPI.yaml, package lock, Prisma config, contract, integration and Playwright checks. Exclude secrets and raw events. |
| ops and docs | Compose, proxy, monitoring, backup and restore scripts, deployment checklist, data map, incident instructions and architecture decisions. |

### TypeScript modules

| Module | Owns | Calls or signals |
| --- | --- | --- |
| identity | Staff, access version, session invalidation | Keycloak, access policy, audit |
| collections | Requests, grant exchange, expiry and provider orders | Gateway adapter, jobs |
| gateway | SDK calls, signatures, event intake and provider reads | Payment and refund processors |
| finance | Payment state, reservations, approvals and journal function | Notifications, reconciliation and risk jobs |
| operations | Daily runs, discrepancies, activity feed, audit and metrics | Verified refresh or human review |
| risk | Feature snapshots, rules, case review and model validation | Private scorer and notifications |
| academy | Catalog, purchases, enrollment, lessons and support | Collections, finance and jobs |

> **Dependency rule**  
> Every provider call has a timeout and a recorded purpose. Complete local transactions before network calls. Enforce timeouts in adapters, never by holding database row locks while waiting on a gateway.


<a id="s9"></a>
## Frontend / Staff and payer screens

Use a neutral operations dashboard. Status text, receipt references and the next valid action take precedence over charts. All routes here are browser routes.

| Page | Content and interactions |
| --- | --- |
| /staff and /login | Redirect active staff to /dashboard. Otherwise show merchant and environment, start OIDC sign-in and explain denied or expired access. No local password form. |
| /dashboard | Date range, captured gross, processed refunds, net collections, pending refunds, open issues and role-specific risk counts. Link each visible total to its filtered source. Show last sync. |
| /requests | Search by business reference, filter status and time, paginate and open a request. Finance and owner see Create. |
| /requests/new | Reference, plain-language purpose, INR amount and expiry in IST. Preview amount in rupees and paise. Confirm before creation. Highlight duplicate references. |
| /requests/[id] | Reference, expiry, attempts, order state and timeline. Issue or rotate a secret link with a warning. Disable cancellation on paid items. Show late-capture exceptions. |
| /pay | Read the grant from the URL fragment, erase it from history and exchange it. Show merchant, purpose, exact amount and environment. Launch Checkout only after order readiness. |
| /pay/status | Poll confirmation with a visible pending state. Display a receipt reference only after verified capture. Display Test Mode prominently. Offer retry only when the API permits. |
| /payments | Provider payment ID search, status and date controls, request link, amount and last activity. Separate failed attempts from captured payments. |
| /payments/[id] | Attempt timeline, capture evidence, refunded and reserved amounts, available balance, risk status and permitted related links. Offer Sync and Request refund by role. |

### Shared interaction requirements

Use Indian currency formatting, absolute IST dates with UTC details, keyboard navigation, focus management, text labels alongside colour and responsive tables. Never cache authenticated pages in shared caches. Clear client query state on logout or identity change.

> **Recovery**  
> Poll pending checkout every 3 seconds for 60 seconds, then show “Still confirming” with manual refresh. Closing the tab cannot cancel a completed payment. Provide the merchant’s support channel.


<a id="s10"></a>
## Frontend / Operations screens

Each screen must distinguish loading, no records, stale results, failed requests and access denied. Show the trace ID on actionable errors. Preserve non-sensitive filters across navigation.

| Page | Actions and completion states |
| --- | --- |
| /refunds | Filter by status, age and source payment. Highlight items awaiting a second decision, provider uncertainty and failed processing. |
| /refunds/[id] | Show source amount, initiator, reason, remaining refundable amount, status timeline and external reference. Confirm exact amount with fresh MFA. Block self-approval. |
| /ledger | Show account totals and immutable journal list. Filter by account, source and date. Let finance or auditor print the scoped report from the browser. |
| /ledger/[id] | Display debit and credit lines side by side, the difference, event time, posting time and source. Any imbalance is an operational incident. |
| /reconciliation | Business date, activity or available settlement report, coverage, status, pages and counts. Offer a bounded rerun. Disable settlement choice when unavailable. |
| /reconciliation/[id] | Run detail and issue drawer with compared amounts, external reference, category, notes, last check and recheck request. Show unresolved items after partial failures. |
| /risk | Queue by priority, status and owner. Show the source of each alert, queue age and coverage. A separate tab shows model readiness, period and measured outcomes. |
| /risk/[id] | Evidence at decision time, rule hits, model status, prior decisions and claim control. Require a note for expected, concern or insufficient evidence. |
| /team | Provision a Keycloak subject, set one role or suspend access. Owner only. Confirm changes and invalidate stale sessions. |
| /settings/integration | Read-only account readiness, webhook heartbeat, jobs, last successful reconciliation and mode. No secret entry or live toggle. |
| /audit and /notifications | Auditor or owner searches immutable activity. Each staff member sees their own alerts and can mark them read. |

> **Delivery detail**  
> Refund initiation is a dialog on payment detail. Reconciliation review is a drawer. Keep transient modals out of the route list. Build list and detail views before optional visualization or animation.


<a id="s11"></a>
## Frontend / SkillHub screens and handoff

Use one Next.js application with different layouts for students and employees. Give visitors a clear path from course discovery to a receipt and a protected lesson.

| Browser route | Required interaction and backing API |
| --- | --- |
| / and /courses | Show the demo banner and catalog from GET /store/courses. If the catalog is empty, explain that no courses are published. Keep Staff sign-in separate. |
| /courses/[id] | Use GET /store/courses/{id}. Show title, syllabus, INR price, policy and Buy course. Preserve a safe relative return path through learner sign-in. Return an enrolled learner to their library. |
| /student/login | Start GET /oauth2/authorization/skillhub. End at GET /login/oauth2/code/skillhub. Exchange the validated identity for a learner-only session. Provide sign-out on all private pages. |
| /checkout/[id] | Here id means purchase ID. Load the student's order, confirm the price and offer Continue to Razorpay. If the price changed before order creation, require review. Lock the button while busy. |
| /pay/status | Keep the existing guest status page. For academy purchases, offer View order after server confirmation. If the guest session expired, restore the order from the authenticated account. |
| /my/orders and /my/orders/[id] | Show only the current learner’s purchases. Display receipt, time, amount, access and support status. Resume an unpaid order, request a refund or report an issue. |
| /my/courses | List active purchases from /store/orders. Include a pending confirmation notice and an explanation for unavailable or refunded courses. |
| /learn/[id] | Here id means lesson ID. Fetch protected content on demand and verify enrollment server-side. Offer a return to My Courses if access has ended. |
| /staff/courses | Owner creates, previews, publishes, reprices or archives a course. Disable publication if content, terms or price are missing. |
| /staff/orders and /staff/support | Owner and finance find a purchase, inspect status history, request verification, answer a ticket and link any existing refund. Show the reference across all views. |

> **Student isolation**  
> Use a separate Keycloak client and learner authentication chain. Self-registration can create only a student. Staff roles require separate provisioning and MFA. Return a generic 404 for another learner’s order.


<a id="s12"></a>
## Payments / Razorpay integration

Use Standard Checkout for online collections in INR. Test the actual integration using the merchant dashboard’s Test Mode and official test instruments. Test payments do not debit a bank account. [01–03]

### Setup and first payment

| Stage | Action and required evidence |
| --- | --- |
| 01  Configure | Obtain authorized account access. Generate test key ID and secret. Register the public HTTPS webhook with its own secret. Enable automatic capture. Verify account, mode and allowed payment methods in the dashboard. [01, 06] |
| 02  Prepare | Create a request worth 100 to 5,000,000 paise as a pilot policy, subject to provider limits. Convert the decimal string exactly. Reject more than two decimal places. Set expiry from 15 minutes to 7 days. |
| 03  Order | Persist an operation and unique receipt of at most 40 characters. A worker calls POST /v1/orders with amount, INR, receipt and partial_payment=false. Save the returned order ID. [04–05] |
| 04  Checkout | Load https://checkout.razorpay.com/v1/checkout.js only on /pay. Pass the public key ID, saved order ID, amount, currency and merchant display name. Use the success handler. Card details and UPI credentials never enter application forms. |
| 05  Verify | Send razorpay_payment_id, razorpay_order_id and razorpay_signature to the verification endpoint. Compare order ID with the stored order. Verify with the official SDK using the original server order ID and API secret. [02] |
| 06  Confirm | Fetch payment by ID through the server. Require correct merchant context, order, currency, exact amount and evidence of capture. Signed callbacks only trigger confirmation. The webhook path works even if the payer closes the page. [07–09] |

### Testing and live operation

Use only the provider’s documented Test Mode flows for success and failure. Keep all receipts and metrics labelled. A live account requires merchant activation, independent secrets, its own webhook and a legitimate customer purchase. Confirm current account-specific capabilities before enabling a method.

> **Uncertain order**  
> After a timeout, first query GET /v1/orders by receipt and verify the returned amount and currency. If the result is inconclusive, freeze creation for that request and investigate. Do not assume a refund idempotency header works on orders.


<a id="s13"></a>
## Payments / From checkout to a posted payment

This is the first end-to-end feature to build. Path names below use the application prefix /api/v1 unless explicitly identified as provider operations.

| Owner and call | Local effect | Next action or recovery |
| --- | --- | --- |
| Finance · POST /requests | Create the draft using a business reference. Return its UUID and version. | Use POST /requests/{id}/link with the current version. Copy /pay#grant=… directly to the payer. |
| Payer · POST /checkout/session | Bind an expiring guest cookie to a valid grant and return the guest CSRF token. | Clear the fragment immediately. On an invalid link offer merchant support without revealing the request. |
| Payer · POST /checkout/order | Commit a single QUEUED order and a work item. Return 202. | GET /checkout/status returns READY with the public key and provider order ID when available. |
| Worker · provider Orders API | Lease work and create the order outside the transaction. Save the result in a new transaction. | After an uncertain response search by receipt before permitting any retry. |
| Browser · POST /checkout/verify | Validate callback, bind the payment ID and schedule confirmation. | A browser close may skip this step. A valid callback on its own never posts money. |
| Provider · POST /webhooks/razorpay | Verify the raw signature, commit the event ID and wake the processor. | The event may precede the browser callback. Accept a committed duplicate without another financial effect. |
| Processor · provider Payments API | Fetch current state. Lock the parent, verify the association, post exactly one journal and enqueue risk work. | If the provider is unavailable preserve pending status. A later signed event, Sync or daily comparison can resume confirmation. |
| Browser · GET /checkout/status | Read the committed result. Show confirmation or a pending explanation. | For staff, the same payment links to the request, journal and authorized risk details. |

> **Independent proof**  
> Run the flow twice on distinct real Test Mode requests. Close the browser immediately after authorization on one run. Both should converge through server-side evidence whenever the provider confirms capture.


<a id="s14"></a>
## Payments / Purchase and enrollment contract

The academy adds fulfillment to the existing payment flow. A captured course payment has two independent outcomes to verify. The books must balance and the correct learner must receive access.

| Step | Server responsibility |
| --- | --- |
| 1. Select | POST /store/orders accepts only courseId and courseVersion. Read the authenticated learner, published course and price on the server. Reject stale pricing. Create the purchase and its unique OPEN payment request in one transaction. |
| 2. Resume | Use the same command key on repeat submission. Return the existing open order or the active enrollment on a duplicate attempt. Block a new purchase while an earlier provider outcome is unresolved. |
| 3. Pay | POST /store/orders/{id}/pay verifies ownership, expiry and eligibility. Internally issue the scoped checkout session without returning a shareable grant. Then use /checkout/order, /checkout/status and /checkout/verify exactly as in the payment flow. |
| 4. Confirm | A verified capture posts once and enqueues fulfillment in the same database commit. Any mismatch, conflicting capture or late payment opens an investigation. Never grant access from a redirect or browser callback alone. |
| 5. Unlock | A worker locks the purchase and reads its latest verified payment and refund totals. For an eligible capture, upsert exactly one active enrollment and a notification. Replaying the job changes neither count. |
| 6. Recover | A paid order can briefly show “Payment confirmed, preparing your course”. Retry failed jobs. Alert staff if still locked after 60 seconds. Recompute access during daily comparison and owner-initiated sync. |

### Refunds and disputed payments

A support ticket does not reserve money. Staff inspect the ticket, initiate the exact refund through the existing finance route and link it to the ticket. Require a different approver. Retain access during a pending, rejected, failed or partial refund under the proposed demo policy.

Once processed refunds equal the entire captured price, revoke the related enrollment and deny the next lesson read, even if a background job is delayed. Check the financial state during authorization. Never let an old capture callback reactivate that purchase. A later legitimate repurchase gets its own order.

> **Duplicate charge**  
> Two different verified captures are distinct financial facts. Record both, prevent a second enrollment, flag the excess and review the correct payment for refund. Refunding only the excess must not cancel the original enrollment.


<a id="s15"></a>
## Payments / Payment states and event intake

Payment status describes provider facts. Collection state describes the merchant’s request. A single order can have several payment attempts. [06–10]

| Object | Allowed lifecycle and edge conditions |
| --- | --- |
| Collection | DRAFT becomes OPEN when a link is issued. OPEN can become PAID, CANCELLED or EXPIRED. Late or conflicting capture marks EXCEPTION and triggers investigation. Never erase a real capture. |
| Order | QUEUED, SUBMITTING, READY and PAID describe progress. UNKNOWN means remote outcome unclear. FAILED requires definitive rejection. Only a verified failure may return to QUEUED after a safe review. |
| Attempt | Record provider statuses individually. Authorized funds are pending. Capture is a durable fact. A failed attempt does not close the order. A stale failed event cannot erase a confirmed capture. |
| Refunded payment | Preserve capture and compute net from processed refunds. A first observation of a refunded payment requires verified capture history, followed by independent refund entries. |
| Ambiguity | Unknown order, conflicting account, amount mismatch or multiple captures creates an issue. Quarantine unbound money events until verified. Do not fulfil, discard, or silently attach them. |

### Webhook contract

Subscribe to payment.authorized, payment.captured, payment.failed, order.paid, refund.created, refund.processed and refund.failed. Treat event contents as snapshots. Validate the signature on the original body before parsing. Compare using the official verification mechanism and the separate webhook secret. [08–10, 13]

Store a unique provider event ID, required entity IDs, event type, time, receipt time and payload digest. In one commit, record accepted work for a worker. A duplicate event already committed receives 204. Reject malformed or unauthenticated requests. Database failure returns 503. Record unknown signed event types as ignored and alert on schema changes.

Workers fetch authoritative state, verify all bindings and lock the parent records before applying changes. Distinct event IDs for the same payment converge on the same posting key. Process a callback, an event and a reconciliation discovery through the same code.

> **Operational target**  
> Acknowledge valid events after durable acceptance in under 2 seconds at p95. Razorpay documents a 5-second timeout and a retry window of 24 hours. Monitor disabled webhooks and backfill gaps. [09]


<a id="s16"></a>
## Payments / Refunds and recoverable writes

A refund requires two people, a reservation against captured funds and a traceable outcome. Limit the first release to normal, full or partial refunds. [11–14]

### Reservation and approval

| Step | Required behaviour |
| --- | --- |
| Request | Lock the payment. Compute available = captured − processed − outstanding reservations. Require a positive integer within that balance. Save REQUESTED and an audit record in the same transaction. |
| Decision | A different authorized member reviews the amount and reason with recent MFA. Reject stale versions. REJECTED releases the reservation. APPROVED enqueues the operation and retains it. |
| Dispatch | Persist SUBMITTING before external I/O. Call POST /v1/payments/{payment_id}/refund with the authorized paise amount, normal speed and stable receipt. Persist the provider refund ID when known. |
| Pending | Map created or pending to PENDING. Keep funds reserved through UNKNOWN. Never release a reservation solely because a network request timed out. |
| Finalize | On verified PROCESSED, append the reverse-direction journal once and convert the reservation to processed. Verified FAILED releases it. Send internal alerts. The bank’s customer credit timing is a separate matter. |

### Duplicate prevention

Use a persistent client command key for LedgerFlow writes. For a provider refund, confirm support for X-Refund-Idempotency in the active integration. Use a unique stable UUID and identical request body across retries where supported. Test the header path specifically before enabling automatic replay. [14]

If the provider outcome is unclear, look up the refund by ID or list refunds for the payment. Match by stable reference and amount, never by amount alone. Keep UNKNOWN and escalate ambiguous results. With unconfirmed idempotency support, do not automatically repeat an uncertain POST.

### External changes

A dashboard refund discovered outside LedgerFlow must be recorded with external origin and an issue. Refresh gross capture and all refunds, preserve pending obligations, and block new refunds on conflicting balances. A finalized refund is never removed by editing its row.

> **Timeout policy**  
> Alert finance on a request awaiting approval for 24 hours. Only explicitly rejected requests or verified terminal provider failures release funds. Escalate unresolved provider outcomes after 15 minutes.


<a id="s17"></a>
## Finance / The double-entry subledger

Model gross captured collections and refunds for one merchant. This operational subledger has a defined boundary. It does not calculate revenue recognition, GST, bank cash or merchant profit.

| Verified event | Debit | Credit |
| --- | --- | --- |
| Captured payment | Gateway clearing, an asset representing gross funds due | Collections control, a credit account tracking gross merchant collections |
| Processed refund | Collections control for the refunded portion | Gateway clearing for the same amount |
| Authorization, failed attempt, reservation or pending refund | No journal | No journal |
| Ordinary settlement report | Comparison evidence only in this release | No journal until a separately designed bank and fee workflow exists |

### Posting contract

All money is integer paise in BIGINT columns. No float arithmetic. A journal contains a unique source key, currency, occurrence and posting timestamps and exactly two positive equal entries on distinct permitted accounts. Use the provider payment ID for a capture, and the provider refund ID for a refund.

A database posting function validates the source and creates the header and lines. A deferred constraint trigger on headers and entries checks the completed journal at commit. Reject empty, one-sided, mixed-currency, mismatched or cross-boundary postings. Revoke direct table writes from the web and worker roles.

Immutability applies after commit. An exceptional correction requires a separately authorized, reviewed maintenance procedure with an opposite journal, a reference to the original, reason and independent approval. No correction UI or SQL edits to posted amounts.

### Report definitions

| Measure | Calculation and time basis |
| --- | --- |
| Gross captured | Sum of unique captured amounts by provider event occurrence in the selected interval. Authorizations are excluded. |
| Refunds processed | Sum of unique processed refunds in their own occurrence interval. Pending amounts appear separately. |
| Net collections | Gross captures minus processed refunds in the interval. Can be negative. Excludes fees, taxes and bank settlement. |
| Open obligations | Pending refund reservations and unresolved discrepancies as of query time, clearly separate from period totals. |

> **Interpretation**  
> A balanced ledger can still contain missing or duplicated business facts. Reconciliation and unique source keys test completeness and uniqueness independently.


<a id="s18"></a>
## Finance / ACID and concurrency

The provider and database commit independently. Recover gaps with durable jobs and reconciliation. [16–18, 31]

Use one short Prisma interactive $transaction per update. Pass its transaction client through every repository. Use tagged $queryRaw for parameterized FOR UPDATE and posting calls. Keep BIGINT as bigint and serialize paise to JSON integers only after a safe-range check.

| Property | How LedgerFlow implements it | Proof to collect |
| --- | --- | --- |
| Atomicity | Commit payment change, header, entries, work item and audit together. Any failure rolls back the unit. | Force an abort before commit on an authorized test record. Confirm no partial writes and one successful recovery. |
| Consistency | Primary and foreign keys, positive paise, currency checks, source uniqueness, balanced postings and refund limits ensure valid transitions. | Compare totals and source counts after the provider journeys. Inspect rejected invalid operations. |
| Isolation | At READ COMMITTED lock the request or payment row before checking and updating contested amounts. Every refund path takes the same lock. | Two staff request more than the remaining amount together. Only a valid total may be reserved. |
| Durability | Use logged tables and durable commit settings, encrypted backups and a verified restore procedure. Keep financial operations off ephemeral storage. | Restart after commit, verify entries and compare a restored database against recorded journal totals. |

### Transaction protocol

1. Authenticate, verify scope and validate the body. Claim the command key in the same transaction as its local effect. Recheck versions after the lock. Reject key reuse with a different canonical payload.

2. For financial changes acquire rows in a fixed order. Lock the collection, then payment, then refund when relevant. Use an existing parent row to serialize decisions about child sums. Never trust a previously rendered balance.

3. Commit local result, audit and work together. Workers claim with FOR UPDATE SKIP LOCKED, commit the lease before provider I/O and require the current lease token at completion. Reclaim expired work after checking remote outcomes. Cap attempts and alert on exhausted retries.

4. Retry a complete local unit up to three times with jitter on confirmed deadlock or serialization failure (including Prisma P2034). External requests do not run inside retryable transactions. Surface persistent contention as a retriable error with a trace ID.

> **Concurrency boundary**  
> Use UNIQUE constraints as the final guard on provider IDs and source postings. Application pre-checks alone cannot protect concurrent writes.


<a id="s19"></a>
## Finance / Reconciliation and settlement

Run two separate checks. The daily activity comparison is mandatory. Settlement reporting is enabled only when the merchant can retrieve the real provider report. [07, 12, 15]

### Daily activity run

At 02:00 Asia/Kolkata compare the prior calendar day. Convert to UTC half-open bounds, safely over-fetch adjacent seconds and normalize provider timestamps before filtering. Store the exact range, mode, page checkpoints, coverage and completion time.

| Phase | Required behaviour |
| --- | --- |
| Collect | Read GET /v1/payments and /v1/refunds with from, to, count and skip. Follow all pages. Deduplicate IDs and record each page checkpoint. Re-fetch unresolved entities regardless of original creation date. |
| Compare | Full outer comparison by provider ID. Verify merchant scope, order, amount, currency, status, capture posting and processed refunds. Detect local-only, remote-only, amount, status, duplicate and journal differences. |
| Repair | Fetch missing facts through the regular verifier. Reprocess only verified events using the original source key. Keep an unresolved issue where binding is ambiguous. Never create a payment to fix a report. |
| Conclude | COMPLETE requires all pages and a coverage boundary. PARTIAL or FAILED cannot be clean. Recheck the trailing three days and all open issues every day. Retain the original run and its evidence on rerun. |

### Settlement comparison

When enabled, request GET /v1/settlements/recon/combined for a business date and follow the provider’s pagination. Group by settlement ID. Preserve debit, credit, fee, tax, adjustment type and provider reference. Compare linked payments and refunds and calculate net provider credit minus debit once. Do not subtract fees again without checking the report definition.

If access is absent, the account has no settlement, or test reporting is unsupported, show that precise state. No substitute rows. Matching a settlement report does not verify a deposit against a bank statement. Require a separate bank matching workflow for that claim.

> **Operational owner**  
> Finance checks exceptions each business day. After one business day without resolution, notify the owner. Notes preserve who investigated, what changed and when verification ran again.


<a id="s20"></a>
## Data model / Identity and collections

Use UUID primary keys, explicit foreign keys and TIMESTAMPTZ in UTC. Scope all business identifiers to the deployment’s merchant and environment. All names below are logical migration requirements.

| Table | Required columns beyond id | Rules and access paths |
| --- | --- | --- |
| merchants | display_name, environment, provider_account_ref, currency, timezone, active | Exactly one configured merchant. Immutable environment, INR and account binding. No secrets in this table. |
| members | issuer, subject, display_name, role, active, version, created_at | Unique issuer and subject. Resolve on every request. No password storage. |
| payment_requests | reference, purpose, amount_paise, currency, state, expires_at, created_by, version, created_at | Unique merchant reference. Index state and created_at. Editing amount after creation is forbidden. |
| checkout_grants | request_id, token_digest, generation, expires_at, revoked_at | Unique digest. One current generation per request. Grant lifetime cannot exceed request expiry. |
| checkout_sessions | grant_id, session_digest, csrf_digest, expires_at, revoked_at | Only one request per cookie. Validate generation and expiry before each write. |
| provider_orders | request_id, receipt, provider_order_id, state, requested_at, last_checked_at | Unique request, receipt and non-null provider ID. Never issue a second order while outcome is unknown. |
| payments | request_id, order_id, provider_payment_id, amount_paise, currency, status, captured_at, failed_at, last_verified_at, version | Unique provider ID. One row per observed attempt. Index request_id and status with occurrence time. Preserve the first verified capture. |
| refunds | payment_id, provider_refund_id, amount_paise, receipt, origin, status, requested_by, decided_by, reason, decision_note, version, timestamps | Unique external ID and receipt when present. External operations may lack a local actor. Index payment_id and status. Enforce distinct local approver. |

### Relationship rules

One request has at most one provider order and many grant generations. One order may have many payment attempts. Each captured payment can support multiple partial refunds up to its captured amount. Restrict deletion of any parent referenced by financial history. Use a separate status history for transitions.

> **Migration discipline**  
> Run Prisma Migrate with an isolated schema owner. The runtime principal cannot drop objects or change grants. Bind foreign keys to the merchant boundary if multiple merchants are ever introduced.


<a id="s21"></a>
## Data model / Journals, work and evidence

Store normalized business facts and just enough evidence to investigate a decision. Do not keep full checkout payloads or downloaded statements by default.

| Table | Core columns and invariants |
| --- | --- |
| accounts | code, type, normal_side, currency and enabled. Unique code. Provision approved INR accounts as reference configuration. |
| journals | source_type, source_id, currency, posted_at, occurred_at, reverses_id and correlation_id. Unique source pair. Unique non-null reversal reference. Append-only. |
| entries | journal_id, line_no, account_id, side and amount_paise. Unique journal and line number. Positive amount. Index account_id and journal_id. |
| status_history | entity_type, entity_id, from_state, to_state, source, evidence_id, recorded_at and event_at. Append-only timeline by entity and time. |
| commands | principal_scope, operation, command_key, request_digest, result_id, response_code, state and created_at. Unique scoped key. No link or token response bodies. |
| webhook_inbox | provider_event_id, kind, entity_refs, body_digest, received_at, state and processed_at. Unique provider event ID. Store only validated, minimal identifiers. |
| jobs | kind, subject_id, dedupe_key, state, attempts, due_at, lease_until, lease_owner and error_code. Partial unique active dedupe key. Index runnable state and due_at. |
| recon_runs | kind, business_date, window_start, window_end, state, next_page, through_at, counters and completed_at. One active run per kind and date. |
| recon_items | run_id, kind, provider_ref, settlement_ref, local_ref, observed_status, debit, credit, amount, fee, tax and evidence_digest. Amounts in paise. Deduplicate by provider line identity per run. |
| recon_issues | run_id, category, source_ref, compared_amounts, status, version and resolved_at. Index open status and age. Preserve notes in append-only recon_issue_history with actor and time. |
| audit_events | actor, action, resource, trace_id, redacted_change, reason, outcome and created_at. No updates or deletes for application roles. Export to a separate protected destination. |
| notifications | member_id, type, resource_ref, created_at, read_at and dedupe_key. Unique recipient and notification key. Filter by recipient before returning counts. |

> **Queue safety**  
> Claim small due batches with FOR UPDATE SKIP LOCKED. A lease expiry permits recovery after a crash. A lease does not make external writes safe to repeat. Reconcile uncertain operations first. [18]


<a id="s22"></a>
## Data model / Risk tables and boundaries

Design the data layer to explain what was known when the signal fired. Retain the version and evidence that produced every human-visible case.

| Table or view | Logical schema and obligation |
| --- | --- |
| risk_features | payment_id, cutoff_at, feature_version, amount_log, prior_attempts_10m, prior_failures_30m, amount_ratio, hour_bucket and missing_flags. Unique event cutoff and version. Freeze the computed input. |
| risk_input_view | Expose only opaque feature IDs, cutoff, numeric inputs and missingness to the private worker. No names, contact details, bank information, provider tokens or write privileges. |
| model_versions | version, algorithm, feature_version, code_revision, fit_window, validation_window, data_count, threshold, artifact_digest, metrics, status, approval and approved_at. One assisted version at most. |
| risk_predictions | feature_id, version, raw_score, percentile, computed_at and error_code. Unique feature and version. The model role can insert predictions, never update decisions. |
| risk_assessments | payment_id, feature_id, rule_version, model_version, evidence, priority, mode and created_at. Append evaluations per version. Preserve the evidence shown during a decision. |
| risk_cases | assessment_id, payment_id, status, priority, assignee_id, claimed_at, version and created_at. One active case per payment. Index status, priority and age. |
| risk_reviews | case_id, reviewer_id, outcome, note, evidence_version and reviewed_at. Append-only. Distinguish reviewed concern from a verified fraud label. |

### Data lifecycle

Archive immutable finance and audit records according to the merchant’s approved accounting, dispute, legal and retention policy. Define the policy before live launch. Keep financial uniqueness keys for the full related financial lifetime. Remove unnecessary identity fields when retention expires.

Pilot defaults are a 15-minute checkout session, expired grant cleanup after 24 hours, 30 days of redacted operational logs and 90 days of transient feature rows unless a case or evaluation requires retention. Store frozen case evidence separately. Purge by policy with logged counts and a legal-hold check.

> **Sensitive data**  
> Do not store PAN, CVV, OTP, UPI PIN, banking credentials or a customer’s device fingerprint. Reviewers must avoid sensitive free text. Encrypt backups and limit their access to named operators.


<a id="s23"></a>
## Data model / Academy tables and invariants

Keep course data in a dedicated TypeScript module and schema on the same PostgreSQL instance. Link to LedgerFlow by stable identifiers. Do not copy gateway secrets or create a second ledger.

| Table | Fields and constraints |
| --- | --- |
| learners | id, issuer, subject, created_at and active. Unique issuer and subject in the learner realm. Use approved display information only. A learner ID is never a staff membership. |
| courses | id, title, summary, price_paise, currency, version, state, created_by and published_at. Positive INR price subject to the same limits as payment requests. Archive instead of deleting sold content. |
| lessons | id, course_id, title, position and protected_text. Unique course and position. Enforce plain text. Keep published lesson content stable. For a materially different course publish a new edition with a new ID. |
| course_orders | id, learner_id, course_id, course_version, title_snapshot, price_paise, policy_version, reference, request_id, primary_payment_id, state, created_at and expires_at. Unique reference and unique request_id. One pending purchase per learner and course. |
| enrollments | id, course_order_id, learner_id, course_id, state, activated_at, revoked_at and reason. Unique order. Partial unique index on active learner and course. Validate learner and course against their parent order. |
| support_tickets | id, course_order_id, category, reason, reply, assigned_to, refund_id, status, version and timestamps. Limit one open ticket per order and category. Preserve staff decisions in audit history. |

### Implementation checks

Use the membership from the server session for every student query. Lock the parent row during enrollment changes. Reject a refund link unless its payment belongs to this purchase. Keep provider-specific IDs out of the student view. An archived course disappears from new sales but existing eligible students keep access.

Add a durable REFRESH_ENROLLMENT job keyed by purchase and new event. Check for a newer refund or capture before applying the target state. A failed enrollment job never rolls back a verified financial fact. Sweep for paid-but-locked and refunded-but-active discrepancies.

> **Empty installation**  
> Create no users, orders, tickets, enrollments or revenue via migrations. Publish the course once through the authenticated owner workflow. All demo activity after that comes from actual interactions.


<a id="s24"></a>
## API contract / How to read the API

The companion LedgerFlow-OpenAPI.yaml was reconstructed from this catalog. Confirm inferred fields and filter names before implementation. It describes the 59 application operations, including request and response schemas, required headers, role annotations and error shapes. It is a design contract.

### Request conventions

| Concern | Contract |
| --- | --- |
| Authentication | Same-origin secure cookies for staff and guest sessions. Obtain CSRF from /session or the grant exchange. Send X-CSRF-TOKEN on authenticated writes. Public allows bootstrap and public catalog reads. Student requires a verified learner session. |
| Access codes | O, F, R and V are alternatives. OF means owner or finance. A plus sign requires recent MFA. Guest may act only on the linked request. Provider uses signature verification. Staff includes all four roles. |
| Command identity | Use a new UUID Idempotency-Key for each business intent on protected POST and PATCH calls except logout and marking read. Reuse for a retry. Persist the key across ambiguous client failures. |
| Replay | Scope keys by actor or stable grant, operation and target. Compare canonical request digest. Return the same resource and original HTTP class on a duplicate. Return 409 if payload changes. Link issuance has a special recovery rule. |
| Filtering | Dates use ISO 8601. From is inclusive and to is exclusive. Default list range is 30 days where applicable. Report businessDate uses IST. Page size defaults to 25 with maximum 100. |
| Pagination | Use opaque cursors bound to filters and stable sort keys, usually created_at and id descending. Enforce fresh authorization on every page. Staff and guest responses use Cache-Control no-store. |
| Data types | Return UUIDs for internal records and strings for provider IDs. Return integer paise for amounts. State-changing staff forms submit a version where present. Use the latest entity after a conflict. |

### HTTP outcomes

200 reads or synchronous updates, 201 new resource, 202 accepted for processing, 204 acknowledgement. A 202 is never proof of capture. Errors use application/problem+json with code, title, status and traceId. Keep stack traces, account details and signatures out of responses.

400 invalid input, 401 invalid session or signature, 403 role or MFA failure, 404 absent or outside scope, 409 stale state or duplicate conflict, 422 business violation, 429 rate limit and 503 dependency unavailable. Supply Retry-After when known.

> **Endpoint scope**  
> The catalog covers LedgerFlow’s public application interface. OIDC redirects and private health checks are listed separately. Vendor APIs are outbound dependencies, never browser-accessible proxies.


<a id="s25"></a>
## API catalog / Staff and access

All application paths on these pages follow /api/v1. O = owner, F = finance, R = reviewer, V = auditor. Staff means any active member. A plus sign requires recent MFA.

| Method and resource | Access | Body / result | Behaviour |
| --- | --- | --- | --- |
| `GET /session` | Public | — / 200 Session | Bootstrap mode and CSRF token. Return staff identity only for a valid session. |
| `POST /session/logout` | Staff | — / 204  | Clear local session and cookies. End the identity session through the configured logout flow. |
| `GET /overview` | Staff | — / 200 Overview | Totals for the selected reporting window and outstanding work as of the response time. |
| `GET /members` | O | — / 200 MemberList | List provisioned staff, roles and account states. |
| `POST /members` | O+ | AddMember / 201 Member | Enrol a verified Keycloak subject with one role. Reject duplicate subjects. |
| `PATCH /members/{id}` | O+ | ChangeMember / 200 Member | Change role or disable a member. Require version and preserve at least one active owner. |
| `GET /integration` | O | — / 200 Integration | Return mode, last accepted webhook, queue lag and connector readiness without secrets. |
| `GET /audit` | OV | — / 200 AuditList | Browse actions by time, actor, resource and trace. Redact sensitive fields. |
| `GET /notifications` | Staff | — / 200 NoticeList | List only the signed-in member’s alerts and unseen count. |
| `POST /notifications/{id}/read` | Staff | — / 200 Notice | Mark own alert read. Repeats keep the first read timestamp. |

> **Contract detail**  
> Identity redirects use Next.js Route Handlers outside the API prefix. GET /oauth2/authorization/keycloak starts login and GET /login/oauth2/code/keycloak terminates the OIDC code flow. POST /api/v1/session/logout requires CSRF. No registration API.


<a id="s26"></a>
## API catalog / Requests and checkout

Guest = one scoped checkout session. Public does not grant access to a request. Provider requires the verified Razorpay signature. Server time and stored amount override all browser state.

| Method and resource | Access | Body / result | Behaviour |
| --- | --- | --- | --- |
| `GET /requests` | Staff | — / 200 CollectionList | Filter payment requests by status, time or exact business reference. |
| `POST /requests` | OF | CreateRequest / 201 Collection | Save unique business reference, purpose, INR amount and expiry. Return a draft. |
| `GET /requests/{id}` | Staff | — / 200 Collection | View lifecycle and checkout reference without exposing the secret link. |
| `POST /requests/{id}/link` | OF | Version / 201 Link | Issue or rotate a checkout grant for a draft or open request. Show URL once. |
| `POST /requests/{id}/cancel` | OF | VersionReason / 200 Collection | Stop new checkout sessions if unpaid. Flag any later capture for investigation. |
| `POST /checkout/session` | Public | Redeem / 200 Checkout | Redeem a high-entropy URL fragment for a short-lived scoped cookie and CSRF token. |
| `POST /checkout/order` | Guest | — / 202 Order | Get or schedule one provider order per request. Poll status until ready. |
| `POST /checkout/verify` | Guest | Callback / 202 Checkout | Validate signed checkout fields against the stored order and queue a provider fetch. |
| `GET /checkout/status` | Guest | — / 200 Checkout | Show confirmation, pending state or retry eligibility for this request only. |
| `POST /webhooks/razorpay` | Provider | Event / 204  | Authenticate raw bytes, deduplicate and persist a minimal event before acknowledgement. |

> **Contract detail**  
> Check Origin on grant exchange. Guest writes use the guest CSRF token. Link secrets are never replayed from idempotency storage. A retried issue with a lost response returns 409 LINK_ALREADY_ISSUED. Explicit rotation increments the grant version.


<a id="s27"></a>
## API catalog / Payments, refunds and ledger

Payment and refund resources are read models of verified facts. Finance requests a refund. A different owner or finance user approves it with recent MFA. The provider completes it asynchronously.

| Method and resource | Access | Body / result | Behaviour |
| --- | --- | --- | --- |
| `GET /payments` | Staff | — / 200 PaymentList | Filter by provider status, date, request or exact provider payment ID. |
| `GET /payments/{id}` | Staff | — / 200 Payment | Show attempts, posted amounts, refund reservations and linked journal IDs. |
| `POST /payments/{id}/sync` | OF | — / 202 Job | Enqueue a read-only provider refresh. Collapse outstanding jobs for the same payment. |
| `POST /payments/{id}/refunds` | OF+ | RefundInput / 201 Refund | Reserve the requested amount and record the reason. Reject excess or unresolved cases. |
| `GET /refunds` | Staff | — / 200 RefundList | List requested, submitting, pending, processed, rejected and failed items. |
| `GET /refunds/{id}` | Staff | — / 200 Refund | Show initiator, decision, provider IDs, status and error category. |
| `POST /refunds/{id}/decision` | OF+ | Decision / 202 Refund | Approve or reject once with a reason. Queue approved work or release reservation. |
| `GET /ledger/accounts` | OFV | — / 200 Accounts | Return account codes and debit and credit totals for the requested window. |
| `GET /ledger/journals` | OFV | — / 200 JournalList | Filter postings by account, source ID, type and time window. |
| `GET /ledger/journals/{id}` | OFV | — / 200 Journal | Show immutable header, entries, posting time and source references. |

> **Contract detail**  
> There is no manual balance update, direct posting or arbitrary transfer endpoint. Block access to journals for reviewers. A payment view only returns identifiers and fields allowed by its role.


<a id="s28"></a>
## API catalog / Reconciliation and risk

A run compares recorded events against provider data. A case records the human response. Reconciliation fixes missing verified facts through the normal processor. Risk review cannot create money movements.

| Method and resource | Access | Body / result | Behaviour |
| --- | --- | --- | --- |
| `POST /reconciliation/runs` | OF | RunInput / 202 Run | Schedule a bounded payment and refund comparison or an enabled settlement report. |
| `GET /reconciliation/runs` | OFV | — / 200 RunList | List runs, coverage, pages read, comparison counts and completion state. |
| `GET /reconciliation/runs/{id}` | OFV | — / 200 Run | Show a run and its coverage watermark. Never count partial runs as clean. |
| `GET /reconciliation/issues` | OFV | — / 200 IssueList | Filter open differences by run, entity ID and category. |
| `POST /reconciliation/issues/{id}/review` | OF | Review / 200 Issue | Record investigation notes or submit for recheck. Only a confirmed match can resolve a difference. |
| `GET /risk/assessments/{id}` | ORV | — / 200 Assessment | Fetch a payment’s evidence, rule hits, assessment version and model availability by payment ID. |
| `GET /risk/cases` | ORV | — / 200 CaseList | Filter queue by priority, assignee and disposition. Highest priority then oldest first. |
| `GET /risk/cases/{id}` | ORV | — / 200 Case | Read feature evidence, assignment, assessment and review history. |
| `POST /risk/cases/{id}/claim` | OR | Version / 200 Case | Claim an unassigned case. Owner may take over a stale claim with an audit entry. |
| `POST /risk/cases/{id}/decision` | OR | Disposition / 200 Case | Record reviewer outcome and reason. A reviewer must own the active claim. |
| `GET /risk/model` | ORV | — / 200 Model | Show eligibility, active version, evaluation window, health and review metrics if available. |

> **Contract detail**  
> Keep worker liveness, readiness and metrics on a private listener. Monitor Vercel through platform telemetry and synthetic session probes. Batch scoring uses a private job interface. No public model, training or debug routes.


<a id="s29"></a>
## API catalog / SkillHub student API

Public catalog reads contain only published summaries. Student means a verified SkillHub identity. Use the learner session and its CSRF token for writes. All IDs are UUIDs.

| Method and resource | Access | Body / result | Behaviour |
| --- | --- | --- | --- |
| `GET /store/courses` | Public | — / 200 CourseList | List available courses and prices. No protected text or private media URLs. |
| `GET /store/courses/{id}` | Public | — / 200 Course | Return the published description, syllabus and price version. |
| `GET /store/session` | Public | — / 200 LearnerSession | Bootstrap mode, learner identity if signed in and learner CSRF. |
| `POST /store/logout` | Student | — / 204  | End the local learner session and clear its checkout cookie. |
| `POST /store/orders` | Student | StartOrder / 201 Purchase | Snapshot price and bind the learner to one course request. Reject stale course version. |
| `GET /store/orders` | Student | — / 200 PurchaseList | Return own purchase history and pending, refunded or active access. |
| `GET /store/orders/{id}` | Student | — / 200 Purchase | View receipt reference, status and refund request for one owned order. |
| `POST /store/orders/{id}/pay` | Student | — / 200 Checkout | Resume the same unpaid request. Set scoped checkout cookie and issue checkout CSRF. |
| `GET /store/lessons/{id}` | Student | — / 200 Lesson | Recheck active enrollment and lesson ownership at every read. |
| `POST /store/orders/{id}/support` | Student | SupportInput / 201 Ticket | Request refund or flag a missing receipt, duplicate charge or access problem. No direct refund. |

> **Contract detail**  
> The pay call hands off to the existing checkout routes. Keep only one active checkout context per browser and reject a stale checkout CSRF token. Replaying a command must never reveal an old cookie or secret. Revalidate ownership and issue fresh session material.


<a id="s30"></a>
## API catalog / Course and support operations

O means owner. OF means owner or finance. A plus sign requires fresh MFA. Restrict the student identity and support notes to need-to-know personnel.

| Method and resource | Access | Body / result | Behaviour |
| --- | --- | --- | --- |
| `GET /academy/courses` | O | — / 200 CourseList | Include drafts and archived courses in the staff view. |
| `POST /academy/courses` | O+ | CourseInput / 201 Course | Create a draft with original lesson content and an INR price. |
| `PATCH /academy/courses/{id}` | O+ | Revision / 200 Course | Publish, archive or change the price by version. Preserve sold terms and lessons. |
| `GET /academy/orders` | OF | — / 200 PurchaseList | Locate an order by business reference, request ID or payment ID. |
| `GET /academy/orders/{id}` | OF | — / 200 Purchase | Inspect payment and enrollment history with the matching reference. |
| `POST /academy/orders/{id}/sync` | OF | — / 202 Job | Verify the payment and recalculate enrollment. Cannot force paid status. |
| `GET /academy/tickets` | OF | — / 200 TicketList | Filter complaints and refund requests by state and order. |
| `POST /academy/tickets/{id}/review` | OF+ | TicketReview / 200 Ticket | Record a decision. Connect a matching ledger refund when applicable. No payout here. |

> **Contract detail**  
> Ticket review can link only to the same payment and order. Start and approve refunds using the separate finance operations. Never grant a course from a browser claim, a support note or a manually changed flag.


<a id="s31"></a>
## Risk engine / Useful risk review from day one

Start with deterministic checks using actual payment attempts. Add statistical anomaly ranking only after genuine history exists. This product provides review assistance and never treats an alert as proof of fraud.

### What happens after each attempt

1. The verifier records a payment fact and creates a risk job in the same transaction. The job reads only events observed by the cutoff. Duplicate webhooks do not count as additional attempts.

2. Compute a snapshot of the amount in paise, log-transformed amount, preceding attempts and failed attempts on the same order, merchant amount ratio and local time bucket. Use an explicit missing flag when the baseline is unavailable.

3. Evaluate the versioned rule set below. Store measured values beside the thresholds. Open one case when the highest applicable priority is medium or high. Keep routine assessments available on the payment page.

4. A reviewer claims the item, checks the related events, records an outcome and submits a reason. The owner may reassign a claim after one business day. No automatic refund, freeze, payment denial or ledger edit is permitted.

### Initial pilot policies

| Signal | Proposed trigger | Action |
| --- | --- | --- |
| Repeated failures | Three distinct failed payment IDs on the same order within a 30-minute window ending at the current failure. | Medium. Show attempts and timestamps. Distinguish gateway outages. |
| Rapid attempts | Five distinct payment attempts on one order over 10 minutes including the current attempt. | Medium. Combine with repeated failures into one high-priority case. |
| Unusual amount | A captured amount above five times the median of the prior 30 days, once 30 prior captures exist. | Medium. Explain baseline size and ratio. Disable this rule for insufficient history. |
| Conflicting evidence | A captured amount differs from the bound request or the account binding fails. | Create a high-priority reconciliation issue. Do not send untrusted inputs to the model. |

> **Interpretation**  
> These thresholds are proposed tuning values, not measured fraud rates. A shared order may be retried for legitimate reasons. Record EXPECTED, CONCERN or INSUFFICIENT_DATA. Keep concerns separate from confirmed outcomes.


<a id="s32"></a>
## Risk engine / AI training and safe rollout

The first ML feature ranks unusual attempts using Isolation Forest. Use the operational review queue to measure usefulness before considering a more complex model. [23–24]

### Data and model gates

| Gate | Proposed release rule |
| --- | --- |
| Cold start | Display RULES and the count until at least 200 authorized live attempts span at least 30 days. This pilot threshold is a minimum for review, not evidence of statistical validity. |
| Fit | Use an older training window with enough variation. Compute features as of the event. Exclude outcomes, later refunds, case decisions, raw identities and all Test Mode data. Keep attempts from one order in one split. |
| Validate | Hold out the latest 20% by time. Fit transforms on training only. Skip activation for constant features, excessive missingness, too few independent orders or unstable results. |
| Score | Store raw score_samples and invert the training reference rank so a larger percentile means more unusual. Report percentile and observed factors, never a probability of fraud. [23] |
| Shadow | For at least two weeks compare predictions with rule outcomes, independent reviewer sampling and actual review capacity. Save evidence. Model results stay out of the working queue. |
| Assist | Require owner sign-off, version digest, documented review and rollback plan. Consider only the top 5% of anomaly ranks, capped at three additional cases per day. Tune to measured review burden. |

### Operating the model

A private Python process reads new feature rows and writes predictions every five minutes. The Node.js worker validates model and feature versions, score range and freshness. Owner-reviewed deployment uses a restricted operator command to register or retire a version. No endpoint accepts an uploaded model.

Track coverage, missingness, inference time, queue rate, confirmed concerns among reviewed top K, reviewer disagreement and time to disposition. Report denominators. Do not report precision or recall for fraud without verified labels and representative coverage.

> **Failure behaviour**  
> On a scoring error, stale input, excessive drift or artifact mismatch, return to rules, mark DEGRADED and alert the owner. Keep payments and postings available. Any later LLM summary must use redacted evidence and cannot take actions.


<a id="s33"></a>
## Protection / Security requirements

Use provider-controlled payment entry and a small authenticated surface. Test authorization on every object, action and field. UI visibility is a usability feature. [19–22, 27]

| Control | Implementation and release test |
| --- | --- |
| Staff sign-in | Use Keycloak authorization code flow with PKCE, state, nonce, exact redirect URI, issuer and audience checks. Enforce MFA for all staff. Provision the first owner by verified issuer and subject through a one-time operator command. Disable automatic enrolment. |
| Fresh decisions | Require verified MFA within five minutes for approvals, refund requests and membership changes. Request fresh authentication through the OIDC flow and verify its time and assurance. Fail closed if the required evidence is missing. |
| Sessions | Keep tokens server-side. Use Secure, HttpOnly, SameSite=Lax host-only cookies with Path=/. Rotate at login, revoke on suspension and re-evaluate membership each call. Default staff idle timeout 20 minutes, absolute duration 8 hours. |
| Guest access | Generate a random 256-bit grant, persist its digest, exchange via POST and erase the fragment before any external script loads. Limit it to one request. Reissue revokes prior generations. Expired links block new checkout. A previously issued session may read final status until it expires. |
| Request integrity | Same-origin only, CSRF protection for cookie writes, Origin validation for guest exchange, no wildcard CORS. Exempt only the signed webhook from browser CSRF checks on its dedicated provider route. Reject oversized and malformed bodies. |
| Input and output | Bind allowlisted DTOs, apply length and range limits, use parameterized SQL and escape untrusted output. Do not render arbitrary markup in reasons. Hide cross-scope resources and log authorization denials. |
| Browser and edge | TLS, HSTS after HTTPS validation, no-referrer, nosniff and a restrictive CSP. Permit only the vendor origins needed by tested Checkout. Prevent framing of LedgerFlow. No analytics, chat widgets or session replay on /pay. |
| Abuse controls | Start with 10 guest exchanges per minute per IP, 5 order calls per minute per grant and 5 refund commands per minute per actor. Tune for shared networks. Separate webhook capacity so legitimate retries can reach the inbox. |

> **Confirmation test**  
> A payer cannot change an amount, access another request or turn a signed browser result into a paid receipt. A suspended staff session cannot approve a previously opened refund.


<a id="s34"></a>
## Protection / Data handling and company launch

A company needs controlled deployment, support ownership and explicit approval before taking live payments. This PRD does not certify legal, regulatory or PCI compliance.

### Production gates

| Owner | Evidence required before enabling live credentials |
| --- | --- |
| Merchant principal | Confirm the business is collecting for its own goods or services, has an activated account and is authorized to use the selected methods. Document who handles complaints, refunds, disputes and chargebacks. |
| Engineering owner | Separate TEST and LIVE at the credential, hostname, database, logs, backups, secrets and model-store levels. Pin the expected merchant account. Refuse mismatched mode at startup. Never offer a mode switch in a browser. |
| Security reviewer | Verify TLS and CSP, dependency maintenance, access logging and incident contacts. Document gateway script inventory and confirm PCI scope with the acquirer or qualified adviser. Hosted entry alone is insufficient to claim eligibility. [22] |
| Privacy owner | Approve data purposes, lawful basis, customer notice, deletion and access workflow, retention schedule, processor contracts, allowed locations and incident procedure. Check the current Indian data protection commencement schedule. [26] |
| Finance owner | Sign off account mapping, reporting cutoffs, chargeback escalation, independent refund approvals, handling of manual provider changes and a real settlement comparison procedure. |
| Business adviser | Review current RBI requirements and provider terms for this exact funds flow. Adding multi-merchant collection, custody, payouts or aggregation changes the product boundary and requires a new review. [25] |

### Secrets and evidence

Use a managed secret store or locked deployment secrets. Only the key ID reaches Checkout. Keep secrets out of Next.js public variables, repositories, logs and stack traces. Maintain a key inventory and rotate before expiry or after exposure. Account for prior webhook secrets during documented retries.

Log actor ID, role, target, reason code, trace ID, environment and outcome. Never log grants, authorization headers, request bodies, full personal details or payment credentials. Limit audit access and export protected copies away from the application host.

> **Go-live veto**  
> If the company lacks a second approver, privacy review, recoverable backups, merchant authorization or a named incident responder, continue in Test Mode. A portfolio demonstration needs none of the company’s live records.


<a id="s35"></a>
## Operations / Reliability and deployment

Use one reproducible application build. The first pilot can run on one small host with managed PostgreSQL and a private network. Document the resulting single-host availability risk.

### Environment and deployment

| Layer | Operational requirement |
| --- | --- |
| Development | Run Next.js and the Node worker separately. Compose supplies PostgreSQL and Keycloak. Use a fixed public HTTPS callback for real Test Mode webhooks. Keep admin and database ports private. |
| Self-hosted alternative | Caddy terminates TLS for Next.js. Run workers, monitoring and optional Python privately. |
| Configuration | Validate APP_MODE, PUBLIC_ORIGIN, DATABASE_URL, OIDC_ISSUER, OIDC_CLIENT_ID, RAZORPAY_KEY_ID and EXPECTED_ACCOUNT_ID with Zod. Isolate credentials by process. Only migrations receive DIRECT_URL. Settlement and ML default off. |
| CI and release | Require type checks, Vitest, Prisma Migrate on fresh PostgreSQL, OpenAPI validation, dependency and secret scans, builds and first-party Playwright tests. Pin image digests. Keep provider writes operator-controlled. |
| Recovery | Keep encrypted backups separate from the host. Pilot targets are at most 24 hours of data loss and 4 hours to restore. For live use require point-in-time recovery, a tested tighter target agreed by finance and a successful recovery drill. |

### Monitoring and failure playbook

Measure capture-to-post delay, API latency, invalid signatures, unresolved orders, refund reservations, webhook age, worker backlog, ledger imbalance, discrepancies, database capacity and scorer lag. Expose aggregate metrics without customer or transaction ID labels.

On imbalance or conflicting money facts, pause new risky commands, keep valid webhook intake available and contact finance. Preserve evidence, restore or repair from verified provider facts, rerun reconciliation and require independent approval before resuming.

On downtime or a disabled webhook, repair the endpoint, re-enable delivery and backfill all affected activity from the last verified watermark. After restoring any database, keep external writes paused until uncertain orders and refunds are matched.

> **Retry policy**  
> For safe reads, use bounded exponential backoff with jitter, honour rate limits and park work after five failed attempts. A support operator may requeue verified read jobs. Never reissue uncertain financial writes from a generic retry queue.


<a id="s36"></a>
## Operations / Deploy the demo with Vercel

Share one stable Vercel production URL for the portfolio demo. Here “production” means the published web URL. Razorpay stays in TEST. Deploy durable workers separately. [28–30, 32]

| Deployment | What to run and how to connect it |
| --- | --- |
| Vercel | Deploy the repository root. Generate Prisma Client before next build. Serve pages, OIDC and Route Handlers on one stable origin. Place functions near PostgreSQL. |
| Worker host | Run a supervised Node.js container outside Vercel. Schedule jobs with unique database keys and renewable leases. No in-request timers or post-response financial work. Host Keycloak separately over HTTPS. |
| Managed PostgreSQL | TLS, restricted access, backups, pooled runtime connections and direct migration access. Reuse one bounded pool per warm instance. Budget across web concurrency, workers and operational headroom. |
| Python worker | Optional private scheduled container. Use only the restricted feature view. Keep the public demo rules-only until the documented eligibility gate is met. Never train from public Test Mode activity. |

### Routing checklist

1. Apply backward-compatible Prisma migrations once in a protected release job. Roll out compatible workers and web, drain old consumers before destructive changes. Keep builds independent of private data.

2. Set PUBLIC_ORIGIN to the stable Vercel HTTPS URL. Register both exact OIDC callbacks on that domain. Configure explicit redirect URLs. Issue host-only cookies without the Domain attribute. Test login, logout, fresh MFA, CSRF and cookie isolation through the final domain.

3. Register PUBLIC_ORIGIN plus /api/v1/webhooks/razorpay in Test Mode. Allow provider delivery through deployment protection on this path only. Verify bounded raw bytes before JSON parsing and acknowledge only after inbox and job commit.

4. Scope secrets to runtime and environment. No NEXT_PUBLIC_ secrets. Isolate previews and disable checkout there. Use Cache-Control: private, no-store for sensitive routes. Observe request limits, timeouts and connection saturation.

> **Launch check**  
> Use a private browser window and a phone to complete the flow. Check account plan terms, host uptime and provider permissions before sharing. If the API is unavailable, show a truthful service message and disable payment.


<a id="s37"></a>
## Verification / Acceptance tests with real records

Use controlled Test Mode sessions, authorized accounts and genuine provider-returned records. Do not generate financial fixtures, send made-up webhooks or use live funds for fault testing.

| ID and scenario | Procedure and pass condition |
| --- | --- |
| T01  Empty install | Migrate an empty database. Only reference configuration exists. Charts show no data, balances derive from no postings and ML reports its eligibility status. |
| T02  Successful collection | Create a request manually, complete Razorpay Test Checkout and match provider IDs to the dashboard. One capture journal balances. Browser, worker and reconciliation agree. |
| T03  Abandoned or failed | Use a provider-supported failure flow or close checkout. No receipt or journal for an uncaptured attempt. A later verified capture is processed even without the browser. |
| T04  Redelivery | Reprocess a retained, verified inbox reference using the same worker. Also request sync and run reconciliation. There is still one journal. Verify actual redelivery where supported. |
| T05  Refund race | Use two authorized sessions to request competing amounts exceeding available funds on a real test capture. Confirm the aggregate reservation cannot exceed the captured balance. |
| T06  Two people | Attempt self-approval and a stale version. Both must fail. A distinct approver confirms a partial refund. Compare the final state with Razorpay and verify a single balanced refund journal. |
| T07  Timeout | On a controlled test deployment interrupt the worker after provider submission. Recover the actual remote result from the provider before permitting another command. Log unresolved cases. |
| T08  Reconciliation | Compare a real interval with all pages. Interrupt a run to confirm PARTIAL coverage. Resume it. A missed event is recovered through verification without duplicate journals. |
| T09  Authorization | Check payer isolation with two valid grants, role restrictions, session suspension, denied untrusted origins, absent CSRF and missing webhook signatures. No forbidden operation changes money. |
| T10  Durability | Restart after posting. Restore an encrypted backup in isolation with outbound writes blocked. Verify balances, journal keys, event coverage and unresolved work. |

> **Evidence pack**  
> For each run retain mode, build revision, UTC time, tester, redacted reference, expected result, observed result and pass or fail. Where an account cannot exercise a feature, label it untested and keep it disabled.


<a id="s38"></a>
## Verification / Performance, AI and release

Keep evidence reproducible. Browser concurrency, database contents and provider volume are different observations. A report must state what was actually exercised.

| ID and scenario | Execution and release condition |
| --- | --- |
| T11  Latency | Use 5–10 consenting staff or payer sessions against existing authorized records. Exercise read-only pages, capture p50 and p95, error counts and sample size. Avoid automated charges and load against the provider. Report smaller runs accurately. |
| T12  Workers | Measure receipt to posting for the test captures that actually occurred. Compare provider counts against ledger counts. No journal imbalance, duplicate source key or successful self-approval is acceptable. |
| T13  Cold start | Run the feature extractor on authorized records with ML disabled. Missing baseline is explicit. A new organization must show rules-only status and no AI performance claims. |
| T14  Review | Trigger a real rule condition through supported checkout actions when available. Inspect the measured values, claim a case, close it and check audit history. If unavailable, leave the scenario unverified. |
| T15  Shadow model | Only after the history gate, compare the registered model against a chronological holdout and independently reviewed outcomes. Test fallback by stopping the scorer. No payment path may depend on the model. |
| T16  Usability | Check mobile checkout, keyboard-only review, visible error states, no data after logout, low-bandwidth retries and clear Test Mode labels on all payment surfaces. |

### Definition of done

The student release requires the checkout-to-journal path, refund decisions, race handling, recovery, operational reconciliation, rules, audit and a test report. Include a screen recording of a complete authorized Test Mode journey, a deployment diagram, migration instructions and a short incident walkthrough.

The optional live release requires separate sign-off. Model-assisted triage is a later milestone. Keep deployment documentation honest about which controls and tests are complete. Never add artificial activity to reach a target.

> **Résumé wording after testing**  
> Describe the specific verified flow and test scope. For example, state that you implemented a double-entry payment subledger and tested retry recovery with Razorpay Test Mode. Add measured figures only when the evidence is available.


<a id="s39"></a>
## Verification / Company demo and acceptance

Run this five-minute walkthrough on the deployed Test Mode URL. Keep a learner browser and a separate private staff browser. Never share admin credentials with a visitor.

| Time | What to demonstrate | What the audience can verify |
| --- | --- | --- |
| 0–1 min | Open SkillHub, select Web APIs for Beginners, sign in and confirm the purchase. | The amount comes from the published course. The protected lesson is still locked. |
| 1–2 min | Use Razorpay’s official test payment flow. Wait for confirmation and copy the business reference. | The same reference appears on the student’s order and staff lookup. No real funds move. |
| 2–3 min | Open the lesson. In LedgerFlow, find the purchase and open the journal. Request a sync. | One active enrollment, one capture and equal debit and credit. Sync does not duplicate the posting. |
| 3–4 min | Show reconciliation coverage and the payment’s risk evidence. If unavailable, explain what is pending. | No invented fraud alerts or false “clean” report. An empty review queue is valid. |
| 4–5 min | Submit a refund ticket. Have a second authorized staff member approve the finance request if available. | Pending is visible until provider confirmation. After a verified full refund, reload the protected lesson to demonstrate access denial. |

### Additional release tests

T17. Submit Buy twice, refresh and close the browser while payment completes. Reopen My Orders. Reuse the purchase and prove that verified capture restores access without relying on the browser.

T18. Try the lesson before payment, as a different signed-in learner and after a full refund. Check that each request is denied and no private content appears in cached HTML or JavaScript.

T19. Check pending, partial and full refund outcomes where Test Mode supports them. Reprocess the capture reference after a full refund and confirm access stays revoked. Record any unsupported test as unverified.

T20. Verify the stable Vercel URL, both login redirects, mobile checkout, direct webhook and stale-session recovery. Confirm previews cannot access live credentials or real company data.

> **Presenter fallback**  
> If the provider is slow or the second approver is absent, show the genuine pending state. A redacted recording of a prior test may be shown separately and clearly identified as a recording.


<a id="s40"></a>
## Build plan / Implementation sequence

An indicative 13–15 week part-time build for one student. Advance by exit criteria. Merchant approval and sufficient live history are external dependencies with no promised completion date.

| Stage | Deliverable | Exit criterion |
| --- | --- | --- |
| Week 1 | Create repository, Compose, Prisma Migrate, local identity, roles and first owner. | Real staff can sign in. Empty UI and permission checks work. |
| Weeks 2–3 | Build payment requests, guest access, server orders, hosted checkout and event intake. | One real Test Mode payment reaches the database. A failed attempt remains unpaid. |
| Weeks 4–5 | Implement posting function, source uniqueness, recovery, journals and audit. | Trace one capture from request to matching ledger entries after a restart and repeated verification. |
| Week 6 | Add refund reservations, independent decisions and processed refund journals. | Two actors complete a partial refund and verify concurrent reservation limits. |
| Week 7 | Build daily activity reconciliation, discrepancy review and internal notifications. | A failed or incomplete run never appears clean. Reruns do not duplicate postings. |
| Week 8 | Implement measured features, deterministic rules, reviewer queue and model readiness. | A reviewer can inspect actual evidence. Data sufficiency gate and offline scorer interface are in place. |
| Weeks 9–10 | Harden authorization, monitoring, backup recovery, documentation and deployment. | Complete the acceptance record and publish a sanitized, truthful demo. |
| Weeks 11–12 | Contingency, company feedback, optional settlement report and risk experiments where eligible. | Release only verified capabilities. Defer features blocked by permissions or data availability. |
| Weeks 13–15 | Publish SkillHub, integrate learner orders, verify fulfillment, deploy the web app on Vercel and rehearse the walkthrough. | Pass T17–T20. Share the public URL only after the private access checks. |

### Product decisions still requiring a company

Confirm the target merchant’s line of business, refund authority, operating hours, transaction limits, accepted payment methods, escalation contacts, retention obligations and actual reconciliation reports. Confirm whether any other application shares the gateway account before importing records.

> **Start here**  
> Build one complete collection with one real Razorpay test order, one signed provider event and one balanced journal. This proves the core architecture before investing in dashboards or ML.


<a id="s41"></a>
## References / Payments and events

Select a source title to open the original documentation. Bracketed numbers in the requirements refer to this register.

| Ref | Source | What to verify |
| --- | --- | --- |
| 01 | [Razorpay · Account setup](https://razorpay.com/docs/payments/set-up) | Test versus live credentials, onboarding and actual money movement. |
| 02 | [Razorpay · Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps) | Server-created orders, browser integration and signature verification. |
| 03 | [Razorpay · Node.js SDK](https://github.com/razorpay/razorpay-node) | Server-side gateway integration. |
| 04 | [Razorpay · Create an order](https://razorpay.com/docs/api/orders/create) | Payment amount in subunits and receipt constraints. |
| 05 | [Razorpay · Fetch orders](https://razorpay.com/docs/api/orders/fetch-all) | Search for a prior order by receipt after an uncertain write. |
| 06 | [Razorpay · Capture settings](https://razorpay.com/docs/payments/payments/capture-settings) | Automatic capture and the distinction between authorization and capture. |
| 07 | [Razorpay · Payments API](https://razorpay.com/docs/api/payments/fetch-all-payments) | Paginated activity and entity verification via GET /v1/payments/{id}. |
| 08 | [Razorpay · Payment events](https://razorpay.com/docs/webhooks/payments) | Payment event snapshots and delayed state changes. |
| 09 | [Razorpay · Webhook delivery](https://razorpay.com/docs/webhooks/best-practices) | Acknowledgement timeouts, retry schedule and disabling behaviour. |
| 10 | [Razorpay · Verify webhooks](https://razorpay.com/docs/webhooks/validate-test) | Raw-body verification, event IDs and delivery order. |
| 11 | [Razorpay · Normal refunds](https://razorpay.com/docs/api/refunds/create-normal) | Payment reference, amount and refund creation. |
| 12 | [Razorpay · Refund listing](https://razorpay.com/docs/api/refunds/fetch-all) | Provider history, pagination and date filters. |
| 13 | [Razorpay · Refund events](https://razorpay.com/docs/webhooks/refunds) | Created, processed and failed states. |
| 14 | [Razorpay · Idempotency guidance](https://razorpay.com/blog/payment-gateway-webhooks-india) | Vendor engineering guidance on refund retries. Confirm the active account and SDK contract before auto-retry. |
| 15 | [Razorpay · Settlement report](https://razorpay.com/docs/api/settlements/fetch-recon) | Combined settlement reconciliation API and report fields. |

> **Review point**  
> Vendor terms and supported payment methods can change. Recheck the selected account, SDK and API behaviour before deployment.


<a id="s42"></a>
## References / Operations and governance

Select a source title to open the original documentation. Bracketed numbers in the requirements refer to this register.

| Ref | Source | What to verify |
| --- | --- | --- |
| 16 | [PostgreSQL · Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html) | Atomic changes, visibility and durable commit. |
| 17 | [PostgreSQL · Isolation](https://www.postgresql.org/docs/current/transaction-iso.html) | Isolation behaviour, anomalies and full-transaction retries. |
| 18 | [PostgreSQL · Locking](https://www.postgresql.org/docs/current/explicit-locking.html) | Row locks and deadlock prevention. |
| 19 | [OWASP · API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) | Resource, property and function-level authorization. |
| 20 | [OWASP · CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Browser session protection for unsafe methods. |
| 21 | [Keycloak · Administration](https://www.keycloak.org/docs/latest/server_admin/) | MFA, authentication flows and session configuration. |
| 22 | [PCI SSC · FAQ 1588](https://www.pcisecuritystandards.org/faqs/1588/) | Embedded payment page security and assessment scope. |
| 23 | [scikit-learn · Isolation Forest](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html) | Meaning and direction of anomaly scores. |
| 24 | [scikit-learn · Common pitfalls](https://scikit-learn.org/stable/common_pitfalls.html) | Preventing leakage between training and evaluation. |
| 25 | [RBI · Payment aggregators](https://rbi.org.in/notifications/master-direction-regulation-payment-aggregator-pa-updated-november-11-2026-12896) | Review funds flow and proposed business scope with an adviser. |
| 26 | [MeitY · DPDP commencement](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) | Official phased commencement notification. Recheck current law before launch. |
| 27 | [OWASP · Session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Cookie attributes, expiration and session lifecycle. |
| 28 | [Next.js · Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) | Same-origin HTTP entry points. |
| 29 | [Vercel · Function runtimes](https://vercel.com/docs/functions/runtimes) | Choose the web deployment separately from long-running backend services. |
| 30 | [Vercel · Variables](https://vercel.com/docs/environment-variables) | Isolate preview, development and production configuration. |
| 31 | [Prisma · Transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) | Transaction scope and conflict retries. |
| 32 | [Prisma · Vercel](https://www.prisma.io/docs/orm/prisma-client/deployment/serverless/deploy-to-vercel) | Build-time client generation. |

> **Review point**  
> These sources inform the technical design. Workload limits, ML gates and rollout targets are proposed product decisions. They are not compliance certifications or benchmark results.
