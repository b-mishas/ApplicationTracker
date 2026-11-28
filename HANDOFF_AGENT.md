# Agent handoff

Updated 2026-11-28T11:30Z — Claude.

Remaining work: [PLAN.md](PLAN.md); verified work: [HISTORY.md](HISTORY.md).

## Scope and checkout

Main is at f072e01 (ledger port from JobTracker plus the M7 review follow-up), not pushed; remote and CI are unverified. Uncommitted documentation work from this session:

- **Hidden item IDs adopted project-wide** (JobTracker's item-ids skill, copied to `.claude/skills/item-ids` and `.agents/skills/item-ids`). They are on PLAN items and tasks, ROADMAP steps and checklist items, orchestration milestones and HISTORY entries. Number references in PLAN, ROADMAP, the orchestration roadmap, this handoff and INTERFACE carry their targets' IDs, for example PLAN item 2[​](#h3z5). The rule is in CLAUDE.md and AGENTS.md. ROADMAP_SETUP.md and ORCHESTRATION_HISTORY.md have no IDs.
- **Orchestration roadmap rewritten:**
  - contents with ✅/⬜ for every milestone and checklist item;
  - milestones as headings, each with a bold result and key details;
  - milestones 14–16 added, where milestone 16[​](#hf3m) is proof in real runs;
  - removed guidance moved to ORCHESTRATION_HISTORY.
- **PLAN review:**
  - Item 2 now covers only the re-rating rule; its finish half is done.
  - The three finished M7 tasks left PLAN; the HISTORY entry "Setup recovery simplified (M7.1–M7.3)" records them.

## Verification

Script checks pass (scripts in the session scratchpad, not in the repository):
- visible text unchanged apart from intended edits;
- 213 IDs, each defined once;
- 39 references, all defined;
- every heading link resolves.

The template drift test passes. Not yet looked at in the desktop Markdown viewer.

## Next action

- Commit these documentation changes with the next substantive commit, or on request.
- Codex review of f072e01.
- One scheduled run that uses ledger.mjs, closing ROADMAP step 5[​](#n9uq).
- Rebuild dist before any release.

No active operations.
