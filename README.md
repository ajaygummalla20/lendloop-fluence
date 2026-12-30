# LendLoop — Fluence take-home

Borrow what you need. Lend what you don't. Neighborhood tool-lending board:
Next.js (App Router, TypeScript) + Clerk auth + Convex data/backend + n8n automation.

## Run locally
1. `cp .env.example .env.local` and fill real Clerk + Convex keys.
2. Clerk: create app, add JWT template named **convex**, copy issuer domain to
   Convex env `CLERK_JWT_ISSUER_DOMAIN`. Set Convex env `N8N_WEBHOOK_SECRET`,
   `N8N_REQUEST_WEBHOOK_URL`.
3. `npx convex dev` — generates real `convex/_generated/*` (placeholders in repo
   only let the app build/typecheck before codegen) and deploys schema/functions.
4. `npm install && npm run dev` → http://localhost:3000
5. n8n: `docker compose up` → http://localhost:5678, import the three JSON files
   in `n8n/` (error handler first, then set it as Error Workflow), set env
   `N8N_WEBHOOK_SECRET` + `CONVEX_SITE_URL`, activate workflows.
6. Promote an admin: Convex dashboard → `users` table → set `role:"admin"`
   (never client-settable). Admins can remove any listing, view all loans
   (`requests.allLoansAdmin`), mark Trusted Lender (`users.setTrustedLender`).

## What's implemented
- Public page: company name/tagline, read-only tool list (name + category +
  availability only, **no owner details**), category filter, Clerk sign-in button.
- Authenticated dashboard: list tool (name/category/condition/description),
  all tools with availability + category data, request borrow for date range,
  My listings / My requests / Incoming requests, approve/decline, mark returned,
  automation activity feed (bonus).
- RBAC enforced **in Convex functions**, not just UI: users edit/delete only own
  listings, only lender/admin decides requests, admin overrides + trusted lender.
  Role defaults to `user` on first sign-in (`users.ensure`).
- n8n workflow 1 `request-notification.json`: webhook on request create/decide,
  HMAC-SHA256 signature verified in workflow, minimal fields (ids + status),
  mock notify node (swap for email/Slack), retry-on-fail ×3, error workflow.
- n8n workflow 2 `overdue-reminders.json`: daily 09:00 cron → signed GET
  Convex `/overdue` → mock reminder → signed POST `/reminder-sent` write-back
  with per-loan-per-day idempotency key; retries ×3, error workflow.
- `error-handler.json`: Error Trigger → log/alert node so failures never silent.
- Idempotency: request create + reminder write-back dedupe on idempotency keys;
  webhook payloads HMAC-signed both directions; secrets only in env/credentials,
  never in code or exported workflow JSON.

## Security & data-minimisation decisions
- Public query returns name/category/availability only; owner identity, condition
  and description require sign-in. Automation payloads carry ids/status, no PII.
- Every mutation re-checks identity + ownership/role server-side (Convex);
  UI hiding is never the control. Admin role is dashboard-granted only.
- Webhooks: HMAC-SHA256 shared secret, verified before processing; write-backs
  idempotent so n8n/Convex retries can't duplicate reminders or requests.
- Dates validated (end ≥ start), own-tool borrowing rejected, unavailable tools
  can't be requested, decided requests can't be re-decided.

## Verification (no real Clerk/Convex keys)
- `npm test` — 3/3 pass (RBAC rules, HMAC roundtrip/tamper, idempotency keys).
- `npm run build` — passes with placeholder Clerk/Convex env (Next 15.5,
  routes `/`, `/dashboard`, `/sign-in`).
- Not verified live: Clerk sign-in flow, Convex deployment/codegen, n8n import
  execution — all need real accounts/keys (none created for this submission).
  Convex `_generated` files are documented placeholders until `npx convex dev`.

## Production note — what I'd change
Real Clerk/Convex projects + codegen; Convex auth via Clerk JWT template in CI;
email/Slack nodes with verified recipient lookup server-side (never expose emails
to n8n payloads beyond need); rate limiting + abuse checks on request creation;
pagination/indexed overdue query instead of collect+filter; audit log table;
observability (Sentry/Datadog) + alerting on error workflow; E2E tests with
seeded Clerk test users; data retention/erasure policy; backups and a staging
Convex deployment; secrets rotation runbook.
