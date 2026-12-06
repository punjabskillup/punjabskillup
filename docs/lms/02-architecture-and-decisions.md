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
- **Consequences:** Attaching a recording updates the same record. UI renders one reverse-chronological list: farthest upcoming to nearest upcoming, Today, then past from most recent to oldest. Open at Today; page past sessions by cursor while scrolling down.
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

These are planning estimates, not a production quote. Existing research recorded the Supabase and Vercel prices below on 2026-12-05, but official pages could not be re-fetched in this review. All plan behavior, quotas, legal terms, add-on pricing, tax, and regional availability marked UNVERIFIED must be confirmed from the linked official pages before launch.

| Scenario | Infrastructure estimate/month | Notes |
|---|---|---|
| Free prototype (not production for paying students) | ₹0–₹900 | Supabase/Vercel/R2 within free tiers; Bunny only when used; Gemini/Razorpay usage may vary. Supabase Free project pausing, backup/PITR availability, auth limits, and Vercel Hobby commercial eligibility are UNVERIFIED; do not rely on this tier for paid production. |
| Launch-ready baseline | About $45/month (about ₹3,870 at ₹86/$), before tax and usage | Supabase Pro ($25/month in existing research) plus Vercel Pro ($20/month in existing research). Intended to avoid Free project pausing, provide managed daily backups, and permit commercial deployment; all plan eligibility, features, quotas, and current prices are UNVERIFIED pending launch-time confirmation. |
| Launch-ready with point-in-time recovery | About $145/month (about ₹12,470 at ₹86/$), before tax and usage | Launch-ready baseline plus the previously recorded $100/month Supabase PITR add-on estimate. Add-on price, retention, and availability are UNVERIFIED. |
| 100 concurrent users | ₹2,150–₹5,000 | Earlier planning estimate only; load-test capacity and costs before launch. Supabase/Vercel tiers, Bunny, and Gemini usage need measurement. |
| 3x growth | ₹6,000–₹15,000 | Model after load test; move only the failed bottleneck to paid capacity |

### Reliability and commercial-use checks

| Concern | Free scenario | Launch-ready scenario |
|---|---|---|
| Project pausing | Supabase Free projects may pause after inactivity. Exact inactivity window and restart behavior are UNVERIFIED. | Supabase Pro is expected not to auto-pause for inactivity; confirm current plan behavior before launch (UNVERIFIED). |
| Backups and recovery | Automated backup availability and restore options on Free are UNVERIFIED; assume no production-grade recovery guarantee until verified. | Existing research says Pro includes daily backups with 7-day retention (UNVERIFIED). PITR was estimated at an additional $100/month (UNVERIFIED). Test a restore before accepting payments. |
| Database size | Existing research: 500 MB included (UNVERIFIED). | Existing research: 8 GB included on Pro (UNVERIFIED); confirm overage pricing and alerting. |
| Auth limits | Existing research: 50,000 MAUs; email/SMS rate limits and delivery constraints are UNVERIFIED. | Existing research: 100,000 MAUs; email/SMS rate limits and overage behavior are UNVERIFIED. |
| Hosting terms | Vercel Hobby is for personal/non-commercial use; commercial eligibility is UNVERIFIED until its current terms are checked. Do not serve paying students from Hobby. | Existing research lists Vercel Pro at $20/month. Confirm commercial-use terms, usage caps, and current price (UNVERIFIED). |

### Recommendation

The cheapest currently planned option considered safe for real paying students is Supabase Pro plus Vercel Pro, provisionally about $45/month before tax, payment/video/AI usage, and any PITR add-on. This avoids depending on a pausable Free database and a potentially non-commercial Hobby plan, and provides a managed-backup path subject to verification and a successful restore rehearsal. Enable PITR only if the agreed recovery-point objective requires it; its current cost and retention are UNVERIFIED. Do not launch paid enrollment until current terms, quotas, backup/restore behavior, and prices have been verified.

Official references to re-check at launch approval:

- [Supabase pricing](https://supabase.com/pricing)
- [Supabase backups](https://supabase.com/docs/guides/platform/backups)
- [Supabase production checklist and project pausing](https://supabase.com/docs/guides/platform/going-into-prod)
- [Supabase platform limits](https://supabase.com/docs/guides/platform/limits)
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- [Vercel terms of service](https://vercel.com/legal/terms)

The previously recorded free-tier facts, not independently re-verified in this review:

- Supabase Free: 500 MB database, 5 GB egress, 1 GB file storage, 50k MAUs, 2 projects.
- Supabase Pro: $25/month, 8 GB disk, 250 GB egress, 100 GB file storage, 100k MAUs.
- Vercel: Hobby 1M CDN requests/100 GB transfer; Pro $20/month/10M CDN requests/1 TB transfer.
- R2: 10 GB Standard storage and 10M Class B/1M Class A operations free; zero egress.
- Bunny: free transcoding; storage/CDN usage billed, $1 minimum.
- Gemini: free tier available with model-dependent limits, paid usage per token; exact model limits were not pinned.
- Razorpay: confirmed domestic standard 2% + GST in its official pricing page, but account-specific settlement terms require dashboard verification.

All totals exclude GST, FX fluctuations, and enterprise/account-specific terms.

