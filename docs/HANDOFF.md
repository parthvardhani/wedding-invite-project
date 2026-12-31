# Current handoff — Phase 3A visual review

## Status

Phase 3A production hero integration is implemented in the working tree. Stop here for user visual review; do not advance to Phase 3B without that review. The landing page content and existing heading markup/layout are preserved. The former `ThreeFlowers` effect has been replaced by the Phase 2E based `BotanicalHeadlineEffect`. The Flower Lab and standalone prototypes remain.

The approved pre-implementation checkpoint is local commit `8bfb806` (`checkpoint: preserve existing wedding invite work`). It includes the exact 33-file set reviewed with the user. No remote push was made. Phase 3A implementation and documentation edits are currently uncommitted and unstaged.

## Implementation shape

- `src/routes/index.tsx` still owns the actual heading and landing page. It measures the rendered text after font readiness and on font-load, heading resize and window resize events.
- `BotanicalHeadlineEffect.tsx` overlays the semantic heading without replacing its text or affecting layout. It lazily loads the existing cluster and rendering modules on nearby fine-pointer activity, runs seeded growth/retraction on one animation loop, and disposes its owned clusters and listeners on unmount.
- `wildflower/typographyAnchors.ts` holds the exact anchor eligibility and focal selection functions now shared by production and `TypographyCompositionLab.tsx`.
- `HERO_BOTANICAL_CONFIG` in `config.ts` is the central Phase 3A config and internal feature switch. Current values are recorded in `FLOWER_EFFECT.md`.
- The hero overlay is now above the heading, while a 0.23-font-size head clearance test rejects bloom locations that intersect sampled glyph edges. Anchor selection reserves word regions for “Forever”, “Begins”, “with”, and “Invitation”. Hero stems are shorter/thinner and more curved, with two or three seeded leaves. The heading wrapper explicitly uses the normal arrow cursor.
- Production flowers use the high-resolution petal grid. The shared renderer draws at device pixel ratio (up to 3×), updates on ratio changes, and disables smoothing for the final canvas blit.
- `ThreeFlowers.tsx` is deleted because production now uses the Phase 2E integration. Existing garden/lab/prototype implementations remain available.

## Validation evidence

- `npm run build` passes. Build output contains existing `inputValidator()` deprecation and Cloudflare/Wrangler config warnings.
- Direct ESLint passes for the new effect, config and extracted anchor module. `npm run lint` fails at the installed wrapper (`require('../package.json')` missing). Direct full-project lint produces many existing formatting errors; the expanded touched-file lint also reports baseline formatting in older files.
- Project TypeScript check reports one existing unrelated error in `src/router.tsx:63`: the error route component types `error` as `Error`, while TanStack currently supplies `unknown`.
- `git diff --check` passes.
- Vite is running at `http://127.0.0.1:8080/` and returned HTTP 200 when queried with escalation. Native Chrome rendered the landing route. Browser automation discovery reports its host unavailable; Chrome's native UI is intermittently stale after reload/build.
- Prior live Chrome interaction verification during this task showed pointer-driven growth at more than one heading region, rapid movement, and complete retraction. The present Chrome screenshot shows the preserved landing layout and static clean heading with sampling debug hidden. A fresh post-change flower animation capture and current `/flower-lab` regression capture could not be reliably obtained from the stale browser UI.

Unverified: touch-only/mobile, reduced-motion, font/resize timing, hidden-tab/offscreen pausing, WebGL failure, multiple browser engines and production metrics. The user-requested visual refinements have not yet had a fresh live pointer screenshot/review. The isolated Phase 2E lab benchmark must not be used as production/GPU evidence.

## Existing checkpoint risks for a separate review

The approved checkpoint intentionally includes unrelated React Start/package/lockfile and Supabase edits. They were not changed during Phase 3A. Review those separately. In particular, the pre-existing Supabase admin-client fallback/public publishable key handling needs its own security/configuration review; do not fold that into the botanical change without a separate task.

## Review and next actions

Open `http://127.0.0.1:8080/`. The current development tab has sampling debug hidden. If the overlay appears, click **Hide Sampling Debug**; then move a mouse or pen slowly near the headline and away to inspect growing and retracting. The debug control is development-only and is absent from production. Review flower size, placement, subtlety and overlap with the heading/subheading.

After approval, capture reliable current screenshots and complete the still-unverified interaction/accessibility checks. Then record the visual decision and proceed only to the next approved phase. No implementation commit has been created after `8bfb806`.

## Landing page 5-column iPhone showcase (latest)

- Added `src/components/landing/IPhoneShowcase.tsx` and integrated it into `src/routes/index.tsx` below the hero CTA, replacing the single centered iPhone mockup while preserving the hero headline, botanical effect, copy, fonts, colors, and `Signature Templates` section.
- Layout: Responsive 5-column showcase (`lg:grid lg:grid-cols-5 lg:gap-5 lg:px-6`) on desktop (`>= 1024px`) with 2 iPhones per column (10 total) (`max-w-[238px]`, `aspect-[9/19]`, `rounded-[2.25rem]`, `border-[6px] border-[#1A1C19]`, Dynamic Island notch), and a horizontally scrollable snap carousel (`flex flex-nowrap overflow-x-auto snap-x snap-mandatory gap-4 px-5 pb-4`, `w-[68vw] max-w-[238px] snap-center`) on mobile/tablet (`< 1024px`). Outer columns sit highest, inner columns stagger `lg:mt-16`, and the center column staggers `lg:mt-32` with `screen-hero-invite.png` at the top. All 10 iPhones now use custom PNG screen assets. On initial load, CSS keyframe `iphone-column-rise` smoothly moves each frame/column from `translate3d(0, 220px, 0)` to its default position with staggered delays (`480ms`, `280ms`, `120ms`, `280ms`, `480ms`), and `hero-fade-up` animates the hero headline, subheading, and CTA. Scroll-driven rAF parallax shifts columns at `[-110, -45, 55, -45, -110]` on desktop and applies inner screen depth drift (`±28px`, `scale(1.1)`); both animations respect `prefers-reduced-motion: reduce`.
- Validation: `npm run build`, direct ESLint on `IPhoneShowcase.tsx`, and `git diff --check` pass. Live Chrome DevTools browser automation was unavailable (`DevToolsActivePort` not found), so visual layout in a live browser remains unverified by automation and should be visually inspected at `http://127.0.0.1:8080/`.

