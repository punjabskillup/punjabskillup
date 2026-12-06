# Phase 9: Live-Class Automation (Optional)

## Goal
Optionally automate meeting creation through an approved provider.

## In scope
Provider adapter for Google Meet or Zoom only after pricing/capability approval; provider calendar events, join URLs, recording status.

## Out of scope
Default shipping of paid provider; hosted RTC; Frappe/Zoom code copy.

## Dependencies
Phase 4 accepted; explicit user approval and cost ADR update required.

## Frappe reference
Adapt provider abstraction and Zoom/Google account concepts; skip Frappe credentials storage patterns.

## Data model changes
Optional provider credentials references must remain server-managed; add provider event/recording identifiers to `lecture_sessions` or sealed provider metadata.

## Server/API changes
OAuth/service adapter, webhook verification, job retry if provider supports it, audit and credential revocation.

## UI changes
Choose provider only if configured; display clear provider failure.

## Permissions
Course owner/instructor schedule; assistant view only.

## Tests to write first
Mock provider create/update/cancel, webhook replay, credential denial, and manual-link fallback.

## Acceptance criteria
1. Manual-link mode remains functional.
2. Provider secrets never reach browser.
3. Recording attachment updates the same session.
4. Provider failure does not create duplicate sessions.
5. Landing unchanged.

## Manual QA checklist
Create/cancel/reschedule, provider outage, recording attach, credential revoke.

## Rollback plan
Set provider to manual and disable automation routes.

## Cost impact
Provider-dependent. Zoom commercial threshold and exact Google Meet API requirements are UNVERIFIED.

## Estimated effort
2–3 review sessions.

## Ready-to-paste implementation prompt
Do not implement unless explicitly approved after provider cost verification. Preserve manual mode. Stop after report.

