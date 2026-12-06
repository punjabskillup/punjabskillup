# Phase 8: Dashboards Completion

## Design references

- Student dashboard: `docs/lms/design/student-dashboard`
- Instructor dashboard: `docs/lms/design/instructor-dashboard`
- Admin dashboard: `docs/lms/design/admin-dashboard`

Treat these images as the visual specifications. Use existing project design tokens and the existing Inter and Space Grotesk fonts, not the fallback font visible in screenshots. Sample data is illustrative, not required production content.

## Goal
Complete role-specific dashboards using shared navigation and LMS widgets.

## In scope
Student continue/enrollment/timeline/due/quiz/payment widgets; instructor courses/enrollments/scheduling/grading/analytics; administrator users/roles/approvals/payments/enrollments/audit/health/cost.

## Out of scope
Advanced BI, exports, or third-party analytics.

## Dependencies
Phases 1–7 accepted.

## Frappe reference
Adapt Frappe dashboards and role navigation; restyle to existing PunjabSkillUp tokens.

## Data model changes
No primary new domain tables unless approval/health read models require additive views or notification tables.

## Server/API changes
Paginated dashboard queries, role helpers, least-column selects, no N+1 reads, 404 unauthorized.

## UI changes
Shared role shell and responsive dashboard cards; role switcher; no landing or sign-in dialog redesign.

## Permissions
Student only own data; instructor only owned courses and course data; admin platform-wide.

## Tests to write first
Cross-role route isolation, dashboard query counts, pagination, approval actions, and audit entries.

## Acceptance criteria
1. Student dashboard contains every requested widget or an explicit empty state.
2. Instructor dashboard cannot expose another instructor's course/revenue.
3. Admin route and actions remain hidden and MFA/audit hardened.
4. Shared navigation works for multiple roles.
5. Landing unchanged.

## Manual QA checklist
Each role, role switching, empty states, mobile, payment history, course access, and unauthorized route.

## Rollback plan
Hide new dashboard components and route existing role shells back to known pages.

## Cost impact
Dashboard reads; no cache initially unless load test justifies it.

## Estimated effort
3–4 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 8 only after Phases 1–7 approval. Add dashboard permission/query tests first. Stop after report.

