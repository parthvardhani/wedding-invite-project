# Wedding Invite — agent instructions

Read docs/PROJECT_CONTEXT.md, DESIGN_SYSTEM.md, FLOWER_EFFECT.md, ROADMAP.md and HANDOFF.md (all under docs/) before changing the hero. Inspect actual source and existing repository instructions; reconcile discrepancies with the user. These notes are a handoff, not proof of implementation.

- Preserve existing user changes. Start with git status, diff --stat and relevant diffs; never reset, discard, stage everything, commit or push without permission. Recommend a reviewed checkpoint before implementation.
- Work directly in the repository; investigate root causes rather than repeatedly asking for pasted code. Follow existing architecture and naming conventions. Avoid duplicate engines and unnecessary dependencies.
- Preserve approved landing page layout, copy, fonts, colours, responsive behaviour and existing invite templates unless explicitly asked to change them.
- For visual work, inspect actual browser output when tooling permits; use screenshots and interaction tests, not build success as evidence of visual correctness. Report unavailable tests honestly.
- Run relevant existing tests and npm run build after changes. Report files changed, decisions, limitations and reproducible test steps. Never claim tests not run.
- Keep changes scoped to the current phase. Update docs/HANDOFF.md and docs/ROADMAP.md after substantive work, distinguishing verified facts from assumptions. Ask before major redesigns or irreversible actions.
