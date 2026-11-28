# Agent handoff

Updated 2026-11-28T10:02Z — Claude.

## Scope and checkout

Main is at 7bb16e6, tracking origin/main; remote and CI are unverified. M7 recovery simplification was committed in b856b44. Two sets of agent changes are uncommitted in this checkout:

1. **Review follow-up to M7 (another session, about 09:23).** This changes app/finish-run.mjs (`sourceSelections` validation before any bookkeeping writes), setup-progress/reset/state, test-recovery-outcomes and one routine line on malformed source selections, plus CUSTOMIZE, SETUP_PROMPT, SETUP_WORKFLOW, INTERFACE and SEARCH_WORKFLOW. Its own notes are in ORCHESTRATION_HISTORY "Review fixes to the simplified recovery".
2. **Ledger port from JobTracker (this session; JobTracker cbae28a, 73497ef, f3478d2, c2d6068):**
   - New `app/ledger.mjs` and `app/test-ledger.mjs`, added to `npm test` and to the release file list in scripts/build-release.mjs.
   - app/capture-check.mjs: `classify`/`describe`/`findLine` exports, Workday-tenant job-ID matching, LinkedIn and Indeed IDs treated like URLs, `--open` aliases with company and tenant. Tests are in test-capture-check.mjs.
   - app/finish-run.mjs: `linkFinder.matched`, `reads.titleOnly` and `due` counts. Tests are in test-finish-run.mjs.
   - Routine (both copies): ledger only through ledger.mjs, a `source` on every find, `set` decisions with `sameAs`, summary counts from finish.json, and no printing of the prompt or script source.
   - Docs: SEARCH_WORKFLOW, INTERFACE, ROADMAP step 5, the orchestration roadmap next action, PLAN item 1 and both histories.

Both sets touch finish-run.mjs, the routine, SEARCH_WORKFLOW and INTERFACE, so they cannot be committed apart by whole file. The untracked design/ folder was left alone.

## Verification

- Full `npm test`: exit 0. The template drift test passes.
- JobTracker's regressions pass here: tenants, LinkedIn alias, assessed under another tenant, the ledger add/set scenarios and link finder matched.
- Fixture-only. No agent run of this routine has used ledger.mjs yet.

## Not ported

- Board-script access and JobTracker's `runLog` counts block. This project has no board script and no counts in run-log.json.
- The cost table columns, because there is no run-costs.md here.

## Next action

- Commit (user decision): one commit for both sets, or `git add -p` per hunk.
- Codex review of the ledger port.
- One scheduled run that writes its ledger only through ledger.mjs closes ROADMAP step 5. The open PLAN items 2 and 3 are still listed there.
- Rebuild dist before any release (PLAN, Before shipping 2).

No active operations.
