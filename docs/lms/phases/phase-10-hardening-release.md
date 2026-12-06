# Phase 10: Hardening and Release

## Goal
Run final security, load, accessibility, operations, backup, and cost validation.

## In scope
Security review, k6 100-user load test, accessibility basics, migration rehearsal, backups, monitoring, cost report, documentation, release checklist.

## Out of scope
New product features.

## Dependencies
All approved required phases; optional Phase 9 only if approved.

## Frappe reference
Validate Frappe-inspired permissions and workflows against original concepts; no copy.

## Data model changes
Only fixes found by migration/load/security review, each additive and reversible.

## Server/API changes
Rate limiting, consistent errors, Zod, secret build check, signed URLs, audit, health, and structured logging.

## UI changes
Final empty/loading/error/a11y/mobile states only.

## Permissions
Full matrix test generation and RLS audit.

## Tests to write first
k6 100 VUs/10 minutes for login/dashboard/timeline/lesson/quiz/assignment/payment mock; Playwright role flows; axe/WCAG 2.2 smoke; landing screenshots.

## Acceptance criteria
1. k6 p95 under 800 ms and error rate under 1%.
2. No connection exhaustion.
3. No secrets in client bundles.
4. WCAG 2.2 AA basics pass or each issue is documented.
5. Migration rehearsal and rollback pass.
6. Backup and restore are documented.
7. Landing screenshots pass at 390, 768, and 1440 px.
8. Cost report includes free-tier crossings and cheapest paid remedy.

## Manual QA checklist
Final role flows, MFA/admin, landing, mobile, refund, privacy, and provider fallbacks.

## Rollback plan
Application rollback to previous release plus forward-only DB rollback where safe; never destructive production rollback.

## Cost impact
Publish launch/100-user/3x-growth INR estimates and paid thresholds.

## Estimated effort
3–5 review sessions.

## Ready-to-paste implementation prompt
Run Phase 10 only after all required dependencies. Do not add features. Produce the full security/load/a11y/cost report and stop after release approval.

