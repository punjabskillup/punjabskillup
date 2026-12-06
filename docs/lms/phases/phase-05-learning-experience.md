# Phase 5: Learning Experience

## Goal
Complete the learner lesson experience and resume progress.

## In scope
Chapter lesson player, course progress, resume, unified timeline link, due/continue widgets, existing AI helper preservation.

## Out of scope
Quiz and assignment feature code (later phases).

## Dependencies
Phases 2, 3, and 4 accepted.

## Frappe reference
Adapt completion and resume patterns; skip Frappe UI and certificates.

## Data model changes
Lesson progress table keyed by learner/lesson with completion position and percentage; indexes for resume and dashboard.

## Server/API changes
Server checks for enrollment/member/admin; progress update throttled/validated; keyset timeline reuse.

## UI changes
Course curriculum, lesson player, chapter navigation, continue learning, mobile player, loading/error states.

## Permissions
Enrolled students and course members/admin may access; free-preview rules follow course settings.

## Tests to write first
Progress upsert, unauthorized access, resume, completion, and cross-course isolation.

## Acceptance criteria
1. Student resumes at stored position.
2. Unauthorized/unenrolled access fails closed.
3. Existing AI tabs remain functional on eligible lesson.
4. Student dashboard continue widget is accurate.
5. Landing unchanged.

## Manual QA checklist
Lesson navigation, player, refresh/resume, AI tabs, mobile layout, and playback.

## Rollback plan
Disable progress writes and resume UI; preserve existing lecture page.

## Cost impact
Database storage and existing Bunny/R2 usage only.

## Estimated effort
3 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 5 only after timeline and enrollment acceptance. Begin with progress and access tests. Stop after report.

