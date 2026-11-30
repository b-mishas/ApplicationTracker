# Agent handoff

Updated 2026-11-30T07:19:46Z — Claude.

Remaining work: [PLAN.md](PLAN.md); verified work: [HISTORY.md](HISTORY.md).

## Scope and checkout

main, tracking origin/main; the JobTracker LinkedIn lessons (FROM_JOBTRACKER_2026-11-29.md, JobTracker c3b7867, read only) are committed as `[Agent] Port JobTracker LinkedIn lessons` on top of b97d63e. Not pushed; remote/CI unverified. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone.

## Implemented

- app/capture-check.mjs: further `sources` links (LinkedIn, Indeed or marked `posting`) and looser names ("gGmbH", closing country, bracketed acronym, bracketed title ending) give `similar`, never `known`; a further link does not count as imported in `--open`.
- Routine and pristine copy: announced count from subject or mail text. A mail showing fewer jobs than announced (LinkedIn's six-job limit) is processed: alerts line stays `checked`, never retried, does not hold the checkpoint back, listed under `truncated`; app/finish-run.mjs copies these to finish.json `truncatedMails`, outside `retry`, for the Coverage line.
- Ledger and triage: unread finds stay pending with the cause; `excluded` rests on the find's own title or posting text and names the mismatch; title-fit 3+ orders reading, no cutoff. `duplicate`/`sameAs` need vacancy-specific evidence (same requisition/reference ID or posting details); similar title and city, or a shared client or recruiter contact alone, keep the find pending or uncertain.
- guides/JOB_ALERTS_GMAIL.md (and copy): six-job limit, 20-alert cap, plain phrases instead of Boolean operators, described as observed in November 2026 (not independently verified).

Codex's two review findings (truncation contract, client/contact wording) are resolved as above.

## Verification

Full `npm test` exit 0 (test-capture-check new scenario; test-finish-run asserts `truncatedMails` and no alerts item in `retry`, the list the next run inherits); templates match; git diff --check clean. Not live-tested; prompt compliance and extra reading cost unmeasured.

## Next action

- C:\Users\misha\Claude\SetupRehearsal-M7 is staged from 3d04a8d, refreshed with 27cf627 and 0b19982 (2026-11-29: the four search files byte-identical to main, self-check ok, data empty). The user runs the four rehearsal chats (Sonnet 5.5, USD 5 cap approved; materials in SetupRehearsal-M7-materials). Add two agency listings for one client/contact with different roles to test the duplicate rule. finish.json `truncatedMails` in the evidence is expected, not a failure. Rehearsal under way (chats 1–2 done); user feedback in agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md (proposals; only item 8 implemented). 2026-11-30 (committed after Codex review passed): setup-state.mjs compares the installed-prompt readback ignoring line endings, leading blank lines and trailing whitespace (scheduler drops them); setup prompt step 10 and copy explain it and list the task's model; SETUP_WORKFLOW.md, HISTORY #g5x7, test-setup-state.mjs regression (fails on the old helper); full `npm test` exit 0. setup-state.mjs and SETUP_WORKFLOW.md copied into the rehearsal; its readback now matches tolerantly, but its setup is still in editing phase with no final approval or task recorded, so setup must finish before chat 3. SETUP_PROMPT.md and START_HERE.html also carry another session's uncommitted COPY-marker removal, kept as is.
- Back-port the ledger fixes to JobTracker (user's go-ahead, own session), then the real scheduled run that closes ROADMAP step 5[​](#n9uq).

No active operations.
