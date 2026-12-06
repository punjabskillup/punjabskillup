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
Additive `user_roles`, instructor applications/approvals, helper functions `has_role()` and role listing, and no-user-writable role policies. Preserve the existing `profiles.role`, `courses.created_by`, `is_course_editor()`, `is_admin()`, `admin_users`, MFA checks, SQL-only admin bootstrap, and audit log behavior unchanged throughout the migration.

### Non-breaking legacy-role migration

1. Inventory existing profile roles, `created_by` owners, `admin_users`, `is_course_editor()` callers, `is_admin()` policies/callers, `aal2` checks, and audit-log triggers/policies. Save row counts and representative security-test results before migrating.
2. Add `user_roles` and new role helpers additively. Do not rename/drop columns, rewrite `created_by`, replace either legacy helper, change the SQL-only bootstrap, alter MFA enforcement, or change audit logging in this phase.
3. Backfill `student` and `instructor` from `profiles.role`. Grant the new `admin` role only to users already present in `admin_users`; `profiles.role = 'admin'` by itself must never grant admin access. Preserve unmatched legacy values unchanged and report them for manual review.
4. Backfill `course_members` owner rows from `courses.created_by` without changing the existing owner column. Compare counts and IDs; do not infer a role grant from course ownership.
5. Read the new role structure in parallel and compare results against legacy authorization. Keep existing admin routes/policies on `is_admin()`, its `aal2` checks, the `admin_users` SQL bootstrap, and the audit log until parity is demonstrated and separately approved.
6. Test both before and after migration: existing admin RLS integration tests and `/manage` Playwright checks; `is_admin()` for admin and normal users; denial without `aal2`; SQL bootstrap; audit rows; `is_course_editor()` for student/instructor/admin; `created_by` ownership; and role-escalation denial. The existing admin security tests must pass unchanged.
7. Only a separately approved follow-up may switch consumers. Retain the compatibility structures until that rollout is verified.

### Rollback

Disable new role-aware routes and reads first. Leave legacy `profiles.role`, `created_by`, `is_course_editor()`, `admin_users`, `is_admin()`, MFA checks, SQL bootstrap, and audit log untouched. Since new tables and mappings are additive, stop reading them and remove only the new role/membership rows and objects after confirming no dependent data; never delete or rewrite legacy grants/ownership as part of rollback.

## Server/API changes
Supabase auth server routes; `auth.getUser()` only; Zod validation; auth and reset rate limits; audit role grants; 404 for unauthorized routes.

## UI changes
Keep landing sign-in dialog unchanged. Add registration/reset screens and shared student/instructor/admin shell placeholders.

Design references: `docs/lms/design/auth-desktop` and `docs/lms/design/auth-mobile`. Treat these images as visual specifications for auth layouts, using existing project design tokens and the existing Inter and Space Grotesk fonts rather than the screenshots' fallback font. Sample data is illustrative.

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

