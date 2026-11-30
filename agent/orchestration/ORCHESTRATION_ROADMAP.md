# State-driven search orchestration

**Goal:** find relevant vacancies, assess them and store them reliably with economical context use.

## Contents

- [How to use this roadmap](#how-to-use-this-roadmap)
- [State and responsibilities](#state-and-responsibilities)
- [Invariants](#invariants)
- [Milestones](#milestones)
  - ✅ [1. Capture](#1--capture)
  - ✅ [2. Recovery](#2--recovery)
  - ✅ [3. Reporting](#3--reporting)
  - ✅ [4. Live measurement](#4--live-measurement)
  - ✅ [5. Simplification](#5--simplification)
  - ✅ [6. Small-model acceptance](#6--small-model-acceptance)
  - ✅ [7. Slim helper](#7--slim-helper)
  - ✅ [8. Hand-off and recovery rehearsal](#8--hand-off-and-recovery-rehearsal)
  - ✅ [9. Cheaper resume](#9--cheaper-resume)
  - ✅ [10. Unannounced interruption and next-day rehearsal](#10--unannounced-interruption-and-next-day-rehearsal)
  - ✅ [11. Break-even helper](#11--break-even-helper)
  - ✅ [12. Break-even check](#12--break-even-check)
  - ✅ [13. Capture check as default](#13--capture-check-as-default)
  - ✅ [14. End-of-run bookkeeping by script](#14--end-of-run-bookkeeping-by-script)
  - ✅ [15. Ledger written by a script](#15--ledger-written-by-a-script)
  - ✅ [16. Proof in real runs](#16--proof-in-real-runs)
    - ✅ Two scheduled runs: `--open` agrees with Not done
    - ✅ One scheduled run that writes its ledger only through `ledger.mjs`
    - Later: re-rating rule in code, only if a run shows the prose is not followed ([PLAN.md](../../PLAN.md#later-or-only-if-needed) item 2)
    - Later: LinkedIn alert and employer posting recognised as one vacancy ([PLAN.md](../../PLAN.md#later-or-only-if-needed) item 3)
- [Why this design](#why-this-design)
- [Next action](#next-action)

## How to use this roadmap

Read it before changing search sequencing, capture, checkpoints, recovery, retention or reporting. **Check the code before assuming something is implemented.** Amend the roadmap only when the overall plan changes (scope, priorities, sequencing or design direction). Details, decisions and verification go in [ORCHESTRATION_HISTORY.md](ORCHESTRATION_HISTORY.md), current checkout state in [HANDOFF_AGENT.md](../../HANDOFF_AGENT.md), brief entries in [HISTORY.md](../../HISTORY.md) and only a pointer in [PLAN.md](../../PLAN.md). This is maintainer guidance, not scheduled-run context or a pristine template.

The runtime contracts are the [routine](../ROUTINE_PROMPT.md), [workflow](../../app/SEARCH_WORKFLOW.md), [interface](../../INTERFACE_FOR_TRACKER.md) and [batch schema](../../app/batch.schema.json). Update the affected prompts and pristine copies together.

## State and responsibilities

| Artifact | Purpose |
|---|---|
| run-completion.json | **Identifies the run:** ID, start time, status, profile hash and the result files the ledger took in. |
| run-ledger.jsonl | **Tracks every vacancy found:** one line per find with identity, sources, state and decision. It is written only by `app/ledger.mjs`. The newest entry of a vacancy across runs counts. |
| due.json, source-evidence.jsonl | **Show what was due and what was actually checked:** method, pages and items seen, failures and where to continue. |
| finish.json | **Settles the run's books:** written by `app/finish-run.mjs`. It holds the outcome per source, counts and the retry list the next run carries. |
| coverage.json | **Decides what to check next time:** successful checks, access methods, dropped vacancies, refresh history. |
| jobs.json and importer reports | **Show what was stored.** Only the importer writes jobs.json. |

Scripts:
- `capture-check.mjs` is read-only. It labels each find `known`, `repeat`, `similar` or `new`, and `--open` lists finds of any run that still need work.
- `ledger.mjs` runs the check and records the finds (`add`), then applies decisions by find (`set`).
- `finish-run.mjs` ends a run.

The agent judges relevance and evidence. The retired state helper (milestones 5–12[​](#9aqa)[​](#jjy9)[​](#6s9a)[​](#x5sp)[​](#s2r8)[​](#6ca3)[​](#zc2q)[​](#nw5p)) is in commit 92e1d73.

**Terminology:** a job vacancy is a discovered role; the candidate is the job seeker. Identifiers that contain `candidate` stay unchanged for compatibility.

## Invariants

- **Capture immediately**, setup discoveries included, before selecting postings to read. Every vacancy captured has a decision or stays listed as pending.
- **Check finds at capture.** A find that shares a provider ID or posting URL with a stored record or dropped entry is recorded as a duplicate before anyone reads or rates it. Name-only matches are left to the agent.
- **Reconcile before finishing.** Every open find is decided or reported as not done, and stays listed for the next run.
- **Keep bookkeeping cheap.** Every script call costs a lead turn that re-reads the whole context. Use one call per batch of finds and one per batch of decisions, and put the command lines in the routine.
- **Assessment is not delivery.** Keep reusable results, and tell prepared batches apart from confirmed imports. Deduplicate conservatively: keep distinct vacancies and every source.
- Save after discovery and result batches, assessments, source attempts and imports, and before blocking calls. On restart, inspect saved pending work before repeating external work.
- Respect the current scope and profile. Temporary exclusions never become permanent preferences. Resume changing listings with overlap and deduplication.
- **Source work survives interruptions** through the finish and retry chain. Interrupted runs are taken over (`takenOverBy`), never deleted, and their saved finds must reach a ledger.
- **Source coverage needs evidence.** Partial listings never earn a successful check date.
- Derive delivery and "added this run" from jobs.json. The importer is idempotent, so an interrupted import is simply rerun.
- Keep all runs and unresolved work. Destructive pruning stays deferred.
- Derive counts from saved state and evidence. Name any uncertainty and never invent metrics.
- One lead writer; subagents only write result files.

Avoid self-reported call budgets, mid-run stop and resume protocols, a database or framework, transcript archives, serialized conversation state, copied page dumps, duplicate manual counters and narrative diaries.

## Milestones

Each milestone has its result in bold, then the key details; the full evidence, costs and limitations are in the history.

### 1. ✅ Capture[​](#6f45)

**Durable capture of vacancies and reusable assessments across setup and routine.**

- Acceptance: seven finds captured, three assessed and four pending survive a fresh-process recovery.

### 2. ✅ Recovery[​](#7t9w)

**Profile staleness, pending queries, saved cursors, safe retention and interruption checks from extraction to archival.**

- Interruption checks cover extraction, assessment, batch creation, inventory commit, report write and archival, including partial or ambiguous imports, missing or overwritten reports and preserved user fields.
- Receipt-based import recovery was later replaced by delivery derived from jobs.json (milestone 5[​](#9aqa)).

### 3. ✅ Reporting[​](#a3v5)

**Totals derived from saved state, with prompts aligned to them; no unsupported coverage claims.**

- Vacancy, task and import totals are generated, not counted by hand; counts reconcile or name their uncertainty.

### 4. ✅ Live measurement[​](#8uds)

**Continuous against interrupted runs, as a narrow evaluation with its limitations recorded.**

- Equivalent continuous and interrupted runs compared for retained vacancies, outcomes, repeated external reads and native token use.
- A narrow check, not full setup, browser or platform acceptance; excluded capabilities are recorded in the history.

### 5. ✅ Simplification[​](#9aqa)

**Dropped revision checks, call budgets, stop/resume and import receipts; delivery derived from jobs.json.**

- Kept capture, the cross-run `next` and the derived summary.
- Fixture-tested only.

### 6. ✅ Small-model acceptance[​](#jjy9)

**Equal results with and without the helpers; the helpers cost 57% more input, so the next step was to cut.**

- 2026-11-20, one run per arm on the intended models (smallest and middle subagents).
- Both arms: equal retention, no trap reads, exact counts. Recovery across runs was not exercised.

### 7. ✅ Slim helper[​](#6s9a)

**One helper with init, capture, resolve and summary.**

- Capture with the inventory and dropped-list check and earlier-run decisions, short IDs, no task list; posting reads delegated from three postings up.
- Fixture-tested only.

### 8. ✅ Hand-off and recovery rehearsal[​](#x5sp)

**Both arms lost nothing; the helper cost 15% more, so it was shrunk toward a capture check.**

- 2026-11-21, two repetitions per arm: a delegated employer batch with known vacancies under alternate URLs and IDs, stopped after assessment and before import, resumed by a fresh agent.
- No losses or duplicate imports, every saved rating reused. The helper rated no known vacancy (plain ledger: 3 per repetition, none imported) but repeated more work after resuming.

### 9. ✅ Cheaper resume[​](#s2r8)

**Continue today's unfinished run from saved evidence and extracts.**

- `init` continues today's unfinished run and lists result files never captured; failed sources are retried only under the retry rules (7d2529c).
- Fixture-tested only.

### 10. ✅ Unannounced interruption and next-day rehearsal[​](#6ca3)

**The carry-over prevented nothing the plain ledger missed and cost 12% more.**

- 2026-11-22, one capped pair (USD 2.78): aliases, a same-title requisition, an out-of-scope role, partial pagination, a transient failure and a due refresh; killed once a subagent result file was saved, then a next-day run.
- Both arms imported 5/5 relevant vacancies with no wrong or duplicate imports and finished all due work.

### 11. ✅ Break-even helper[​](#zc2q)

**Compact output; open finds carried into the current run.**

- One-line `capture` output, no re-printing of captured files, and a `summary` counting ratings by basis and source outcomes from source-evidence.jsonl.
- The routine also asks for filtered file reads and independent tool calls in one turn, with or without a helper.

### 12. ✅ Break-even check[​](#nw5p)

**Three arms at about equal cost. Only the plain ledger lost a vacancy, so the capture check was chosen.**

- 2026-11-22 on 92e1d73, USD 3.41 in total: full helper 1.10, capture check only 1.05, plain ledger 1.09.
- The plain ledger silently lost a same-title second requisition. The other two kept it but imported one out-of-scope role (NK-24318) on a rating judgement, which Codex's review called a policy ambiguity.

### 13. ✅ Capture check as default[​](#y8q3)

**`capture-check.mjs` with `--open` over all runs and a profile hash for re-rating; state helpers retired.**

- After Codex's review, `--open` covers all runs (newest entry per vacancy), lists unknown states and unreadable ledgers, and flags decisions under another profile.
- run-state.mjs and candidate-ledger.mjs are recoverable from 92e1d73.

### 14. ✅ End-of-run bookkeeping by script[​](#7rg5)

**`finish-run.mjs` from JobTracker (2026-11-24) derives finish.json, the retry list, `refreshed` and `dropped` from the run files.**

- finish.json holds the outcome per source, the counts and the retry list, and `--retry-for` hands that list to the next run.
- It also lists due sources without evidence, ratings without a full reading and unconfirmed refreshes.

### 15. ✅ Ledger written by a script[​](#wxv3)

**`ledger.mjs` from JobTracker (2026-11-28), after its 27 Nov lead kept the ledger with one-off scripts that edited lines by number. It also brought tenant-aware matching and summary counts from finish.json.**

- `add` records known finds as duplicates and merges repeats; `set` applies decisions by find, all or nothing.
- Replaying the 27 Nov alert files gave 319 ledger lines instead of 478. Fixture-tested here; no run of this routine with it yet.

### 16. ✅ Proof in real runs[​](#hf3m)

**The design has to hold in scheduled runs, not only in rehearsals.**

- ✅ Two JobTracker scheduled runs (23 and 27 Nov): `--open` agreed with Not done and no dropped find was lost; USD 4.71 and 10.11.[​](#2jfn)
- ✅ One scheduled run that writes its ledger only through `ledger.mjs`, with a summary that agrees with finish.json. Small scale passed: the M7.4 rehearsal recovery run (2026-11-30) wrote its ledger only through the script and its summary agreed with finish.json; the final Claude rehearsal's unattended scheduled run (2026-11-30) did the same; a JobTracker run at real volume is optional ([PLAN.md](../../PLAN.md#later-or-only-if-needed) item 12).[​](#sr29)
- Later, only if needed: re-rating rule in code ([PLAN.md](../../PLAN.md#later-or-only-if-needed) item 2[​](#h3z5)), only if a run shows `reassess` finds are not rated again.[​](#r7pb)
- Later: a LinkedIn alert and the employer posting of one job recognised as the same vacancy ([PLAN.md](../../PLAN.md#later-or-only-if-needed) item 3[​](#nns3)).[​](#6unq)

## Why this design

A rehearsal on 2026-11-19 lost plausible vacancies it had extracted, began discovery before capturing anything, stalled in browser access and wrote inconsistent summaries ([report](../../rehearsal/runs/terra-rehearsal-20261119T201042Z/evaluation/REPORT.md); local, may be absent). Commit 1fbdd54 answered it with the run evidence files, and 72a1467 added the state helper and this roadmap. Thirteen milestones of rehearsals then cut the helper back to the smallest design that lost nothing: a read-only check, a scripted ledger and a scripted finish.

## Next action

All milestones are complete. The remaining items are conditional or later ([PLAN.md](../../PLAN.md#later-or-only-if-needed) items 2, 3 and 12); revisit when a real run shows the need.