## Mobile showcase scroll clipping fix & Royal Cinematic hidden (latest)

- `src/components/landing/IPhoneShowcase.tsx`: Added `overflow-y-hidden` (with `lg:overflow-visible` on desktop) and `pt-2 pb-10 lg:pt-0 lg:pb-0` on the mobile horizontal carousel container so `overflow-x-auto` no longer coerces `overflow-y` to `auto` and captures vertical touch/scroll or clips the top of the iPhone frames during/after `animate-iphone-column-rise`. Also reduced the inner screen parallax drift multiplier from `28` to `22` so `scale(1.1)` covers the full frame at maximum scroll progress.
- `src/lib/templates.tsx`: Moved `royal-cinematic` out of `TEMPLATES` into `HIDDEN_TEMPLATES` while keeping `ALL_TEMPLATES` in `getTemplate()` so Royal Cinematic is hidden from the landing page, `/templates/$templateId` preview route, and editor template picker without breaking existing saved `royal-cinematic` invites.
- Validation: `npm run build` and `git diff --check` pass. Live mobile browser verification via automation was unavailable (`DevToolsActivePort` not found); verify in mobile Safari/Chrome by scrolling the homepage over the iPhone carousel.

## Blooming Lotus & Timeless Grace updates (latest)

- `public/blooming-lotus/couple-illustration.png`: Replaced with the user-supplied transparent RGBA couple illustration (864 × 1152).
- `src/components/templates/grace/Envelope.tsx`, `src/components/templates/grace/grace.css`, and `public/grace/*-gold.webp`: Replaced the flat yellow silhouette highlights with sculpted metallic gold ridge maps generated from the base `*.webp` flaps (trimming interior diagonal fold edges so fold bevels remain untouched), darkened resting `.tg-leaf > img` contrast, and animated a radial gold sweep expanding from the center of the seal outward after tapping.
- `public/grace/scene.jpg`, `src/components/templates/grace/TimelessGrace.tsx`, `src/components/templates/grace/demo.ts`, `src/components/templates/grace/grace.css`, and `src/lib/templates.tsx`: Replaced `scene.jpg` with the Hindu temple & Kush & Drashti artwork (with the baked-in top sky text cleaned so dynamic `{groomName} & {brideName}` renders cleanly over the arch while keeping the baked-in `Scroll down` visual under an accessible transparent button), and updated all template copy, timeline, Devanagari invocation/verse, attire, demo couple/venue, and tagline for a Hindu wedding occasion.
- Validation: Scoped ESLint, `git diff --check`, and `npm run build` pass after edits. Live browser inspection remains pending (Chrome remote debugging unavailable).

## Timeless Grace

The new template uses the existing InviteData interface. Visit /templates/timeless-grace and tap the seal. A second tap skips the opening. Scratch each date card or focus it and press Enter. The guest details field is local only and RSVP is disabled. The dress code and adults-only wording are fixed template copy. The optional player looks for soundtrack.mp3 or soundtrack.wav in src/components/templates/grace at build time. No audio file is bundled. Browser visual review is pending because local server binding and Chrome startup failed here.

## Blooming Lotus preview

Visit /blooming-lotus in development. Tap the seal or expand Motion for replay, pause, scrubbing and the six checkpoints. The isolated route uses the supplied petals and stationary first page. The palace comes from a 276 × 392 crop of the usage sheet. No tap-hand asset was supplied. The template registry and landing page remain unchanged.

Build and scoped lint passed. Software projection checks showed complete closed coverage across the tested phone sizes. Browser inspection remains pending because both local Chrome and WebKit failed to render in the sandbox. Check all six checkpoints, gesture handling, mobile resize and scroll restoration in a browser. The existing TypeScript error in src/router.tsx persists.


### Blooming Lotus — Mudra (`mudra.webp`) interaction (latest)

- Added `src/components/blooming-lotus/MudraHands.tsx`, `public/blooming-lotus/mudra.webp`, and `.bl-mudra*` styles in `src/components/blooming-lotus/lotus.css`, wired into `src/components/blooming-lotus/BloomingLotus.tsx`.
- After the 3s WebGL lotus bloom completes (`open === true`), the split two-palm `mudra.webp` hands enter from outside the left/right edges, articulate ring/little fingers, and fold into Namaste (`0 → 0.5`); tapping the folded hands parts and blurs them (`0.5 → 1`). The `DEV` Motion panel includes a Mudra scrubber (`0..1`) and `Hands Out` / `Namaste` / `Parted` checkpoints.
- `npm run build`, scoped ESLint (`MudraHands.tsx`, `BloomingLotus.tsx`), and `git diff --check` pass. Live browser inspection in Chrome could not run because `DevToolsActivePort` was not found.
