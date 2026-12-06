# Project Audit

## Verification summary

The repository is a Next.js 16 App Router application using React 19, TypeScript, Tailwind CSS 4, Supabase Auth/Postgres/Storage, Cloudflare R2, Razorpay, Bunny Stream, YouTube, and Gemini. The implementation is confirmed by `package.json`, source imports, migrations, and environment examples.

| Area | Finding |
|---|---|
| Runtime | Next.js 16.4.6, React 19.3.0, TypeScript 5 |
| Styling | Tailwind CSS 4.3.3 plus the existing global CSS design system |
| Authentication | Supabase Auth; Google is the documented and implemented OAuth provider |
| Database | Supabase Postgres; pgvector enabled for lecture AI |
| Storage | Private Supabase bucket `course-thumbnails`; Cloudflare R2 for notes |
| Video | YouTube and Bunny Stream; paid lectures are database-constrained to Bunny |
| Payments | Razorpay orders, checkout verification, webhook HMAC, and a payment-to-enrollment SQL function |
| AI | Gemini API with transcript, embeddings, cache, summary, ask, and quiz routes |
| Deployment | `next start` plus Supabase-hosted services; deployment target is not documented beyond this |

## Routing and application structure

Public routes include `/`, `/about`, `/how-it-works`, `/contact`, `/teach`, `/privacy`, `/terms`, topic pages, and note share links. Signed-in routes include `/explore`, `/free-lectures`, `/notes`, `/dashboard`, `/user-info`, `/courses/[id]`, `/courses/[id]/lectures/[lectureId]`, and `/instructor`. Hidden administrator routes are `/manage/courses` and `/manage/courses/[id]`.

App route handlers provide auth callback, AI, note file access, payment order/verification/webhook, profile contact, and Bunny playback token operations.

## Auth flow

- Google OAuth begins through `GoogleSignInButton` and is completed by `/auth/callback`.
- Server-side code uses `createClient()` and `supabase.auth.getUser()`.
- The callback exchanges the OAuth code for a session and redirects to `/dashboard` or an allowlisted shared note route.
- `proxy.ts` protects signed-in paths and hides `/manage` with a plain 404. The proxy is confirmed defense-in-depth only.
- Every `/manage` layout/action independently calls `requireAdmin()`.
- `/` redirects an authenticated user to `/dashboard`; the `Navbar` can also replace it with `/dashboard`.

## Roles today

The `profiles.role` column defaults to `student`, while `is_course_editor()` permits `instructor` or `admin`. The separate `admin_users` table is currently the actual administrator grant mechanism. There is no multi-role structure and no instructor application/approval workflow. Course ownership is represented by `courses.created_by`, with ownership policies rather than `course_members`.

## Database and migrations

Migrations are ordered and additive; they cover profiles, courses, lectures, enrollments, AI, payments/Bunny, contact messages, signed-in catalog, admin security, R2 notes, enrollment email/phone, and follow-up RLS corrections.

Existing core tables:

- `profiles`
- `courses`
- `lectures`
- `enrollments`
- `notes`
- `lecture_transcripts`
- `transcript_chunks`
- `lecture_ai`
- `ai_request_limits`
- `course_payments`
- `admin_users`
- `admin_audit_log`
- `admin_rate_limits`
- `contact_messages`

Important existing constraints:
- Enrollment uses a composite primary key `(user_id, course_id)`.
- Course prices are already in `price_inr` integer form, though new work must migrate to explicit paise naming or preserve compatibility.
- Lectures use `position`, `video_provider`, `video_ref`, and a `(course_id, position)` unique constraint.
- Paid courses reject non-Bunny lecture providers.
- Webhook completion is performed through `complete_razorpay_payment(...)`.

## RLS and helper functions

Confirmed helpers include `is_admin()`, `is_course_editor()`, `consume_admin_rate_limit()`, and AI service functions. RLS is enabled across core catalog, enrollment, payment, AI, and admin tables. Some course/lecture policies are ownership-based and legacy; others rely on separate migrations. The catalog migration revokes broad write privileges from public, anon, and authenticated for catalog tables, while later admin migrations restore audited write access.

Storage policies protect `course-thumbnails`. R2 notes are private and delivered by server-side access checks.

## Storage

- Supabase `course-thumbnails`: private, WebP only after server-side signature validation and Sharp processing.
- Cloudflare R2: private notes, streamed only after authorization.
- No private submission bucket exists yet.
- No recording-storage implementation exists as a timeline artifact yet.

## Existing product surfaces

- Signed-in library: `/explore`
- Notes: `/notes`
- Free lectures: `/free-lectures`
- Dashboard: `/dashboard`
- Instructor workspace: `/instructor`
- Course detail and lecture player
- AI summary, ask, transcription upload, and quiz tabs
- Admin course/lecture/thumbnail management
- Razorpay order, verification, and webhook flows

## Environment variables

Confirmed in `.env.example`: Supabase URL/anon key/service role key, public site URL, Gemini key, Razorpay public key/secret/webhook secret, Bunny library/token, and Cloudflare R2 credentials.

The repository documentation also references optional RLS Playwright credentials. The exact set is: `ADMIN_SECURITY_TEST_USER_ACCESS_TOKEN`, `ADMIN_SECURITY_TEST_COURSE_ID`, `ADMIN_SECURITY_TEST_USER_EMAIL`, and `ADMIN_SECURITY_TEST_USER_PASSWORD`.

## Scripts and tests

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint` — ESLint
- `npm test` — Vitest
- `npm run test:e2e` — Playwright

Tests cover signed-thumbnail batching, course catalog behavior, note files, thumbnail helpers, admin bundle exposure, and optional live-RLS checks. Playwright currently checks signed-out and normal-user `/manage` access. There is no visible k6 script, CI workflow, or baseline screenshot suite today.

## Deployment and operations

The repository does not contain a deployment manifest or `.github/workflows`. Supabase CLI state is present locally. Production backups, observability, and health checks are not implemented in visible files.

## Landing-page frozen zone

See [FROZEN.md](./FROZEN.md).

