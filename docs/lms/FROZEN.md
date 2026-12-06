# Landing Page Frozen Zone

These paths participate in the public `/` landing page and must remain unchanged unless this file is explicitly approved and the user approves an unavoidable shared-file change.

## Route

- `src/app/page.tsx`
- `src/app/layout.tsx` (shared root layout: only additive LMS changes may be proposed; landing output must be unchanged)
- `src/app/globals.css` (shared stylesheet: landing selectors are frozen; new LMS styles must use additive selectors)

## Components and behavior

- `src/components/navbar.tsx`
- `src/components/google-sign-in-button.tsx`
- `src/components/sign-out-button.tsx`
- `src/components/auth-feedback.tsx`
- `src/components/hero.tsx`
- `src/components/HeroCarousel.tsx`
- `src/components/Reveal.tsx`
- `src/components/professor-image.tsx`
- `src/components/home-sections.tsx`
- `src/components/public-footer.tsx`
- `src/components/json-ld.tsx`
- `src/components/ui/section-heading.tsx`
- `src/components/ui/surface-card.tsx`

## Landing-only assets

- `public/professor/hero-professor-desktop.webp`
- `public/professor/hero-professor-mobile.webp`

## Landing animations and copy

The following existing behavior is frozen: hero carousel; professor image load and in-view reveal; shine animation; benefits/card reveal; popular-course locked skeleton; study-smarter section; teach band; footer; sign-in dialog; and all existing landing copy and links.

## Frozen CSS selector families

- `.home-hero-frame`, `.hero-*`, `.professor-*`, `.shine`, `.home-content`, `.home-section`
- `.benefits-*`, `.benefit-*`, `.popular-*`, `.course-skeleton-*`
- `.study-*`, `.study-example-*`, `.teach-*`, `.public-footer-*`
- `.navbar-*`, `.google-sign-in-*`, `.auth-feedback-*` where rendered on `/`
- Existing keyframes `shine` and `benefit-card-enter`

This list is descriptive, not permission to edit matching selectors. Shared selectors must not change computed landing styles.

## Approval

No frozen-path exception is approved. Before a later phase changes a frozen path, identify the exact path and reason, obtain explicit user approval, and rerun the landing-page gate at 390, 768, and 1440 px. Shared layout and stylesheet changes must preserve the signed-out landing output.

