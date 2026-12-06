# Phase 4: Unified Lecture Timeline

## Goal
Implement one course-level timeline combining scheduled live sessions and recorded lectures.

## In scope
`lecture_sessions`, manual meeting links, recording attach, states, Today anchor, keyset pagination, signed recorded playback, timezone behavior.

## Out of scope
Zoom/Meet API automation and external RTC hosting.

## Dependencies
Phases 2 and 3 accepted.

## Frappe reference
Adapt Live Class fields and batch concept; change attachment from batch to course and allow nullable batch_id.

## Data model changes
Create `lecture_sessions` with status/provider/recording JSON/free-preview fields; index `(course_id, starts_at, id)`. Recording attach updates existing status, never creates duplicate.

## Server/API changes
GET timeline with direction/cursor/limit/todayCount; Zod validation; course access helper; signed recording URLs; join URL exposure restricted.

## UI changes
Upcoming/past split anchored at Today, no-classes card, countdown/live/recorded/processing/unavailable/cancelled states, 20-item paging, skeleton/error/empty, accessibility and mobile-first.

## Permissions
Enrolled students, course members, and admins see join/recordings; other users see free-preview metadata only.

## Tests to write first
Today in Asia/Kolkata, midnight crossings, rescheduling, cursor pagination, access matrix, join-button 10-minute window, and recording attach/reuse.

## Acceptance criteria
1. No duplicate live/recorded row when recording attaches.
2. Upcoming ascending and past descending around Today.
3. TodayCount and "No classes today" are correct.
4. Cursor paging retrieves about 20 items.
5. Landing and existing lesson player remain unchanged.

## Manual QA checklist
Schedule, reschedule, cancel, attach recording, play, cross-midnight, mobile, keyboard, and unauthorized preview.

## Rollback plan
Stop timeline route/UI and preserve data table; old lectures remain usable.

## Cost impact
₹0; manual provider. Bunny signed playback cost follows usage.

## Estimated effort
3–4 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 4 only after Phase 2 and 3 approval. Add timeline tests before UI/code. Stop after report.

