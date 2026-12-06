# Phase 0: Safety Net

## Goal
Create regression evidence and repository safeguards before application changes.

## In scope
Baseline screenshots at 390, 768, and 1440 px; Playwright signed-out landing checks; unit/route characterization tests for existing auth, catalog, AI entry points, payments, and admin security; branch/CI guidance; FROZEN.md approval copy.

## Out of scope
No production code or landing-page changes.

## Dependencies
None.

## Frappe reference
Adopt Frappe's test-heavy/live regression discipline where practical; skip Frappe framework specifics.

## Data model changes
None.

## Server/API changes
No production API changes. Test and CI configuration only.

## UI changes
No application UI changes.

## Permissions
No permission changes.

## Tests to write first
- Signed-out `/` visual snapshots and a response/header assertion.
- Existing Google callback happy/error cases.
- Existing `/manage` signed-out and normal-user 404 behavior.
- Existing course thumbnail and catalog behavior.
- Existing payment verification helper idempotency, if separable without secrets.
- Existing AI route enrollment guards, where testable.

## Acceptance criteria
1. Baseline screenshots exist for 390, 768, and 1440 px.
2. Landing snapshot tests detect CSS or markup regressions.
3. Existing unit and security tests remain passing or are documented as skipped.
4. `npm run lint`, `npm test`, `npm run build`, and applicable Playwright tests are recorded.
5. CI configuration, if added, does not run against real secrets or production data.
6. `FROZEN.md` identifies every landing-only path and asset found.

## Manual QA checklist
- Open `/` signed out and compare to screenshots.
- Open sign-in dialog and cancel with Escape.
- Verify Google sign-in callback still reaches the existing dashboard.
- Verify `/manage` is not discoverable and returns 404.

## Rollback plan
Remove test/config files and restore only files changed for tests; application code remains unchanged.

## Cost impact
₹0 with existing/test runner tooling.

## Estimated effort
1–2 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 0 only. Do not modify application behavior or landing-page files. Add baseline tests/screenshots and CI checks described in this document. Use existing Vitest and Playwright commands. Stop after the phase report and wait for approval.

