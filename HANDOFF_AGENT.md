# Agent handoff

Updated 2026-11-30T15:40:00Z — Claude.

Remaining work: [PLAN.md](PLAN.md) ("Path to shipping" plus "Later, or only if needed"); verified work: [HISTORY.md](HISTORY.md); rehearsal findings: [SETUP_REHEARSAL_FEEDBACK.md](agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md) (items 1–24).

## Scope and checkout

main, tracking origin/main; not pushed, remote/CI unverified. HEAD 6ce8056, 12 commits ahead of origin (c3eebbe through 6ce8056). Only this line is uncommitted. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone. JobTracker only read.

## State after the Codex rehearsal (2026-11-30)

- **Setup works on Codex** after fixes: CV as a chat attachment; no export-language, summary-language or example-company questions; profile questions before approval; routine file holds only the prompt (copy box when pasting); activation independent of the task (user-confirmed task settings count; approval covers Part A only, so routine updates need no reconfirmation).
- **Codex daily search needs "continue" prompts:** four automation runs (GPT-6.1 Terra, medium and high effort) stopped early with no blocker. A chat-steered run finished after two "continue" prompts (16 imported; ledger through ledger.mjs; summary agrees with finish.json) but rated postings needing very good German at 4–5 for a B1 candidate. Decision: Codex stays supported; the user tells a stopped run to continue (guide, PLAN, roadmaps updated).
- **Routine rules since then** (9408239 and uncommitted): work to the end, no early stop, reasons in the summary, fallback for helpers that return nothing, profile caps before rating, a plain guard-stop message pointing back to the setup chat.
- **Fit labels:** Perfect fit (5), Good fit (4), Possible fit (3), Weak fit (2), Marginal fit (1); stored 1–5 unchanged.

## Verification

Full `npm test` exit 0 after each change; templates match. Prompt rules are unenforced by code; the Claude behaviour of the new setup and routine is unrehearsed.

## Next action

- Push on request.
- Finish rehearsal findings (PLAN 1[​](#88gn)). Final rehearsal done 2026-11-30: setup and the unattended run passed; setup did not create the task and gave no copy box (feedback items 25–30, HISTORY). Readback now compares wording only. Scheduling rehearsal: setup declined to retype the 67,000-character prompt, so the task now holds a one-line pointer (setup-state.mjs task-prompt; uncommitted, tested). SetupRehearsal-Final refreshed with it; repeat the rehearsal (RUNBOOK-SCHEDULING.md).
- START_HERE.html now tells Codex users to type "continue" when a search stops early (user-approved 2026-11-30).

No active operations.
