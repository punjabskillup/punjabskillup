# Phase 0 Report: Safety Net

## Status

Phase 0 checks pass and are ready for review. Phase 1 has not started.

The planning documents are on `docs/lms-phase0`. Phase 0 tests/configuration/baselines are isolated on `lms/phase-00-safety-net`; no `docs/lms` files are included in that branch.

## Required command results

### `npm run lint`

Final run: **PASS (exit 0)**.

```text
> punjabskillup@0.1.0 lint
> eslint
```

Historical failure: a prior `npm run lint` did run and failed while it was run concurrently with Playwright, which was removing the generated `test-results` directory. ESLint reported `ENOENT: no such file or directory, scandir '/home/ishaan/punjabskillup/test-results'`. The earlier report incorrectly said that rerun had not been performed. `.gitignore` and ESLint's global ignores now exclude only generated `test-results` and `playwright-report`; the final sequential run passes. No source directories were added to the ignore list.

### `npm test`

Final run with local Supabase security-test settings: **PASS, 13 passed, 0 skipped**.

```text
Test Files  7 passed (7)
     Tests  13 passed (13)
```

The existing catalog RLS integration test ran against the local Supabase database and passed.

### Production build

Final `npm run build` with local Supabase URL/key: **PASS**. Compilation, TypeScript, static page generation, and route optimization completed. Next.js emitted a non-fatal warning that it ignored `/home/ishaan/package-lock.json` because it is outside the repository.

A previous build attempt failed TypeScript because the installed Playwright assertion options do not accept `style`. The screenshot test now uses a narrowly scoped `page.addStyleTag`; the final build passes.

### `npm run test:e2e`

Final run with a local normal-user Supabase account: **PASS, 5 passed, 0 skipped**.

```text
5 passed (34.2s)
```

This includes both `/manage` checks and the three landing screenshots. The signed-in `/manage` check initially exposed a cookie-domain issue in the test fixture; it now supplies the cookie domain from the configured base URL and passes.

## Skipped tests

**Final runs: none skipped.**

Earlier runs without local Supabase credentials skipped these two tests; both now pass:

- `src/lib/admin/security.integration.test.ts` — the normal-user catalog RLS integration test was skipped because `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_SECURITY_TEST_USER_ACCESS_TOKEN`, and `ADMIN_SECURITY_TEST_COURSE_ID` were absent.
- `tests/e2e/manage-security.spec.ts` — `normal signed-in user receives a plain 404 on /manage` was skipped because `ADMIN_SECURITY_TEST_USER_EMAIL` and `ADMIN_SECURITY_TEST_USER_PASSWORD` were absent.

## Local Supabase setup

Docker Engine 29.10.1 and the repository's Supabase CLI 3.2.0 were available. The repository has migrations and a seed script but no `supabase/config.toml`; a temporary Supabase project was initialized under session storage, the repository migrations were copied there, and the seed script was disabled because its existing fixtures require an instructor profile before they can create their referenced courses. `supabase db reset --no-seed` then applied all migrations successfully. Disposable instructor/student accounts and a course fixture were created in that local database only.

No Supabase credentials, user data, or local configuration were committed. Both existing admin-security checks were run against this setup and passed.

## Landing baseline quality

Committed snapshots are:

- `tests/e2e/landing-baseline.spec.ts-snapshots/landing-signed-out-390-linux.png`
- `tests/e2e/landing-baseline.spec.ts-snapshots/landing-signed-out-768-linux.png`
- `tests/e2e/landing-baseline.spec.ts-snapshots/landing-signed-out-1440-linux.png`

The signed-out route and first carousel slide are asserted at each width. For stable capture, the test uses the carousel's normal hover-to-pause behavior when the carousel is visible. It hides only `.shine::before` (the animated shine band) and `.deck-fill` (the carousel timing indicator) for the screenshot. It does **not** emulate reduced motion or globally disable animations. It scrolls each reveal into view and waits for its natural visible state, returns to the top, waits for the professor image's loaded/in-view state, awaits `document.fonts.ready`, and decodes every page image before capture. The rest of the page is compared.

An earlier, superseded capture attempt did emulate `prefers-reduced-motion: reduce` and used Playwright's `animations: "disabled"` option; those controls affected more than the permitted regions. Those screenshots were regenerated and are not the committed baselines. The final test contains neither setting.

`test-results` and `playwright-report` are ignored by both `.gitignore` and ESLint and are not committed. The three baseline PNGs are committed on `lms/phase-00-safety-net`.

