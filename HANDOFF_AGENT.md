# Agent handoff

Updated 2026-11-28T11:44:15Z — Claude.

Remaining work: [PLAN.md](PLAN.md); verified work: [HISTORY.md](HISTORY.md).

## Scope and checkout

Main tracks origin/main and is not pushed; remote and CI are unverified. Recent commits:
- f072e01: the ledger port plus Codex's second-round recovery fixes, from another session.
- d0d6468: hidden item IDs.
- The commit that carries this snapshot: Claude's check of those fixes, plus the setup roadmap's move to [agent/orchestration/ROADMAP_SETUP.md](agent/orchestration/ROADMAP_SETUP.md) with its links. The move came from the item-ID session.

The untracked design/ folder was left alone. No personal data, task or live run was touched.

## This change

- app/finish-run.mjs:
  - `previousRetry` validates due.json and due-selection.json only in folders after the newest valid finish record. Older folders were reconciled by that finish, so damage there no longer blocks every future finish.
  - finishRun still validates its own due.json.
  - A missing employer or portal key counts as none due.
- app/test-recovery-outcomes.mjs: the regression now expects an old damaged file not to block, and covers a due list with a missing kind. The harness accepts that shape.
- app/SETUP_WORKFLOW.md: the validation scope is described.
- Setup roadmap: M7.2 and M7.3 checked with evidence; status and next action updated.
- HISTORY and ORCHESTRATION_HISTORY have new entries.

Codex's other two fixes were reviewed and kept unchanged: reviewed files cannot waive capture, and `--active-portals` reconciles portal membership.

## Verification

- 30/30 recovery scenarios and full `npm test` pass.
- The reference comparison against 4931d22 is unchanged: 3 MUST and 5 SHOULD failures.
- Fixture-only.
- Not checked: whether alert services ever appear in coverage.sources, which `--active-portals` would drop from current coverage.

Uncommitted since then: the setup roadmap uses the orchestration roadmap's ✅/⬜ style. Its contents show each open milestone's remaining tasks, and its milestone checklists use ✅/⬜ instead of [x]/[ ]. Headings and wording are unchanged.

## Next action

- Agree the model and spend cap, then run M7.4: an attended rehearsal of a fresh-chat interview resume and a stopped search with saved pending work. The proposal is Sonnet 5.5 and USD 5.
- Then the M6 and M2–M5 acceptance rehearsals on both platforms, and the nontechnical-recipient trial.
- One scheduled run that uses ledger.mjs closes ROADMAP step 5[​](#n9uq).

No active operations.
