# Agent handoff

Updated 2026-11-30T17:30:00Z — Claude.

Remaining work: [PLAN.md](PLAN.md) ("Path to shipping" plus "Later, or only if needed"); verified work: [HISTORY.md](HISTORY.md); rehearsal findings: [SETUP_REHEARSAL_FEEDBACK.md](agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md) (items 1–31).

## Scope and checkout

main, tracking origin/main; not pushed, remote/CI unverified. Recent commits: 6ce8056 (final Claude rehearsal recorded, Codex "continue" note in START_HERE and guide), 152d395 (task pointer prompt) and a following documentation commit closing the setup and orchestration roadmaps. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone. JobTracker only read.

## Current state

- **Rehearsals done:** M7.4, Codex (setup works; unattended runs need "continue") and the final Claude rehearsal (setup from one brief; unattended scheduled run complete; ledger only through ledger.mjs; summary agrees with finish.json).
- **Scheduled task holds a one-line pointer:** `node app/setup-state.mjs task-prompt` prints `Read "agent/ROUTINE_PROMPT.filled.md" in this folder and follow it exactly. It is the complete instruction for this run.` Readback accepts only that line (spacing, line breaks, quote style and Markdown marks may differ; the path is exact). In the scheduling rehearsal setup created the task itself with it.
- **Roadmaps:** setup roadmap M1–M7 complete; checks that need a real user moved to its "First-user checks" section and PLAN Later 13. ROADMAP steps 5 and 8 and orchestration milestone 16 complete; their conditional items stay under Later.
- **Fit labels:** Perfect fit (5) to Marginal fit (1); stored 1–5 unchanged.

## Verification

Full `npm test` exit 0 after each change; templates match. Codex reviewed the pointer change; its finding (whitespace removal hid label and path changes) is fixed. No scheduled run with the pointer yet.

## Next action

- The rehearsal task in SetupRehearsal-Final ("Daily job search", weekdays 07:45 Europe/Vienna) is switched on; its first run on 1 Dec shows whether a run follows the pointer. Setup state there still records the old task ID until setup finishes verification.
- Build and test the packages (PLAN 1[​](#5dwj)), then the recipient trial (PLAN 2[​](#7qwh)).
- Push on request.

No active operations.
