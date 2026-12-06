# Phase 6: Quizzes

## Goal
Add server-authoritative quizzes with objective and open-ended questions.

## In scope
Single/multiple choice, open-ended, attempts, time limit, passing score, objective auto-grade, manual open-ended grade, results.

## Out of scope
Proctoring/fullscreen unless separately approved.

## Dependencies
Phases 2 and 3; no timeline dependency.

## Frappe reference
Adapt LMS Quiz/LMS Quiz Question/Submission concepts; skip proctoring and certificates.

## Data model changes
`quizzes`, `quiz_questions`, `quiz_options`, `quiz_attempts`, `quiz_answers`, indexes and attempt constraints.

## Server/API changes
Zod, enrollment gating, attempt/server score, time enforcement, objective answer key never exposed to learner client, manual grading.

## UI changes
Quiz editor, learner attempt, timer, result/history, manual grading queue.

## Permissions
Course staff edit/grade; enrolled students attempt; assistants grade only.

## Tests to write first
Score calculation, tampered options/score, time limits, max attempts, passing score, manual grading, RLS.

## Acceptance criteria
1. Client cannot set scores.
2. Objective questions score server-side.
3. Open-ended results remain pending/manual.
4. Attempt and answer data are access-gated.
5. Landing unchanged.

## Manual QA checklist
Create and publish quiz, attempt each question type, expire, resubmit denied, grade open-ended.

## Rollback plan
Disable quiz routes and hide UI while retaining data migrations.

## Cost impact
Database only.

## Estimated effort
3–4 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 6 only after dependencies are accepted. Write scoring and RLS tests first. Stop after report.

