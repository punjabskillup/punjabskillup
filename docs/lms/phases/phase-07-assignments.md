# Phase 7: Assignments

## Goal
Add course assignments with private submissions and instructor grading.

## In scope
PDF/document submissions, due dates, late handling, private storage, file validation, feedback, gradebook queue.

## Out of scope
Virus scanning in v1 (documented later improvement), URL/audio/video submissions.

## Dependencies
Phases 2 and 3; no timeline dependency.

## Frappe reference
Adapt LMS Assignment/Submission; use private Next/Supabase/R2 storage rather than public Frappe attachments.

## Data model changes
`assignments`, `assignment_submissions`, `grades`, private submission bucket metadata, indexes.

## Server/API changes
Direct signed upload/download, magic-byte/type/size validation, due/late server logic, grading audit.

## UI changes
Assignment editor, submission flow, status/due dates, instructor grading queue, feedback/results.

## Permissions
Enrolled students submit own work; course instructors/assistants grade assigned course; admins all.

## Tests to write first
File magic bytes and sizes, signed upload/download, submission ownership, late handling, grade tampering, RLS.

## Acceptance criteria
1. Submission files remain private.
2. Unsupported/mismatched files are rejected.
3. Students cannot alter another student's submission.
4. Instructors cannot grade outside their course.
5. Landing unchanged.

## Manual QA checklist
PDF/DOC/DOCX upload, invalid file, due date, late submission, grade, feedback, download authorization.

## Rollback plan
Disable submission routes; retain files and migration records; revoke signed URLs.

## Cost impact
Supabase/R2 storage incremental; R2 likely cheapest for private files.

## Estimated effort
3–4 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 7 only after dependencies are accepted. Add file-validation and RLS tests first. Stop after report.

