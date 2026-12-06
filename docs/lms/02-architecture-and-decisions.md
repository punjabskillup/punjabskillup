# Architecture and Decision Records

Cost estimates use an illustrative USD→INR rate of ₹86/$ and must be refreshed at implementation approval. Free-tier claims come from official pages checked on 2026-12-05.

## ADR-001: Auth and roles

- **Context:** Existing Google-only Supabase Auth, legacy `profiles.role`, and separate `admin_users`.
- **Options:**
  1. Retain separate legacy structures.
  2. Add `user_roles` and retain `admin_users` as a compatibility bootstrap.
  3. Store roles in JWT app_metadata.
- **Decision:** Add server-controlled `user_roles`; use `has_role()`, `is_admin()`, and `get_user_roles()`. Keep `admin_users` temporarily for bootstrap compatibility and migrate reads behind helpers. Administrators remain SQL-bootstrap only. Students self-register; instructor onboarding requires application and approval.
- **Consequences:** Multi-role users and role switching become possible. Phase 1 must migrate legacy role reads consistently.
- **Cost:** ₹0/month estimated.
- **Risks:** Supabase Auth trigger and RLS policy ordering; avoid allowing profile or role updates to elevate privileges.

## ADR-002: Permission model

- **Context:** Course ownership is currently `courses.created_by`; course-level multiple instructors are not represented.
- **Options:** More profile booleans, course_members, or org-style groups.
- **Decision:** Add `course_members(course_id, user_id, role)` with owner/instructor/assistant. Enforce owner/instructor/assistant in RLS and server helpers; administrator overrides. All secrets stay server-only.
- **Consequences:** RLS tests must cover every resource/action. Unauthorized routes return 404.
- **Cost:** ₹0/month.
- **Risks:** Policy recursion and coarse legacy policies; remove or supersede legacy paths in controlled migrations.

## ADR-003: Data model

