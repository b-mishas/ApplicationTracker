# Agent handoff

Updated 2026-11-30T20:30:00Z — Claude.

Remaining work: [PLAN.md](PLAN.md) ("Path to shipping" plus "Later, or only if needed"); verified work: [HISTORY.md](HISTORY.md); rehearsal findings: [SETUP_REHEARSAL_FEEDBACK.md](agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md) (items 1–31).

## Scope and checkout

main, tracking origin/main; not pushed, remote/CI unverified. Recent commits: 6ce8056 (final Claude rehearsal recorded, Codex "continue" note in START_HERE and guide), 152d395 (task pointer prompt) and a following documentation commit closing the setup and orchestration roadmaps. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone. JobTracker only read.

## Current state

- **Rehearsals done:** M7.4, Codex (setup works; unattended runs need "continue") and the final Claude rehearsal (setup from one brief; unattended scheduled run complete; ledger only through ledger.mjs; summary agrees with finish.json).
- **Scheduled task holds a one-line pointer:** `node app/setup-state.mjs task-prompt` prints `Read "agent/ROUTINE_PROMPT.filled.md" in this folder in parts of at most 20,000 characters until you reach its last line, END OF SEARCH PROMPT, and follow it exactly. It is the complete instruction for this run.` Readback accepts only that line (spacing, line breaks, quote style and Markdown marks may differ; the path is exact). In the scheduling rehearsal setup created the task itself with it.
- **Complete reads:** tools can cut a long read without notice (JobTracker note, 30 Nov), so the pointer reads in parts up to the routine's end line `END OF SEARCH PROMPT` (`ROUTINE_END` in setup-state.mjs; test-templates checks the template ends with it). A hard rule says to reread only lost sections after compaction. The 5 routine lines over 2,000 characters are wrapped at sentence ends (a file viewer may shorten long lines); text otherwise unchanged. Installations made before this need the new pointer pasted once; the old one fails readback.
- **Codex review fixes:** finish-run.mjs recovery (previousRetry) now resolves evidence with finishing's runEvidence, so conflicting undated outcomes stay owed (regression in test-finish-run). The alert selection sentences now also read every find `--open` lists as `reassess`; PLAN Later 2[​](#h3z5) (enforce it in code) stays open.
- **Roadmaps:** setup roadmap M1–M7 complete; checks that need a real user moved to its "First-user checks" section and PLAN Later 13. ROADMAP steps 5 and 8 and orchestration milestone 16 complete; their conditional items stay under Later.
- **Fit labels:** Perfect fit (5) to Marginal fit (1); stored 1–5 unchanged.

## Verification

Full `npm test` exit 0 after each change; templates match. The chunked pointer is not yet tried in a scheduled run. Codex reviewed the pointer change; its finding (whitespace removal hid label and path changes) is fixed. A scheduled run read the routine file through the pointer and passed the guard.

## Next action

- Pointer verified (2026-11-30): a scheduled run of the rehearsal task read the routine file and passed the guard; the user stops it and pauses the task.
- Build and test the packages (PLAN 1[​](#5dwj)), then the recipient trial (PLAN 2[​](#7qwh)).
- Push on request.

No active operations.
## Codex review fix — 2026-11-30T18:08:48.103Z

This commit on main: capture-check.mjs and test-capture-check.mjs fix same-minute ledger ordering. Timestamped runs now follow manifest startedAt; ambiguous same-minute or equal-time runs remain open with a repair message. Focused capture-check and finish-run tests passed. Regression includes reversed random suffixes, equal timestamps and missing timestamps. History and orchestration history record the change. Existing release/diagnostics edits from Claude preserved. No package rebuild or live-data change; remote/CI unverified. Next: review this fix alongside pending release work. No active operations.

## Setup read protection — 2026-11-30T18:21:04.581Z

Codex: START_HERE, setup prompt and pristine copy now require complete contiguous reads through END OF SETUP PROMPT, using at most 20,000 characters per part and smaller parts after truncation. Long setup lines wrapped. Template regression passed; live platform loading untested. Commit authorized; unrelated release work preserved. No package rebuilt. Next: clean-package acceptance. Remote/CI unverified; no active operations.
