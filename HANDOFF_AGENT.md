# Agent handoff

Updated 2026-11-29T18:36:28Z — Claude.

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

- Refresh C:\Users\misha\Claude\SetupRehearsal-M7 (lacks this change), then the user runs the four rehearsal chats (Sonnet 5.5, USD 5 cap approved; materials in SetupRehearsal-M7-materials). Add two agency listings for one client/contact with different roles to test the duplicate rule.
- Back-port the ledger fixes to JobTracker (user's go-ahead, own session), then the real scheduled run that closes ROADMAP step 5[​](#n9uq).

No active operations.
