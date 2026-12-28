# Flower effect — verified technical handoff

## Production integration (Phase 3A)

The landing page at `/` renders the semantic `h1` unchanged and mounts `BotanicalHeadlineEffect` as a transparent, `aria-hidden`, pointer-events-none canvas overlay. The old `ThreeFlowers` landing implementation was removed; flower-lab routes and the older standalone prototypes remain available for comparison.

`BotanicalHeadlineEffect.tsx` uses `sampleGlyphContours` against the actual heading DOM. The sampler groups rendered text by visual line and preserves mixed regular/italic runs. `index.tsx` resamples after initial font readiness, later font loads, element resize and window resize. Shared anchor filtering and focal selection now live in `wildflower/typographyAnchors.ts`; both the typography lab and landing integration use these functions.

The production effect dynamically imports Three.js, `WildflowerCluster`, and `sharedRenderer` only after a fine mouse/pen pointer approaches an eligible anchor. It reuses the Phase 2E cluster and single shared renderer paths. The headline itself remains normal DOM text and is drawn above the overlay. No new dependencies were added.

The effect stays idle before proximity. It uses pointer enter/exit hysteresis, seeded species/cluster choices, outward contour normals, stem-tip collision checks, and a sampled clearance check around each primary flower head so blooms sit outside letter silhouettes. Four focal regions reserve candidates near “Forever”, “Begins”, “with”, and “Invitation”. It allows at most four growing clusters; up to eight instances, including retracting clusters, may animate concurrently. Growth is capped at 1200 ms with up to 90 ms deterministic stagger. Pointer exit retracts the flowers; re-entry can reverse an in-progress retraction. Animation frames stop when settled and pause when the heading leaves view or the document is hidden. The canvas is cleared for touch-only input, reduced-motion preference, WebGL initialization/render failure, or the internal flag being off.

## Current central configuration

`src/components/hero-flowers/config.ts` exports `HERO_BOTANICAL_CONFIG`:

| Setting | Value |
| --- | ---: |
| Internal feature flag (`enabled`) | `true` |
| Flower size ratio | `0.40` |
| Stem length ratio | `0.34` |
| Stem thickness ratio | `0.0055` |
| Bloom head clearance ratio | `0.23` |
| Stem curvature multiplier | `1.45` |
| Flower tilt | `1.05` radians |
| Minimum cluster spacing ratio | `0.60` |
| Pointer enter / exit radius ratios | `0.65 / 0.88` |
| Maximum growing / total animating clusters | `4 / 8` |
| Eligible anchor cap | `13` |
| Growth cap / maximum stagger | `1200 ms / 90 ms` |
| Stable seed | `BOTANICAL_CONFIG.seed` (`20261228`) |

The ratios are relative to the heading's computed font size except the radii (also relative to font size), animation durations, and cluster counts. The rollout switch is internal only; there is no public control.

Hero clusters use two or three leaves, based on the stable anchor index. They use the high-resolution shared petal grid. The shared canvas blit disables image smoothing and tracks the display pixel ratio (capped at 3×), including ratio changes after renderer creation. The hero overlay is above the heading so flowers remain visible; the mask clearance keeps the primary heads outside sampled glyph strokes. The heading wrapper uses the normal arrow cursor instead of the browser's text-selection cursor.

## Earlier engine and benchmark notes

The verified engine path is `flower-lab.tsx` → `WildflowerGardenLab.tsx` → `TypographyCompositionLab.tsx` → `WildflowerCluster.tsx` → `WildflowerMesh.ts`, with species definitions in `species.ts` and `sharedRenderer.ts` used for shared rendering. `sampleGlyphContours` supplies contour anchors and outward normals. The production integration does not replace or redesign these botanical modules.

Phase 2C–2E changes remain as documented in source and reviewed lab snapshots: tapered curved stems and branches, species-specific petals, attachment/orientation corrections, seeded variation, focal groups, and separate growing/retracting state. Cosmos petals and centre still appear somewhat overlapping/flat at small scale in reviewed lab screenshots; that was accepted for integration and is not a Phase 3A redesign target.

The earlier lab-only benchmark screenshot reported 10 clusters / 15 heads, 60 FPS, 16.7 ms rAF interval, 1.02 ms CPU submit, 237 draw calls and 143500 triangles. These readings are not production measurements, GPU timings, or browser-independent results.

## Verified Phase 3A status and limitations

- `npm run build` passes. Vite reports the existing TanStack `inputValidator()` deprecation messages and Cloudflare/Wrangler configuration warnings.
- Direct ESLint on the new `BotanicalHeadlineEffect.tsx`, central config and extracted anchor module passes. The repository `npm run lint` launcher is broken in the current `node_modules` installation; direct whole-project ESLint reports extensive existing Prettier violations. The broader scoped command also reports baseline formatting issues in older modified files.
- Whole-project TypeScript check still reports the existing `src/router.tsx` error route prop mismatch (`error` is `unknown`); no Phase 3A-specific type errors remain.
- Local Vite is reachable at `http://127.0.0.1:8080/` and returns HTTP 200 when checked with an escalated local request. The earlier blank Chrome view was a stale paused UI state, not a stopped dev server. Native Chrome has rendered the landing page; the browser automation host itself remains unavailable.
- A previous live desktop session visually exercised slow/rapid pointer movement, multiple focal areas, and full retraction. The current browser UI intermittently becomes stale and would not reliably navigate to `/flower-lab` after the build. A fresh post-change screenshot of the integrated flower animation and a post-change lab-route regression screenshot are still needed for final review.
- Not verified in this environment: mobile/touch-only rendering, reduced-motion runtime switching, font loading/resize, offscreen and hidden-tab pausing, WebGL failure, cross-browser behavior, and production performance metrics. Build success is not visual approval.
- The user requested a normal pointer shape, visible blooms outside the letters (including “with”), shorter and thinner curved stems with two or three leaves, and sharper geometry/rendering. These adjustments are implemented but still need fresh live pointer interaction and visual confirmation.
