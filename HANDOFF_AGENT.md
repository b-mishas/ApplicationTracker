# Agent handoff

Updated 2026-11-30T11:57:43Z — Claude.

Remaining work: [PLAN.md](PLAN.md) (now a four-step "Path to shipping" plus "Later, or only if needed"); verified work: [HISTORY.md](HISTORY.md).

## Scope and checkout

main, tracking origin/main; not pushed, remote/CI unverified. Everything below is committed as `[Agent] Apply setup rehearsal findings, fit labels and ledger chain fix`. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone. JobTracker only read.

## This change

- **M7.4 rehearsal records:** materials-folder EVIDENCE.md filled; [SETUP_REHEARSAL_FEEDBACK.md](agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md) items 1–16; ROADMAP_SETUP closes M7, the M5 takeover and the M3 interview and geography checks; fresh-chat resume after every save point deferred (user).
- **Batch A (setup correctness, HISTORY #5ckp):** settings table at final approval (setup prompt step 9); setup creates the task itself on a local scheduler and checks it (step 10, guides/SETUP_CLAUDE.md, "the approved model"); optional task `model` in setup-state.mjs; self-check reuses data/reports/self-check with a no-delete lock (store.mjs `noDelete` no longer purges released locks). Codex reviewed; both findings fixed.
- **Batch B (interview, HISTORY #z5xt):** fresh-setup welcome with the user's seven-step list; CV asked only when missing; transition message pattern; grouped questions; employers 10–15 in batches; task-list items named after topics. Codex's batch B findings fixed; its calibration finding led to the fit labels.
- **Fit labels (HISTORY #r2n2):** stored 1–5 kept; shown as Perfect fit (5), Good fit (4), Possible fit (3), Weak fit (2), Marginal fit (1); user rates by number or label. Setup prompt, profile §8, routine Part B (fit frame, summary Fit column), CUSTOMIZE.md and copies. Filled routine prompts need refreshing for the new Part B.
- **Ledger follow-up (HISTORY #f94c):** sameAs chains re-pointed (A → B, then B → C makes A name C); exit codes 0/1/2 in header, routine and docs; tests for chains, a refused add on a populated ledger and CLI exit codes.
- **PLAN rewritten;** roadmap links updated; duplicate ROADMAP step 5 line removed; batch C deferred.

## Verification

Full `npm test` exit 0; templates match; git diff --check clean. Prompt changes unrehearsed; Cowork's task-creation tool unverified.

## Next action

- Final Claude and Codex rehearsal, including the ledger check on its scheduled runs (PLAN 1[​](#4cjg)). The M7.4 recovery run already passed that check; a JobTracker run at real volume is optional (PLAN Later 12[​](#8sxc)).

Codex rehearsal prepared (2026-11-30): C:\Users\misha\Claude\SetupRehearsal-Codex staged from c3eebbe with the release layout (self-check ok, tracker empty, fictional CV); materials (RUNBOOK, CANDIDATE_ANSWERS, EVIDENCE) in SetupRehearsal-Codex-materials. Model and cap await the user. Nothing has run.

## For Codex review: setup no longer deadlocks on the task (2026-11-30, uncommitted)

Codex rehearsal finding: setup created a chat-bound automation it could not inspect, could not verify folder or model, so final approval stayed stale, setup stayed in editing mode and the guard blocked every run, including the test run meant to verify the task.

- app/setup-state.mjs: the final-approval fingerprint (`readiness.configuration`) no longer includes the task; a task change alters only `readiness.operation` (scheduled operation unverified). An approval saved with the old task-including fingerprint (`legacyConfiguration`, computed with the current task) is accepted and, on the next save, converted to the current fingerprint before a task change can stale it (Codex review fix; regression covers save, task change, and refusal of an arbitrary fingerprint). SETUP_WORKFLOW.md no longer calls the model part of the approved configuration.
- agent/SETUP_PROMPT.md step 10 (and copy): compare task settings (run on this computer, new chat per run, folder, model, days, time, timezone) with the approved table; what tools cannot read, the user checks on the settings screen and their confirmation is the evidence; never send the user to a setting not seen in the app; activate as soon as readiness passes; task doubts reported as unverified with one thing to check; first scheduled run is the final proof.
- app/SETUP_WORKFLOW.md: the same contract. guides/SETUP_CODEX.md (and copy): turn on *Run on this computer* and *Start each run in new chat*.
- test-setup-state.mjs: a task schedule change keeps final approval and activation, and makes operation unverified (fails on the previous helper). Full `npm test` exit 0.
- Not verified: Codex automation behaviour with *Start each run in new chat*; the label names come from the user's screenshot.

No active operations.
