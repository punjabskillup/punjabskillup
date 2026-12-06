# Phase 1: Identity and Roles

## Goal
Add complete registration/login UX and protected multi-role identity without weakening existing Google auth.

## In scope
Email/password registration, verification resend, login, forgot/reset, logout, friendly errors, rate limiting, user_roles, role helpers, role switcher, redirect priority, route guards, role shells, and instructor application.

## Out of scope
Paid roles, MFA implementation beyond existing admin hardening, and bot protection unless its free tier is approved.

## Dependencies
Phase 0 accepted.

## Frappe reference
Adapt Frappe's role separation and course creator/student roles; skip Frappe users and framework permissions.

## Data model changes
Additive `user_roles`, instructor applications/approvals, helper functions `has_role()`, `is_admin()`, and no-user-writable role policies. Preserve `admin_users` bootstrap compatibility until migration is verified.

## Server/API changes
Supabase auth server routes; `auth.getUser()` only; Zod validation; auth and reset rate limits; audit role grants; 404 for unauthorized routes.

## UI changes
Keep landing sign-in dialog unchanged. Add registration/reset screens and shared student/instructor/admin shell placeholders.

## Permissions
Student self-enroll only; instructor application only; administrator grants via trusted SQL and approval workflow.

## Tests to write first
Role helper/RLS matrices, redirect priority, unauthorized 404s, registration/verification/reset Playwright flows, role elevation denial, and existing landing regression.

## Acceptance criteria
1. Student, instructor, and administrator redirects follow priority.
2. Users can hold multiple roles and switch where authorized.
3. No UI/API can grant administrator or arbitrary role.
4. Existing Google sign-in remains working.
5. Landing-page gate passes.

## Manual QA checklist
Google login, email verification, forgot/reset, logout, role switch, unauthorized route, and instructor application.

## Rollback plan
Disable new routes and helper rollout; keep legacy admin and profile role compatibility until migrations are reverted in reverse order.

## Cost impact
₹0; optional Turnstile only if free-cost terms are approved.

## Estimated effort
2–3 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 1 only after Phase 0 approval. Preserve the landing page and existing Google auth. Begin with failing role, route, and auth tests. Stop with a phase report.

