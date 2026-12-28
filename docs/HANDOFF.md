# Current task — Phase 3A

First inspect repository instructions, git status, package scripts, production hero, lab and reusable modules. At handoff screenshot there were 26 source-control changes on main; current state unknown. Report existing changes and propose a safe checkpoint; do not commit without approval. Do not run another agent concurrently on same files.

After user authorizes implementation, integrate existing Phase 2E engine into actual landing page headline, preferably via BotanicalHeadlineEffect.tsx or existing conventions. Extract shared interaction logic without duplicating engine. Preserve /flower-lab and original prototypes. Do not redesign flowers or landing page.

Attach to real semantic headline DOM; sample actual glyph contours, respecting italic spans, responsive wrapping, font loading and resize. Transparent pointer-events:none overlay, no layout shifts, clipping or horizontal overflow. Correct coordinate transforms, DPR and stacking; avoid covering important glyph strokes or encroaching on subheading/CTA. Keep original headline intact. Use central config in FLOWER_EFFECT.md and reversible internal feature flag (no public toggle).

Idle: clean headline, no automatic blooms. Fine-pointer proximity: eligible anchors grow stems then unfurl petals with subtle stagger; avoid restarting on each movement. Preserve outward normals, collision avoidance, stable seeds and independent head orientation. Cap growing clusters at four; bound total including retracting. Exit: smooth complete retraction, continuous reversal on re-entry. Touch-only and reduced-motion: clean static headline. WebGL unavailable/context failure: graceful static fallback.

Use one renderer for hero; reuse resources, avoid per-pointer allocations and per-frame React state updates. Lazy load where practical without delaying text. Stop rAF when settled/idle (unless genuinely needed for visible motion); pause offscreen and document hidden. Dispose owned resources and cancel listeners/observers/frames on unmount; never dispose shared resources still in use.

Validate initial idle, slow and rapid cursor movement, exit/re-entry, complete retraction, desktop/mobile wrapping, touch, reduced motion, resize/font load, scroll offscreen, WebGL failure, repeated cycles and feature flag off. Check /flower-lab regressions. Run npm run build and available relevant tests. Capture browser screenshots and production metrics if tools permit; distinguish CPU submit from GPU timing and isolated lab from production. Report unavailable tests. Stop after 3A for user visual review.

Deliver: modified files, architecture, final config, flag location, actual URL, build/test results, browser evidence and limitations. Do not claim completion from build alone.
