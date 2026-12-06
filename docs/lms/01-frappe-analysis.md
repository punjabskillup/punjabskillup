# Frappe Learning Analysis

Research source: `https://github.com/frappe/lms`, develop branch, reviewed 2026-12-05. No Frappe source, text, or assets were copied. The Frappe repository is licensed under AGPL-3.0 (AGPLv3); we retain this reference only and implement original Next.js/Supabase code.

## Confirmed architecture

Frappe Learning uses the Frappe Framework and a Vue/Frappe UI frontend. Its README confirms:

- Course → chapter → lesson hierarchy
- Batches for learners grouped by course/duration
- Zoom live classes created in the app
- Quizzes with single-choice, multiple-choice, and open-ended questions
- PDF/document assignments
- Certificates
- Frappe framework server methods and DocType permissions

The develop branch additionally contains Course Chapter, Course Lesson, LMS Batch, LMS Live Class, LMS Quiz, LMS Assignment, LMS Course, LMS Enrollment, and LMS Role Assignment concepts. Live class JSON shows date, time, duration, timezone, conferencing provider, Zoom/Google Meet account, batch, host, join/start URLs, recording fields, and role-based DocType permissions.

## Concept mapping

| Frappe concept | PunjabSkillUp equivalent | Decision | Reason |
|---|---|---|---|
| LMS Course | Existing `courses` table | Adopt/adapt | Extend rather than duplicate |
| Course Chapter | New `chapters` table | Adopt | Required 3-level hierarchy |
| Course Lesson | Existing `lectures` adapted as lesson or new `lessons` alias | Adapt | Preserve existing routes and AI references; add chapter/order fields carefully |
| LMS Batch | Optional future `batches` table | Skip v1/adapt later | Requirement is course-level timeline |
| LMS Live Class | New `lecture_sessions` | Adapt | One record supports live and recorded states |
| LMS Batch Timetable | Course timeline API | Adapt | Use course-level sessions, optional batch_id later |
| LMS Enrollment | Existing `enrollments` | Extend | Preserve existing composite key and self-enrollment |
| LMS Quiz | New quiz tables | Adopt | Server-side attempts and grading |
| LMS Quiz Question | `quiz_questions` + options | Adopt/adapt | Support objective/open-ended types |
| LMS Quiz Submission | `quiz_attempts` + answers | Adopt/adapt | Add server-side scoring |
| LMS Assignment | `assignments` | Adopt | Instructor-owned course resource |
| LMS Assignment Submission | `assignment_submissions` | Adopt/adapt | Private file storage and late state |
| LMS Certificate | Existing out of scope | Skip v1 | Explicit default |
| LMS Course Instructor | `course_members` | Adapt | Add owner/instructor/assistant roles |
| LMS Role Assignment | `user_roles` + `course_members` | Adapt | Platform and course roles separated |
| Frappe server methods | Next.js route handlers/server actions | Adapt | Enforce auth and Zod in application code |
| Frappe DocType permissions | PostgreSQL RLS + server guards | Adapt | Required RLS defense in depth |
| Zoom integration | Manual join-link adapter first | Adapt | Lowest cost and smallest surface |
| Payments app | Existing Razorpay integration | Adopt/adapt | Preserve webhook/idempotency model |
| Batch live list | Unified course timeline | Adapt | Requirement intentionally differs |

## API and frontend patterns observed

Frappe exposes data and mutations through framework server APIs, with frontend Vue pages for courses, lessons, batches, assignments, billing, and quiz submission. We will preserve the conceptual separation but use Next.js route handlers/server actions with Supabase RLS.

## Live-class decision

Frappe attaches live classes to LMS Batch. Our unified timeline attaches sessions to a course and stores nullable `batch_id` for future use. This is explicit in the architecture ADR.