To regenerate the baselines from the repository root:

```sh
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=local-playwright-anon-key \
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4173 npm run build

NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=local-playwright-anon-key \
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4173 \
npm run test:e2e -- tests/e2e/landing-baseline.spec.ts --update-snapshots=all
```

## Branches, commits, and evidence

Planning branch `docs/lms-phase0`:

- `73f23a8` — initial LMS plan
- `623f500` — accepted planning amendments
- A follow-up documentation commit contains this corrected report and the final accepted-default/font-reference wording.

Phase 0 branch `lms/phase-00-safety-net`:

- `909ee7b` — Phase 0 tests and landing/CI gate
- `6cbfad2` — generated-output ignores
- `ef4beb9` — local signed-in `/manage` test-cookie fix
- `3cf4101` — committed landing baselines

`git diff --stat main...lms/phase-00-safety-net`:

```text
 .github/workflows/landing-page-gate.yml            |  28 +++++++++
 .gitignore                                         |   2 +
 eslint.config.mjs                                  |   2 +
 src/app/api/ai/ask/route.test.ts                   |  56 ++++++++++++++++++
 src/app/auth/callback/route.test.ts                |  59 +++++++++++++++++++
 tests/e2e/landing-baseline.spec.ts                 |  65 +++++++++++++++++++++
 .../landing-signed-out-1440-linux.png              | Bin 0 -> 487478 bytes
 .../landing-signed-out-390-linux.png               | Bin 0 -> 285549 bytes
 .../landing-signed-out-768-linux.png               | Bin 0 -> 339093 bytes
 tests/e2e/manage-security.spec.ts                  |   2 +-
 10 files changed, 213 insertions(+), 1 deletion(-)
```

Notes for each Phase 0 file:

- `.github/workflows/landing-page-gate.yml` — runs lint, unit tests, build, and Playwright on pushes/PRs with local placeholder values, not production secrets.
- `.gitignore` — excludes generated Playwright result/report directories.
- `eslint.config.mjs` — excludes only generated Playwright result/report directories, in addition to the pre-existing generated-output ignores.
- `src/app/api/ai/ask/route.test.ts` — verifies an inaccessible lecture is rejected before AI work starts.
- `src/app/auth/callback/route.test.ts` — characterizes successful and failed Google OAuth callback exchanges.
- `tests/e2e/landing-baseline.spec.ts` — checks signed-out response and first slide, waits for the rendered page, and compares all three viewport snapshots.
- `tests/e2e/manage-security.spec.ts` — scopes cookies to the configured host so the existing signed-in security test works with local Supabase.
- `tests/e2e/landing-baseline.spec.ts-snapshots/landing-signed-out-{390,768,1440}-linux.png` — committed signed-out full-page baselines.

Frozen-path gate: `git diff --stat main -- <all paths listed in FROZEN.md>` produced no output. `git status --short --untracked-files=all` on `lms/phase-00-safety-net` produced no output. `git check-ignore` confirmed both generated-output paths are ignored; `git ls-files` confirmed all three PNGs are tracked.

`docs/lms/FROZEN.md` was not changed on the Phase 0 branch. On the docs branch, only this approval text was appended; the path list and freeze rules were not weakened:

```diff
 This list is descriptive, not permission to edit matching selectors. Shared selectors must not change computed landing styles.

+## Approval
+
+No frozen-path exception is approved. Before a later phase changes a frozen path, identify the exact path and reason, obtain explicit user approval, and rerun the landing-page gate at 390, 768, and 1440 px. Shared layout and stylesheet changes must preserve the signed-out landing output.
```

## Accepted planning amendments and verification limits

The requested timeline order, additive legacy-role migration/rollback plan, hosting scenarios, and design-reference rules are recorded on `docs/lms-phase0`. Official pricing/backup/limit/terms URLs are included in `02-architecture-and-decisions.md`; fetching those sites failed with a network DNS/TLS error in this session. The precise current quotas, prices, commercial terms, project-pause behavior, backup retention, and PITR pricing are therefore marked **UNVERIFIED** and must be confirmed before launch.

The requested design filenames are referenced in the relevant phase documents, but `docs/lms/design/` was not present in this worktree when checked. No new UI was implemented; do not begin an undesigned screen until the design files are available or the user approves a proposed layout.

## Stop condition

Wait for explicit Phase 0 approval. Do not start Phase 1.
