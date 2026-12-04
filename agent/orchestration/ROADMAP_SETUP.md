# State-driven setup — implementation roadmap

Status: M1–M7 complete, 2026-11-30. Contracts, state/recovery helpers and revised setup/routine instructions are implemented and fixture-tested; the M7.4, Codex and final Claude rehearsals passed, and setup created the scheduled task itself with the one-line pointer prompt. Remaining checks need a real user or platform and are listed under [First-user checks](#first-user-checks). Batch C (search quality) is deferred until a real run shows the need. On Codex the user tells a stopped run to continue. Findings: [SETUP_REHEARSAL_FEEDBACK.md](SETUP_REHEARSAL_FEEDBACK.md). This is maintainer guidance, not an installed setup prompt or scheduled-run instruction. Installed helper contract: [app/SETUP_WORKFLOW.md](../../app/SETUP_WORKFLOW.md).

## Contents

1. [Implementation milestones](#1-implementation-milestones)
   - ✅ [M1 — Specify state and readiness contracts](#-m1--specify-state-and-readiness-contracts)
   - ✅ [M2 — Add durable state and conservative resume](#m2--add-durable-state-and-conservative-resume)
     - ✅ Implementation (8 items)
     - Deferred: fresh-chat resume after each save point
     - Task discovery, no duplicate task: moved to first-user checks
   - ✅ [M3 — Rework the interview and calibration](#m3--rework-the-interview-and-calibration)
     - ✅ Implementation (11 items)
     - ✅ Fictional-candidate interview: no invented facts, fit 2/3 resolved (Claude)
     - ✅ Geography change revisited without asking again (Claude)
     - ✅ Interview changes from the M7.4 rehearsal tried in a rehearsal (Claude, 2026-11-30)
   - ✅ [M4 — Move feasibility early and make installation repeatable](#m4--move-feasibility-early-and-make-installation-repeatable)
     - ✅ Implementation (10 items)
     - Missing capabilities caught early: moved to first-user checks
     - ✅ Accepted LinkedIn fallback (Claude)
     - ✅ Setup creates the task itself (Claude, pointer prompt)
     - No second task, Codex installation: moved to first-user checks
   - ✅ [M5 — Preserve discovery handover and verify readiness](#m5--preserve-discovery-handover-and-verify-readiness)
     - ✅ Implementation (6 items)
     - ✅ First routine takes over setup's pending and assessed work
   - ✅ [M6 — Integrate and rehearse](#m6--integrate-and-rehearse)
     - ✅ Prompts, docs, diagnostics and focused tests (4 items)
     - ✅ Fictional setup/resume rehearsals and scheduled runs on Claude and Codex
     - Recipient trial: moved to first-user checks
   - ✅ [M7 — Evaluate recovery simplification before broader acceptance](#-m7--evaluate-recovery-simplification-before-broader-acceptance)
     - ✅ M7.1–M7.3 Baseline, replacement and design choice
     - ✅ M7.4 Attended recovery rehearsal
     - ✅ M7.5 Integration complete
   - ⬜ [First-user checks](#first-user-checks) (after shipping)
2. [Objective and boundaries](#2-objective-and-boundaries)
3. [Original baseline and problems addressed](#3-original-baseline-and-problems-addressed)
4. [State and ownership](#4-state-and-ownership)
5. [Execution model and dependencies](#5-execution-model-and-dependencies)
6. [Completion contract](#6-completion-contract)
7. [Verification scenarios](#7-verification-scenarios)
8. [Next action](#8-next-action)

**Progress key:** a ✅ implementation item means the helper or instruction change is present; record whether its evidence is a fixture test, instruction review or live verification. A ⬜ item still needs implementation or acceptance evidence. ✅ marks a milestone whose implementation and acceptance tasks have all passed, ⬜ one with work left; the contents show each open milestone's remaining tasks. Keep remaining acceptance work as explicit ⬜ tasks, not only prose. M1 is complete. M2–M5 have implementation in place; their acceptance depends on the attended rehearsals in M6. The unmarked design/reference sections are not unfinished implementation milestones.

## 1. Implementation milestones

Unchecked items remain open acceptance work even where helpers or instructions have been implemented. Record implementation and verification evidence separately; do not infer platform acceptance from code presence or fixture tests.

### ✅ M1 — Specify state and readiness contracts

- ✅ Map each current setup step to required inputs, artifacts, approvals, failure handling and prerequisites.
- ✅ Finalize the minimal schema, allowed states, stale-approval handling and diagnostic boundary.
- ✅ Define required versus optional source capabilities. Gmail remains required for the current Gmail-based routine; direct LinkedIn access can be an explicitly accepted limitation with employer-page fallback. A Gmail-free mode requires a separate routine design decision.
- ✅ Define the three outcomes in section 6 and document legacy installations without state.

Acceptance: walkthroughs of fresh setup, partial setup and reconfiguration reach an unambiguous next action; contradictory states cannot count as ready. Schema validation proves structure only, never user approval or factual truth.

### M2 — Add durable state and conservative resume

- ✅ Implement state persistence and validation with existing Node facilities. Prefer a small validator/persistence helper only where it prevents concrete errors; no framework or per-tool bookkeeping.
- ✅ Detect missing, malformed and unknown-version state; reconcile actual artifacts before trusting status flags.
- ✅ Implement targeted invalidation and preserve approved unaffected topics.
- ✅ Preserve pending source work across resumes and selective resets: finish-run `--retry-for` carries the newest retry list plus unchecked due sources of later unfinished runs, and resets clear only affected checkpoints (M7 retired the selection journal and scope-transition history).
- ✅ Order source outcomes by system-clock `at` timestamps (M7 retired the selection-precision rule with the journal).
- ✅ Preserve orphan evidence: the routine takes interrupted folders over (`takenOverBy`) and progress requires their saved finds in a run ledger (M7 replaced the attended fingerprint/handover classifier).
- ✅ Discover an existing scheduled task before creation. If creation succeeded but recording its ID failed, reconcile by installed prompt/folder and task details; ambiguous matches require clarification, not another task. (Instructions only; platform task discovery is unrehearsed.)
- ✅ Preserve existing employer rows and configuration. Use wholesale replacement only for an explicitly reviewed replacement; it is not a resume default.

Acceptance tasks (run as part of the M6 attended rehearsals):

- Deferred (user, 2026-11-30): verify fresh-session recovery after each save boundary retains saved answers and approved content, including artifact/state mismatches and stale approvals. Users are expected to continue in the same chat; one fresh-chat resume (at calibration) passed in the M7.4 rehearsal, and the helpers rebuild state from saved files on any entry.
- Moved to [First-user checks](#first-user-checks) (2026-11-30): Verify task discovery and recovery on each supported platform, including interruption after task creation; no duplicate task is created.

### M3 — Rework the interview and calibration

- ✅ Extract CV-supported facts first; ask only missing or ambiguous questions, at most six per message and fewer when complex.
- ✅ Distinguish confirmed experience, interests, uncertainty, hard constraints and preferences. Scope every always/never rule.
- ✅ Resolve conflicts such as keeping below-level roles versus always dropping junior roles, and incomplete source rotations.
- ✅ Collect strong, borderline and unsuitable calibration examples, including the 2/3 boundary. Record the assistant rating before revealing the user's verdict when feasible; label comparisons with already-seen verdicts honestly.
- ✅ Resolve attention-threshold disagreements explicitly. Do not optimize for numerical agreement alone or force endless rule changes for individual exceptions.
- ✅ Save agreed examples and explain remaining disagreement; require a reason that generalizes before changing a profile rule.
- ✅ Add final assembled-profile approval after source and calibration decisions, plus a placeholder/contradiction review.
- ✅ Give every setup message one pattern: what was saved, what comes next and why (one line each), then the questions grouped under topic headings. Open setup with a short plan and why the checks come first, so the first minutes are not silent. (M7.4 rehearsal feedback 1–3; instructions only, 2026-11-30.)
- ✅ Show the stored 1–5 scale with five labels, Perfect fit (5), Good fit (4), Possible fit (3), Weak fit (2), Marginal fit (1), and let the user rate by number or label. Discuss disagreements across 2/3. (Feedback 4, user decision 2026-11-30; instructions only.)
- ✅ Propose about 10–15 employers in batches of about five, the user's named employers first, instead of 20–40 at once. (Feedback 5; instructions only, CUSTOMIZE.md too.)
- ✅ Name the agent's own task-list items after the setup topics and tick them from inspect. Low priority: the app shows whatever the agent writes, so the prompt is the only lever. (Feedback 6; instructions only.)

Acceptance tasks (run as part of the M6 attended rehearsals):

- ✅ Verify an attended fictional-candidate interview preserves supported facts without invented qualifications and explicitly resolves fit 2/3 disagreements, including one-point differences. Live on Claude, 2026-11-30 (M7.4 rehearsal, fictional candidate Mara): calibration-evidence.json records the comparison honestly as non-independent (her ratings were visible first); the one 2/3 crossing (BI Developer with German C1: assistant 3, Mara 1) was resolved by a general rule in profile §8 (stated C1 rates 1); a fully read borderline posting was rated 2 by both, the assistant first. Codex not rehearsed.
- ✅ Verify a geography change revisits dependent decisions without asking again for the CV or unaffected approved answers. Live on Claude, 2026-11-30 (M7.4 rehearsal): Munich was added with its own rules (profile §4) and the CV was not asked for again (user's observation). Codex not rehearsed.
- ✅ Try the interview changes from the M7.4 rehearsal (opening overview, message pattern, fit labels, employer batches) in the next rehearsal and record whether they read better. Final Claude rehearsal (2026-11-30): welcome list first, CV asked once, one brief answered most questions and the rest came as six grouped questions, labels and numbers both used, only the three named employers.

### M4 — Move feasibility early and make installation repeatable

- ✅ Check ROOT, runtime, self-check, workbook access and available scheduling/source tools early. Record what was actually tested and in which environment.
- ✅ Distinguish validation-only success, installation health and successful scheduled import.
- ✅ Ask for timezone and other settings before checks depending on them. Explain first-run workload without claiming a fixed setup duration or unverified cost superiority of models.
- ✅ Verify current platform capabilities through owning documentation/tools when implementing; distinguish unavailable actions from user-required manual steps.
- ✅ Fill Part A, reject unresolved placeholders, compare Part B exactly and compare installed raw text with the saved file. If installed text cannot be read back, report verification pending.
- ✅ Reuse/update the identified task; ensure it targets the actual installation. Confirm schedule and permissions without unnecessarily repeating existing approvals. (Instructions only; unrehearsed on either platform.)
- ✅ The scheduled task holds only a one-line pointer to agent/ROUTINE_PROMPT.filled.md (`setup-state.mjs task-prompt`); readback accepts that line, tolerating spacing, line breaks and Markdown marks, with the path exact. Replaced the full-prompt comparison (d7a1248, 6ce8056) after setup declined to retype 67,000 characters (0fdbaf3, fixture tests; setup created the task with it in the scheduling rehearsal).
- ✅ At final approval, show the operational settings as one table (employers, alerts, portals, look-back, schedule, timezone, model, folder), each row checked against the saved answers; a mismatch is a question. (Instructions only, 2026-11-30: the M7.4 setup missed a portal, the look-back and the schedule despite approval.)
- ✅ Setup creates the task itself on a scheduler that runs on this computer, paused, with folder, model, schedule and prompt set, then lists it and compares it with the approved table; never a cloud routine, which cannot reach ROOT; manual steps otherwise. A recorded task `model` is part of the approved configuration (fixture test; task creation unrehearsed).
- ✅ Setup and its checks need no delete permission: the self-check's storage probe and the test batch reuse data/reports/self-check (fixture test, 2026-11-30).

Acceptance tasks (run as part of the M6 attended/platform rehearsals):

- Moved to [First-user checks](#first-user-checks) (2026-11-30): Verify essential-capability failures are exposed before a long interview, and distinguish unavailable platform actions from manual steps.
- ✅ Verify explicitly accepted LinkedIn fallback permits readiness without claiming direct LinkedIn access or complete coverage.
- Moved to [First-user checks](#first-user-checks) (2026-11-30); Claude part passed (setup created the task itself with the pointer prompt, scheduling rehearsal 2026-11-30): Verify installation/reinstallation on each supported platform targets the actual ROOT, preserves the approved prompt and schedule, and creates no second task for unchanged configuration.

### M5 — Preserve discovery handover and verify readiness

- ✅ Retain the existing capture-before-selection rule for discoveries during setup. Link the run in setup state; do not copy its vacancies into that state.
- ✅ Keep decisions provisional until applicable profile approval; preserve profile-hash behavior when calibration changes it.
- ✅ Distinguish historical calibration material from current actionable vacancies, preserving evidence without inadvertently treating a past application as a new discovery.
- ✅ Align setup's run records with current routine requirements, including reading evidence needed to reuse assessments, and mark them `setupDiscovery` so the routine takes them over instead of continuing them.
- ✅ Test the first routine's takeover of pending and assessed setup work in an attended rehearsal. Live, 2026-11-30 (M7.4 rehearsal): run-202611300834-av3i took over setup discovery run-202611300657-bh39 (`takenOverBy` set); its 20 undecided finds carry to the next run.
- ✅ Check finish.json/retry, capture-check --open, ledger, source evidence, inventory and importer reports together. Require honest unresolved-work reporting.
- ✅ Separate transient source failure from installation failure; do not claim complete coverage for an accepted limitation or pending backlog.

Acceptance: no setup discovery is silently lost; saved assessments are reused when valid; changed-profile decisions are reviewed; an empty successful import verifies empty-batch processing only; scheduled storage evidence and isolated positive-record acceptance remain separate; an incomplete search stays explicitly incomplete.

### M6 — Integrate and rehearse

- ✅ Update SETUP_PROMPT.md, CUSTOMIZE.md, affected profile/guides and pristine counterparts together. Keep the roadmap out of installed prompts.
- ✅ Update interface/workflow documentation for any actual new paths/helpers; adjust release inclusion/exclusion rules if needed. Do not rebuild ZIPs without an explicit packaging request.
- ✅ Preserve setup-log compatibility and verify diagnostics exclude setup-state contents.
- ✅ Run focused structural/recovery tests, template drift checks and document/link checks. Avoid testing prompt strings as a substitute for behavior.
- ✅ Conduct isolated fictional-user setup/resume rehearsals with retained evidence; agree model choice and spend cap before paid runs. Verify scheduled behavior on both supported assistant environments before claiming both supported paths work. Claude: fictional setup/resume and a stopped and recovered routine rehearsed 2026-11-30 (M7.4); final rehearsal 2026-11-30: setup from one brief and an unattended scheduled run to the end (task creation by setup still open, M4). Codex, 2026-11-30: setup completed (CV only as a chat attachment; a chat-bound automation it could not inspect, fixed by 2096416); the routine, chat-steered, finished with 16 imports after two prompts to continue, but all four unattended runs (GPT-6.1 Terra, medium and high effort) stopped early with no blocker. On Codex the user tells a stopped run to continue until a later model runs the search unattended.
- Moved to [First-user checks](#first-user-checks) (2026-11-30): Run an unaided nontechnical-recipient trial and record friction, repeated questions and unfinished steps.

Acceptance: scenario matrix below passes or has explicit unresolved limitations; no full acceptance claim from fixture tests alone. No runtime personal data in tracked files or release inputs.

### ✅ M7 — Evaluate recovery simplification before broader acceptance

**Objective:** choose the simplest recovery design that preserves saved answers, vacancies and required source work without false completion. Freeze recovery expansion during evaluation. Keep setup state/approvals, editing guards, safe workbook writes, storage checks, run tags and journalled checkpoint resets. Historical reconstruction, selection journals and generic orphan verification remain provisional until compared with a simpler design using existing records.

The M7 implementation plan was removed from PLAN.md after M7 closed (2026-11-30; it remains in git history). Results are in HISTORY.md and ORCHESTRATION_HISTORY.md.

- ✅ **M7.1 — Baseline ready:** common outcome criteria and current-design results recorded before prototyping. Shared scenarios in app/test-recovery-outcomes.mjs, reproducible against reference 4931d22 with `node scripts/compare-recovery-baseline.mjs`: first 14 scenarios gave 2 MUST and 3 SHOULD failures; the 21 shared scenarios after review give 3 MUST failures (false completion with a missing Gmail checkpoint and with never-selected employers; a finished legacy run's failed portal lost) and 5 SHOULD failures.
- ✅ **M7.2 — Replacement correct:** the same correctness and compatibility scenarios pass before selecting the replacement. Reopened 2026-11-28: Codex reproduced erased carried work, an older success satisfying a newer selection, suffix-based run order, hidden content after takeover and an empty finish.json passing. Fixed; the 9 regressions fail on the pre-fix version. Codex's re-review added fail-closed selection checks and `--active-portals` membership reconciliation (f072e01). Claude's check narrowed selection validation to folders the retry carry still reads and accepted a missing due.json kind as none, so an old damaged file cannot block every future finish. 30/30 scenarios (21 shared, 3 compatibility, 6 review fixes) pass.
- ✅ **M7.3 — Design selected:** correctness and burden comparison supports a documented choice. Simpler design retained after the review fixes. Against reference 4931d22, `node scripts/compare-recovery-baseline.mjs` shows 3 MUST and 5 SHOULD failures on the 21 shared scenarios; the current design shows none. Comparison in HISTORY.md and ORCHESTRATION_HISTORY.md.
- ✅ **M7.4 — Attended recovery verified:** one rehearsal with an agreed model/spend cap passes. Live, 2026-11-30, Sonnet 5.5, about 38 usage points: setup resumed in a fresh chat at calibration; a routine stopped after source selection was continued the same day by the next chat (run-202611300834-av3i), which finished it with 5 imports and 20 carried items and took over the setup discovery run. Findings (readback whitespace bug, fixed in d7a1248; settings that differ from the candidate answers; interview pacing) are in the materials folder EVIDENCE.md and [SETUP_REHEARSAL_FEEDBACK.md](SETUP_REHEARSAL_FEEDBACK.md).
- ✅ **M7.5 — Integration complete:** chosen implementation, tests, instructions and compatibility guidance agree; evidence and remaining acceptance work are recorded. Integrated ahead of M7.4 at the user's instruction (2026-11-28), with the reference recoverable at 4931d22. Closed 2026-11-30 after M7.4 passed: the 30 outcome scenarios pass, and the remaining acceptance work is recorded in M2–M6.

**Acceptance:** all five checkpoints pass with evidence. Failed gates block dependent work, not unrelated progress; passed gates do not require repeated permission. M7 precedes the remaining broad M6 platform/recipient rehearsals and does not replace them.

### First-user checks

Checked in the first real installations, starting with the recipient trial ([PLAN.md](../../PLAN.md#later-or-only-if-needed) Later 13[​](#yeg2) and Path to shipping 1[​](#7qwh)), not in another rehearsal. Moved here from M2, M4 and M6 on 2026-11-30 so those stages could close; each was implemented and fixture-tested, and these need a real user or platform.

- ⬜ Rerunning setup finds the existing task and creates no second one, on each platform (from M2 and M4).
- ⬜ A missing essential capability (for example Gmail) is reported before a long interview (from M4).
- ⬜ Codex installation creates one automation that targets ROOT (from M4).
- ✅ A scheduled run follows the one-line pointer: started from the Scheduled list (2026-11-30), it read agent/ROUTINE_PROMPT.filled.md and passed the setup guard; stopped after its first progress message.
- ✅ A scheduled run reads the routine in parts of at most 20,000 characters up to `END OF SEARCH PROMPT` (pointer changed 2026-11-30 after the JobTracker truncation note). Verified 2026-11-30 in a Cowork scheduled task on a test folder holding only the routine: afterwards, without rereading, it listed all 16 headings in order, including the `####` sub-heading in §2.[​](#9r92)
- ⬜ An unaided nontechnical recipient sets it up; record friction, repeated questions and unfinished steps (from M6).

## 2. Objective and boundaries

Turn a generic package into a personalized, usable job-search service through an understandable interview and verifiable installation. Setup must survive a pause or a new conversation, preserve approved work, and select its next action from saved facts and prerequisites.

Keep the existing profile, workbook, Part A and routine contracts. Add lightweight setup coordination; do not introduce a database, a general workflow engine, a transcript archive or a second vacancy ledger. The daily routine remains responsible for search execution. Only the importer writes inventory.

Related guidance: [main roadmap](../../ROADMAP.md), [search orchestration](ORCHESTRATION_ROADMAP.md), [interface](../../INTERFACE_FOR_TRACKER.md), [customization rules](../CUSTOMIZE.md). Preserve the search roadmap's capture, recovery and evidence invariants. Record implementation evidence in HISTORY.md and relevant orchestration details in agent/orchestration/ORCHESTRATION_HISTORY.md; keep HANDOFF_AGENT.md current. Update this roadmap for design or sequencing changes, not a session diary.

## 3. Original baseline and problems addressed

Before this implementation, setup persisted a diagnostic setup-log.json, personal artifacts and discoveries in a run ledger, but directed an eleven-step linear walkthrough rather than selecting unfinished work from state. The following findings motivated the changes; they are not claims that every issue remains present in the revised instructions.

- Access and scheduling feasibility are investigated after substantial personalization work.
- Profile approval precedes later changes to calibration and source configuration; no final consistency gate joins them.
- Calibration accepts a one-point disagreement even across the consequential fit 2/3 boundary. Asking for verdicts before an allegedly independent rating also weakens the comparison.
- LinkedIn fallback is allowed in step 8 but an access problem prevents completion in step 11.
- A validation-only import is described too strongly: it establishes neither inventory writes nor scheduled-environment access.
- Resume behavior does not explicitly reconcile existing profiles, employer lists, discovery folders or scheduled tasks before creating/replacing them.
- Final checks do not explicitly include the newer finish.json/retry reconciliation.

Review quality against personalization accuracy, interview effort, calibration validity, artifact consistency, technical feasibility, routine compatibility, recovery, privacy, readiness evidence and maintenance cost.

## 4. State and ownership

### Authoritative artifacts

| Artifact | Responsibility |
|---|---|
| profile/candidate_profile.md | Authoritative personal facts, search rules and approved calibration examples; drafts may be edited only while scheduled and active runs are excluded under the safe-editing contract |
| profile/companies.xlsx | Authoritative employer choices and priorities; preserve existing user content |
| agent/ROUTINE_PROMPT.filled.md | Approved Part A plus an exact copy of current Part B |
| data/reports/setup-state.json | Topic readiness, approvals, unresolved questions, capability evidence and artifact/task references |
| data/reports/setup-log.json | Existing minimal diagnostic record; no personal answers |
| Existing run folders and coverage.json | Vacancy capture, assessment, source coverage and search recovery, under the routine's contract |

The new state file is private runtime data. Do not place it in templates, releases, Git or diagnostic exports. Do not duplicate approved countries, strengths or exclusions in JSON. Store concise unresolved answers only when they cannot yet be placed unambiguously in the profile; clear them after reconciliation. Never store credentials, CV text, mail bodies or conversation transcripts.

### State contract

The exact implemented fields are defined in app/SETUP_WORKFLOW.md. The design requires:

- schemaVersion, setupId and system-clock UTC updatedAt.
- Topics keyed by stable semantic IDs (background, roles, seniority, geography, strengthsGaps, calibration, sources, employers, personalSettings). Use missing, draft, needs_answer, approved or needs_review; absent facts never mean approved.
- Per-topic artifact/section references and approval evidence tied to the content reviewed. Changes to relevant configuration content make affected approval stale. Use semantic topic/section fingerprints; exclude routine-maintained workbook fields as specified below. Do not invalidate unrelated topic approvals or operational evidence merely because file bytes changed. Approval and operational verification are distinct evidence with their own dependencies.
- Pending questions with stable IDs, affected topics and a short question. Distinguish unknown, declined and not applicable; do not convert an unknown into a negative fact.
- Capabilities with untested, verified, failed or unavailable, observedAt, execution context (interactive/scheduled), evidence reference and concise reason.
- Explicitly accepted limitations, their consequences and affected sources. Acceptance must come from the user, never from elapsed time or a tool failure.
- References to setup discovery run folders; installed task ID/platform and prompt fingerprint; latest verification run ID and tested configuration fingerprint.

Derive readiness from this evidence instead of independently maintaining a conflicting overall "done" flag. Keep operational state separate from safe diagnostic output. Saving an artifact precedes marking it approved; if interrupted between writes, reconcile on restart. Write state via a parsed temporary sibling file and atomic replacement. Preserve malformed or unsupported-version state for diagnosis; never silently reset it and overwrite personal artifacts.

## 5. Execution model and dependencies

On every entry, identify ROOT and inspect existing artifacts and any state. Classify fresh setup, continuation or reconfiguration. Missing state in an existing installation is not permission to treat it as blank: reconstruct draft readiness conservatively and ask only where approval or intent is unknown.

Select the next action by prerequisites:

1. Establish basic installation and capability feasibility before a long interview.
2. Extract supported facts from available material; ask short batches about missing decisions.
3. Save the answers and present concise topic-level confirmation.
4. Resolve contradictions and calibrate assessments.
5. Finalize employers, sources and personal settings; approve the assembled configuration.
6. Generate and install the routine, then verify actual scheduled execution.
7. Report personalization, operational readiness and initial-search progress separately.

Independent work may continue around a blocked optional source. A required unanswered question blocks only dependent work. Do not restart all topics after an edit.

| Change | Work that becomes stale |
|---|---|
| Strengths, gaps or fit definitions | Relevant calibration and profile approval; routine profile-hash reassessment rules still apply; no checkpoint replay |
| §7 mismatch signals or §9 special rules/exclusions | Calibration, employer/source suitability and replay of source checkpoints: listing readers use these before capture |
| Roles, seniority, geography or authorization | Relevant calibration, employer/source suitability, final profile approval and replay of all source checkpoints |
| Source choices | Source configuration, coverage expectations and replay of all source checkpoints |
| Employer rows only | Employer approval and replay of just the added/edited employers; Gmail and portal checkpoints retained |
| ROOT, Gmail label, timezone, summary language or look-back | Filled Part A, installed prompt comparison and affected operational verification; Gmail label and look-back also replay all checkpoints |
| Fixed Part B version | Filled prompt, installed comparison and affected acceptance checks |
| Schedule only | Schedule confirmation and verification; retain profile/calibration |
| Descriptive Name field only | Background/assembled approval and any changed Part A/task comparison; retain scope, calibration and employer/source suitability |

Save at meaningful boundaries (answer batch, approval, artifact change, capability result, task installation, test outcome), not after every tool call. One writer owns setup artifacts. Recovery uses files and observed task state, not the prior chat.

### Review decisions and implementation constraints

- **Protect active configuration:** before changing live artifacts, identify/pause all tasks targeting ROOT with authorization and wait for active executions to finish. Persist editing phase before edits; the new routine guard blocks new runs during editing or stale approval. Legacy installed tasks still require manual/platform coordination. Atomic writes of individual files do not protect the configuration as a whole.
- **Semantic approval fingerprints:** profile topics use section-level content; employer approval excludes row numbering, Last checked and Careers page. Routine bookkeeping does not invalidate approval or scheduled evidence. Calibration additionally depends on the reviewed personal facts/rules. Keep the search routine's existing profile-hash contract.
- **Scope-dependent search recovery:** changes to eligibility, roles or sources may leave uncaptured vacancies behind old checkpoints. Any eligibility, source or search-setting change replays all sources: clear Gmail/portal progress and employer successful dates in both workbook and coverage, preserving inventory/evidence. A change confined to employer rows replays only the added/edited employers. Strengths and gaps alone do not trigger replay. §7/§9 do trigger replay because listing readers can omit openings before the ledger sees them; reassessment alone is insufficient. A private write-ahead reset receipt supports interruption/retry. Review the look-back and workload; finer source-specific resets beyond employer rows are deferred until dependencies can be established reliably.
- **Evidence scope:** an empty successful import skips inventory replacement/backups. Require a temporary storage/backup probe in the actual scheduled context, plus isolated positive-record insertion/rendering acceptance; never add fictional personal inventory. Label each piece of evidence by what and where it actually tested.
- **Employer preservation:** revision-checked setup upsert changes only supplied approved fields/additions and retains other rows/content. Removal/renaming requires a reviewed replacement. The routine's restricted update operation stays restricted.
- **Calibration representation:** historical/calibration-only examples and reading evidence stay outside the actionable ledger; current actionable vacancies use its existing states. Do not invent a ledger state or let historical examples become pending work/dropped entries.
- **Accepted limitations reach the routine:** record consent/evidence in setup state and standing consequences in approved profile §10. Explicit no-direct-LinkedIn reading disables that test/reading while retaining employer fallback and optional alerts. Temporary errors do not become permanent exclusions; Gmail remains required.

The helper validates structure/fingerprints and derives readiness; it cannot prove user consent or an asserted scheduled execution context. Retained platform evidence and attended checks remain required.

### Readiness review refinements

All three dependent approvals have an explicit basis: calibration uses calibrationBasis, employers and sources use suitabilityBasis. Return actionable per-topic blockers rather than only needs_review. Keep whole-topic identity approval separate from dependency inputs: the recognized descriptive Name field does not alter search or assessment dependencies; authorization, experience/location/language and unknown prose remain conservative inputs.

Reset recovery is a central activation/search prerequisite even when scope equals lastActiveScope. An unfinished or malformed receipt must block both paths. If configuration was intentionally reverted during an interruption, allow an explicit stopped-search recovery that archives the receipt and replays both stores against the restored scope; never silently dismiss the journal.

Historical scheduled-operation proof and evolving search progress have separate evidence lifetimes. Operational verification depends on the installed prompt, installation and task identity, not on profile wording. Keep verification.runId; tag new search manifests with installation ID and scope fingerprint. Derive progress from the latest tagged run (finished, current scope, after the last reset), the carried retry list, employer/Gmail/portal checkpoints, coverage unfinished work, takeovers and open vacancies (M7). Later successful checks may resolve initial backlog; newer unfinished work must make progress partial again. Do not infer current scope from a newer filename or complete label.

### Astra refinement implementation (2026-11-27)

- Superseded by M7 (2026-11-28): selection generations/times, the selection journal and reconstructed scope transitions were replaced by the retry chain and reset-cleared checkpoints. Reset receipts still record from/to scopes and affected employers as provenance.
- Replay dependencies include §7/§9 because listing readers filter before capture. Strengths/gaps remain assessment-only. The profile validator exempts exact shipped guidance, not arbitrary quoted facts.
- Superseded by M7: attended orphan classification (fingerprints, byte copies, transfers) was replaced by routine takeover plus the captured-finds check. No deletion or inferred historical scope.
- Automated regression coverage supports these implementation checkboxes. Attended takeover, interrupted live searches and scheduled/recipient acceptance remain open above.

### Second review fixes (2026-11-27)

- Only the latest run must be finished with finish, due and source evidence. Older interrupted or taken-over runs contribute their dated outcomes and due lists where present; coverage `unfinished` and open finds carry their unresolved work, consistent with the orchestration invariants.
- Setup discovery runs carry `setupDiscovery: true` and the setupId and are listed in `discoveryRuns`. The routine takes them over (and, when guarded, any folder without guard identity) instead of continuing them, so a setup-day verification run gets the current installation/scope identity.
- A stopped-search confirmation must be newer than the last saved state; activation clears it.
- Suitability uses background inputs, roles, seniority, geography and §7/§9; calibration additionally uses strengths/gaps. Search scope excludes strengths/gaps, timezone and language, but includes §7/§9 listing filters.
- Inspect orders blockers by prerequisite and uses capabilities, limitations and discoveryRuns: verified Gmail gates activation, a standing §10 limitation needs recorded consent, and profile blockers name line numbers while ignoring quoted template guidance.
- The guard skips the search-progress scan; employer fingerprints sort locale-independently; optional state objects are shape-checked; previous-state backups are capped at 50.

## 6. Completion contract

Report three independent outcomes:

| Outcome | Evidence required |
|---|---|
| Personalization ready | Complete and consistent approved profile, employer/source choices, all required Part A settings; no unresolved blocking question |
| Scheduled operation verified | Installed task/prompt match; actual scheduled context accessed required resources, imported successfully and saved reconciled evidence for the tested configuration |
| Initial search complete/partial | Routine finish/retry and source evidence account for every due item and discovered vacancy; remaining work and limitations stated |

Overall setup can be ready with accepted limitations and a recoverable initial backlog, but must never label that backlog complete. Missing required access, wrong ROOT, failed import, stale installed prompt or unverified scheduled execution blocks operational verification. Zero new vacancies is legitimate; a successful empty batch verifies empty-batch processing, not inventory replacement, backup creation or positive-row rendering. Record the separate scheduled storage/backup probe and isolated positive-record insertion/rendering evidence required above. A probe does not establish that a positive import into the live inventory occurred. Never fabricate personal inventory or require a relevant vacancy to exist before setup can finish.

## 7. Verification scenarios

The matrix below includes checks of the current implementation. The M7 outcome scenarios (app/test-recovery-outcomes.mjs) are architecture-independent and replaced the selection-timestamp and orphan-receipt checks.

| Scenario | Required observation |
|---|---|
| Fresh fictional installation | Complete artifacts, approvals and operational evidence |
| Pause during interview; resume in new chat | Saved answers reused, unresolved questions remain explicit |
| Existing artifacts without setup state | No destructive reset or inferred blanket approval |
| Artifact saved but state write interrupted | Detect mismatch, reconcile conservatively |
| Malformed state / unknown version | Preserve evidence and personal files; actionable recovery |
| Profile edit after calibration | Only dependent approvals/checks become stale |
| Fit 2 versus 3; known verdict; ambiguous example | Threshold reviewed; independence not falsely claimed |
| Missing optional LinkedIn access | Explicit acceptance and fallback; truthful limited coverage |
| Gmail access missing | Required capability remains blocked |
| Task created before interruption | Existing task recovered; no duplicate |
| Installed prompt drift or wrong folder | Operational readiness fails until corrected |
| Setup discoveries, changed profile, first routine | All finds retained with valid decisions or explicit pending work |
| Empty results / transient site failure / usage interruption | Distinct successful-empty, partial and blocked outcomes |
| Reconfiguration with an existing or legacy running task | No draft or mixed configuration is read; pausing future triggers alone is insufficient |
| Routine workbook date/URL updates | Topic approvals and configuration verification remain current |
| Stale setup workbook edit | Reject changes based on an older revision; preserve unrelated fields and rows |
| Scope expansion and interrupted checkpoint reset | Replay within the reviewed interval; preserve evidence/inventory; resume reset before activating |
| Historical calibration-only example | Never becomes pending work, an import candidate or a dropped entry |
| Accepted source limitation | Approved profile drives the intended fallback; consent alone in setup state has no runtime effect |
| Empty scheduled import | No claim of inventory mutation; storage probe and positive-record evidence identified separately |
| Missing employer/source approval basis | Specific dependency blocker and the exact corrective field; documented approval procedure reaches readiness |
| Interrupted reset followed by scope revert | Activation and guard remain blocked until explicit journal recovery completes |
| Name correction versus authorization edit | Name retains search/assessment dependencies; authorization invalidates them |
| Partial verification then later completed search | Progress advances from matching source evidence while original operational proof is retained |
| Complete verification then later unfinished source work | Progress becomes partial; other-scope/untagged evidence cannot falsely complete it |
| Success then failure of one source within a run | The later attempt wins; the source stays owed |
| Finished run omits a carried source, or a later run reselects it | It stays owed until checked in the latest selecting run or later, or replayed by a completed reset |
| Two runs started in the same minute | Ordered by manifest startedAt, not by the random folder suffix |
| Taken-over folder with JSON results, unknown files or a stale empty receipt | Finds must reach a ledger; other files need `reviewed`; an empty receipt holds only while empty |
| Interrupted run with selected but unattempted sources | They are carried to the next run, also across selective resets; a removed source drops out after one run |
| Two selective resets with an unchanged pending source | It stays owed through both; affected employers are due by their cleared dates |
| Quoted unresolved facts versus exact template guidance | Fact placeholders and quoted examples have line-number blockers; exact guidance is exempt |
| Empty orphan, nested results and takeover | An all-empty folder needs nothing; a taken-over folder blocks completion until its saved finds are in a ledger |
| Full replay with Gmail or a source never completed | Initial search stays partial until every checkpoint is set |
| Diagnostics and package audit | No personal setup-state data exposed |
| Strengths or mismatch edit after activation | Calibration review only; suitability, scope and checkpoints unchanged |
| Employer added or edited, nothing else | Only those employers replayed; Gmail and portal checkpoints kept |
| Reconfiguration reusing an old stopped-search confirmation | Editing save rejected until a fresh confirmation |
| Run interrupted on an earlier day, later runs complete | Progress follows dated outcomes; no permanent block from the old folder |
| Verification on setup day with an unfinished setup discovery run | Routine starts a new tagged run and takes the setup finds over |

Measure user question/approval counts, repeated answers, elapsed interaction time, known token/cost usage and manual recovery interventions. Establish a baseline before claiming efficiency gains. Prefer the simplest implementation that passes recovery and correctness scenarios; expand only for demonstrated gaps.

## 8. Next action

M1–M7 are complete (HISTORY.md, [SETUP_REHEARSAL_FEEDBACK.md](SETUP_REHEARSAL_FEEDBACK.md)). Next, per [PLAN.md](../../PLAN.md#path-to-shipping): build and test the packages, then the recipient trial, which also covers the [first-user checks](#first-user-checks). Batch C stays in PLAN "Later, or only if needed". Agree model/spend cap before any further paid rehearsal. No branch switch, live scheduling, commit, push or distribution rebuild is authorized by this document.
