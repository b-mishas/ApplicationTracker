# Agent handoff

Updated 2026-11-30T09:52:34Z — Claude.

Remaining work: [PLAN.md](PLAN.md) (now a four-step "Path to shipping" plus "Later, or only if needed"); verified work: [HISTORY.md](HISTORY.md).

## Scope and checkout

main, tracking origin/main; not pushed, remote/CI unverified. Everything below is committed as `[Agent] Apply setup rehearsal findings, fit labels and ledger chain fix`. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone. JobTracker only read.

## This change

- **M7.4 rehearsal records:** materials-folder EVIDENCE.md filled; [SETUP_REHEARSAL_FEEDBACK.md](agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md) items 1–16; ROADMAP_SETUP closes M7, the M5 takeover and the M3 interview and geography checks; fresh-chat resume after every save point deferred (user).
- **Batch A (setup correctness, HISTORY #5ckp):** settings table at final approval (setup prompt step 9); setup creates the task itself on a local scheduler and checks it (step 10, guides/SETUP_CLAUDE.md, "the approved model"); optional task `model` in setup-state.mjs; self-check reuses data/reports/self-check with a no-delete lock (store.mjs `noDelete` no longer purges released locks). Codex reviewed; both findings fixed.
- **Batch B (interview, HISTORY #z5xt):** fresh-setup welcome with the user's seven-step list; CV asked only when missing; transition message pattern; grouped questions; employers 10–15 in batches; task-list items named after topics. Codex's batch B findings fixed; its calibration finding led to the fit labels.
- **Fit labels (HISTORY #r2n2):** stored 1–5 kept; shown as Great fit (5), Worth trying (4), Borderline (3), Probably not for me (1–2); user rates by number or label. Setup prompt, profile §8, routine Part B (fit frame, summary Fit column), CUSTOMIZE.md and copies. Filled routine prompts need refreshing for the new Part B.
- **Ledger follow-up (HISTORY #f94c):** sameAs chains re-pointed (A → B, then B → C makes A name C); exit codes 0/1/2 in header, routine and docs; tests for chains, a refused add on a populated ledger and CLI exit codes.
- **PLAN rewritten;** roadmap links updated; duplicate ROADMAP step 5 line removed; batch C deferred.

## Verification

Full `npm test` exit 0; templates match; git diff --check clean. Prompt changes unrehearsed; Cowork's task-creation tool unverified.

## Next action

- One real scheduled run in JobTracker; the user gives the run ID (PLAN 1[​](#8sxc)). JobTracker's own session handles its ports.
- Final Claude and Codex rehearsal (PLAN 2[​](#4cjg)).

No active operations.
