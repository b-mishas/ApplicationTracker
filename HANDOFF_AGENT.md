# Agent handoff

Updated 2026-11-30T12:59:09Z — Claude.

Remaining work: [PLAN.md](PLAN.md) ("Path to shipping" plus "Later, or only if needed"); verified work: [HISTORY.md](HISTORY.md); rehearsal findings: [SETUP_REHEARSAL_FEEDBACK.md](agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md) (items 1–24).

## Scope and checkout

main, tracking origin/main; not pushed, remote/CI unverified. Latest commits: c3eebbe, fad55ad, 2c633db, 2096416, 9408239, a4b009c. Uncommitted: the guard-stop message in the routine (and copy), this documentation update (PLAN, ROADMAP, ROADMAP_SETUP, feedback file, Codex guide, HISTORY, this handoff); PLAN, ROADMAP and the orchestration roadmap also carry another session's uncommitted edits. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md left alone. JobTracker only read.

## State after the Codex rehearsal (2026-11-30)

- **Setup works on Codex** after fixes: CV as a chat attachment; no export-language, summary-language or example-company questions; profile questions before approval; routine file holds only the prompt (copy box when pasting); activation independent of the task (user-confirmed task settings count; approval covers Part A only, so routine updates need no reconfirmation).
- **Codex cannot run the daily search unattended:** four automation runs (GPT-6.1 Terra, medium and high effort) stopped early with no blocker. A chat-steered run finished after two "continue" prompts (16 imported; ledger through ledger.mjs; summary agrees with finish.json) but rated postings needing very good German at 4–5 for a B1 candidate. Decision: Codex setup-only for now (guide, PLAN, roadmaps updated).
- **Routine rules since then** (9408239 and uncommitted): work to the end, no early stop, reasons in the summary, fallback for helpers that return nothing, profile caps before rating, a plain guard-stop message pointing back to the setup chat.
- **Fit labels:** Perfect fit (5), Good fit (4), Possible fit (3), Weak fit (2), Marginal fit (1); stored 1–5 unchanged.

## Verification

Full `npm test` exit 0 after each change; templates match. Prompt rules are unenforced by code; the Claude behaviour of the new setup and routine is unrehearsed.

## Next action

- Commit the uncommitted changes on request.
- Final rehearsal on Claude (PLAN 1[​](#4cjg)), including one unattended scheduled run checked like the M7.4 recovery run.
- START_HERE.html still names Codex as a full option ("ChatGPT plan with Codex"); changing it needs the user's approval.

No active operations.