- **Context:** Existing tables must remain as the source of truth.
- **Options:** Full rewrite, parallel LMS tables, additive migration.
- **Decision:** Additive migrations only. Add chapters and extend lectures or add lessons compatibility; add `course_members`, timeline, assessment, payment status refinements, notifications, and grades.
- **ERD:**

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  profiles ||--o{ course_members : participates
  courses ||--o{ course_members : has
  courses ||--o{ chapters : contains
  chapters ||--o{ lectures : contains
  courses ||--o{ enrollments : has
  courses ||--o{ lecture_sessions : schedules
  courses ||--o{ payments : charges
  courses ||--o{ quizzes : has
  quizzes ||--o{ quiz_questions : contains
  quiz_questions ||--o{ quiz_options : has
  quizzes ||--o{ quiz_attempts : receives
  quiz_attempts ||--o{ quiz_answers : contains
  courses ||--o{ assignments : has
  assignments ||--o{ assignment_submissions : receives
  assignment_submissions ||--o| grades : graded_by
```

- **Cost:** Database growth only; no extra service.
- **Risks:** Migration compatibility and duplicate lecture/progress concepts.

## ADR-004: Unified timeline

- **Context:** Frappe Live Class is batch-specific; requirement requires a course-level live/recorded record.
- **Options:** Separate live and recordings, batch-linked sessions, course-linked sessions.
- **Decision:** `lecture_sessions(course_id, batch_id nullable, ...)` stores all states. Keyset paging is `(starts_at, id)` with `course_id, starts_at` index.
- **Consequences:** Attaching a recording updates the same record. UI has Today anchor and directional paging.
- **Cost:** Minimal database compute.
- **Risks:** DST/rescheduling and timezone boundaries.

## ADR-005: Live-class provider

- **Context:** External conferencing is required; app should not host RTC.
- **Options:** Manual pasted link ₹0, Google Meet API, Jitsi, YouTube Live, Zoom, hosted RTC.
- **Decision:** Ship manual provider and adapter interface first. Google Meet/Zoom remain optional provider adapters after cost review.
- **Consequences:** No paid threshold for manual links. Provider adapters are isolated.
- **Cost:** ₹0 for manual; provider-dependent paid threshold TBD. Zoom exact India commercial pricing was not extractable and is UNVERIFIED. Google Meet feature availability depends on workspace account and is UNVERIFIED.
- **Risks:** Access-control and meeting-link leakage.

## ADR-006: Recording storage and playback

- **Context:** Existing Bunny integration is suitable for paid recorded lectures.
- **Options:** Supabase Storage, R2, Bunny, YouTube unlisted.
- **Decision:** Prefer Bunny for existing paid video and signed playback; reuse R2 as private document storage. Use provider/ref JSON and adapter interface for recordings, without copying large files through app servers.
- **Consequences:** Direct upload/signed URL flow required.
- **Cost:** Bunny official pricing: storage from $0.01/GB and CDN from $0.005/GB, $1 monthly minimum, transcoding free. At launch estimate ₹250–₹900/month depending on 100–500 GB traffic. UNVERIFIED final bill until an account and replication-region setup are selected.
- **Risks:** Provider lock-in; signed URL expiry; processing states.

## ADR-007: Payments

- **Context:** Razorpay integration exists.
- **Options:** Client confirmation, server verification, webhook-first.
- **Decision:** Keep Razorpay; server creates orders, verifies captured status/signatures, grants enrollment only via verified webhook or reconciliation. Store amounts in paise.
- **Consequences:** Add pending/active/cancelled/refunded statuses and manual refund audit.
- **Cost:** Razorpay official India page lists 2% + 18% GST on platform fee for standard domestic instruments (as of 2026-05). Exact merchant-account exceptions are UNVERIFIED.
- **Risks:** Duplicate webhooks, signature failures, GST/invoice/legal configuration.

## ADR-008: Assessments

- **Context:** Quizzes and assignments are required.
- **Options:** Client grading, database function, server service.
- **Decision:** Server-side attempt creation and objective grading; open-ended/manual grade. Private submissions; magic-byte and size validation.
- **Consequences:** Add attempt/submission, grade, late, and lock policies.
- **Cost:** ₹0; database/storage incremental.
- **Risks:** Answer tampering and resubmission races.

## ADR-009: Notifications

- **Context:** No notification system exists.
- **Options:** Supabase Realtime, database polling, email provider, in-app notifications.
- **Decision:** Database-backed in-app notifications with paginated reads. Email is deferred unless an existing-cost provider is chosen.
- **Cost:** ₹0 for launch; email provider cost UNVERIFIED.
- **Risks:** Notification fan-out and stale links.

## ADR-010: Capacity and caching

- **Context:** 100 active users target.
- **Decision:** Supabase pooler/transaction-aware server paths, indexed keyset queries, pagination, selective columns, no public N+1 reads, and short-lived cache only after instrumentation.
- **Cost:** Supabase Free 500 MB database/5 GB egress/1 GB storage/50k MAUs; Pro starts $25/month (approximately ₹2,150/month). Vercel Hobby 100 GB transfer/1M requests; Pro $20/month (approximately ₹1,720/month). Exact tax and region FX are UNVERIFIED.
- **Risks:** Serverless connection exhaustion and cache invalidation.

## ADR-011: Observability

- **Context:** No CI or operational dashboard is visible.
- **Decision:** Start with Supabase logs, structured application logs, health endpoint, audit log, and hosted Vercel analytics only if free-tier compatible.
- **Cost:** ₹0–₹1,720/month before log drains.
- **Risks:** Sensitive data in logs.

## Cost scenarios

| Scenario | Infrastructure estimate/month | Notes |
|---|---|---|
| Launch/free tier | ₹0–₹900 | Supabase/Vercel/R2 within free tiers; Bunny only when used; Gemini/Razorpay usage may vary |
| 100 concurrent users | ₹2,150–₹5,000 | Supabase Pro likely plus hosting; Bunny and Gemini usage dominate if used |
| 3x growth | ₹6,000–₹15,000 | Model after load test; move only the failed bottleneck to paid capacity |

Current free-tier facts:

- Supabase Free: 500 MB database, 5 GB egress, 1 GB file storage, 50k MAUs, 2 projects.
- Supabase Pro: $25/month, 8 GB disk, 250 GB egress, 100 GB file storage, 100k MAUs.
- Vercel: Hobby 1M CDN requests/100 GB transfer; Pro $20/month/10M CDN requests/1 TB transfer.
- R2: 10 GB Standard storage and 10M Class B/1M Class A operations free; zero egress.
- Bunny: free transcoding; storage/CDN usage billed, $1 minimum.
- Gemini: free tier available with model-dependent limits, paid usage per token; exact model limits were not pinned.
- Razorpay: confirmed domestic standard 2% + GST in its official pricing page, but account-specific settlement terms require dashboard verification.

All totals exclude GST, FX fluctuations, and enterprise/account-specific terms.

