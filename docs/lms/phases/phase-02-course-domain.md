# Phase 2: Course Domain and Course-Level Permissions

## Goal
Replace legacy ownership-only course editing with chapters, lessons, course_members, and review/publish workflow.

## In scope
Chapters, lessons, course materials, thumbnail compatibility, ordering, draft/pending/published states, owner/instructor/assistant permissions.

## Out of scope
Payments, timeline, quizzes, and assignments.

## Dependencies
Phase 1 accepted.

## Frappe reference
Adapt course/chapter/lesson and content author concepts; skip certificates and Frappe DocTypes.

## Data model changes
Additive `chapters`, `course_members`, and workflow columns. Extend or migrate `lectures` with chapter/lesson fields, preserve existing IDs/routes. Index `(course_id, position)` and chapter ordering.

## Server/API changes
Zod content mutations, `auth.getUser()`, course-member server checks, publication transition checks, audit logging.

## UI changes
Instructor course editor, chapter/lesson ordering, thumbnail/material surfaces, review/publish actions. Preserve `/manage/courses` unless approved to merge or consolidate.

## Permissions
Owner: everything; instructor: content/sessions/grading/view enrollments; assistant: view/grade; admin: everything.

## Tests to write first
RLS matrix for all course-member roles, cross-course isolation, workflow transition, lecture ordering, and legacy route regressions.

## Acceptance criteria
1. Three-level hierarchy is represented and ordered.
2. Multiple course members work independently.
3. Assistant cannot change pricing/workflow/members.
4. Draft/review/published workflow is enforced.
5. Existing course thumbnails and AI lecture links continue working.

## Manual QA checklist
Create/edit/reorder chapters and lessons as each role; submit for review; publish; verify landing unchanged.

## Rollback plan
Keep new tables nullable/additive and reverse only new migrations after application feature flags are disabled.

## Cost impact
Minimal database/storage only.

## Estimated effort
3–4 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 2 only after Phase 1 approval. Write RLS and workflow tests first. Reuse existing course and lecture data. Stop after report.

