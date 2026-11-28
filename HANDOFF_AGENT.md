# Agent handoff

Updated 2026-11-28T18:26:44Z — Claude.

Remaining work: [PLAN.md](PLAN.md); verified work: [HISTORY.md](HISTORY.md).

## Scope and checkout

Main is at 507f28f and tracks origin/main; it is not pushed, and remote and CI are unverified. Since 3d04a8d there are two Wrapper commits from Codex's other session. This session's Codex-review fixes are uncommitted. The PLAN, HISTORY and setup-roadmap edits from another session's "PLAN tidied" work are also uncommitted in the same files and are preserved. The untracked design/ folder was left alone. No personal data, task or live run was touched.

## This change (uncommitted)

app/ledger.mjs, two P1 defects from Codex's review:
- `add` is all or nothing. Any find without company, title or source writes nothing, lists no file in `inputs` and exits 1, so a resume cannot skip a find that needs repair.
- `set` refuses a `sameAs` whose target is, or becomes in the same call, a `sameAs` duplicate. A↔B cycles, in one call or across calls, can no longer hide both vacancies.

Also changed:
- app/test-ledger.mjs: regressions, each failing without its fix.
- Docs: the routine and pristine copy tell the agent to repair and re-add, and to name the line that stays. SEARCH_WORKFLOW and INTERFACE describe the behaviour.
- PLAN to-dos: a new item 6 to back-port both fixes to JobTracker before the real run; the later items are renumbered.
- HISTORY has a new entry.

## Verification

- Ledger tests and full `npm test` pass (exit 0).
- Recovery outcomes: 30/30.
- Templates match.

## Rehearsal (M7.4 plus the M2–M5 acceptance tasks; Sonnet 5.5, USD 5 cap approved)

- **Installation:** C:\Users\misha\Claude\SetupRehearsal-M7, staged from 3d04a8d. Now refreshed with the 9 changed files: ledger.mjs and other app files, the routine and package.json. Data stayed empty and the user's PDF CV was kept. Self-check passes.
- **Materials:** C:\Users\misha\Claude\SetupRehearsal-M7-materials. The user switched job alerts to a few real alert mails under `jt-rehearsal`.
- Nothing has run yet.

## Next action

- Commit these fixes before the rehearsal, so the evidence maps to a commit.
- The user runs the four rehearsal chats; then Claude checks the evidence.
- Back-port the ledger fixes to JobTracker (needs the user's go-ahead and its own session), then the real scheduled run that closes ROADMAP step 5[​](#n9uq).

No active operations.
