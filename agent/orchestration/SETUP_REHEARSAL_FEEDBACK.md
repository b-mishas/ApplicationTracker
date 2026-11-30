# Setup rehearsal feedback (M7.4, 2026-11-30)

Observations from the combined setup rehearsal (Sonnet 5.5, rehearsal installation `SetupRehearsal-M7`, fictional candidate Mara). Items 1–8 are the user's observations during the interview; items 9–16 come from the evidence after the rehearsal (EVIDENCE.md in the materials folder, setup-state inspect, run folders). Each item lists the observation, the cause found in the current prompt or code, and a proposed change. Only item 8 is implemented; the decisions belong in [PLAN.md](../../PLAN.md) once agreed.

## Interaction and pacing (batch B, items 1–6: implemented 2026-11-30 in the setup prompt, unrehearsed)

1. **Five silent minutes at the start.** After the setup prompt was sent, the agent worked for over five minutes without a message.
   - Cause: [SETUP_PROMPT.md](../SETUP_PROMPT.md) orders installation and feasibility checks first (self-check, test batch, workbook helper, Gmail, browser, scheduler), so a missing essential capability is found before a long interview.
   - Proposal: keep the order, but open with one short message first: what setup will cover, that the checks take a few minutes, and why they come first. Alternatively ask for the CV and the first background questions in that message, so the user can answer while the checks run.

2. **Answers should be more concise and more structured, yet explain the plan.** The agent should say less per message, but always say what comes next and why, in one line (for example: "Next: three example postings to rate, so the search learns where your 'worth it' line is.").
   - Cause: the prompt already asks to "explain each step in one or two plain sentences" and to "tell me briefly what was saved and what comes next"; the agent did not apply it consistently.
   - Proposal: make it a fixed message pattern: what was saved, what comes next and why (one line each), then the questions.

3. **Questions in a plain numbered list.** The agent should group questions by topic.
   - Cause: step 3 asks for "short, numbered questions (at most 6 per message)".
   - Proposal: questions under short topic headings (for example *Roles*, *Location*, *Languages*), numbered within the message so the user can answer by number.

## Content

4. **Fit rating 1–5 may be too detailed for the user.** A 1–3 scale would be enough for the user's verdict.
   - Constraint: 1–5 is built into the routine, profile §8, the importer, the tracker's Fit column and filter, and existing data; the 2/3 boundary decides what is "worth my attention".
   - Decision (user, 2026-11-30): keep the stored 1–5 scale and show five labels: Perfect fit (5), Good fit (4), Possible fit (3), Weak fit (2), Marginal fit (1). The user rates by number or label, whichever is easier. Such positions stay in the tracker. Implemented in the setup prompt, profile, routine and CUSTOMIZE.md; tracker labels are a PLAN item.

5. **"I'll propose 20–40 employers" is too much at once.**
   - Cause: step 6 says "normally 20–40 employers overall".
   - Proposal: start with about 10–15 well-matched employers, reviewed in batches of five or so, and offer to add more later. The user's own named employers come first.

6. **Progress list in the app** ("Read setup rules…", "Employers, job alerts, Gmail and LinkedIn", "Find and rate a borderline (fit 3) posting").
   - Finding: this is the Claude app's own task list, written by the agent from its reading of the setup prompt. It is not generated from our orchestration: setup-state's `readiness.next` and `blockers` do not feed it, so step names and order can differ between runs and from the actual state.
   - Control: the panel shows whatever the agent writes with the app's task-list tool; the harness offers no hook to feed it. The setup prompt is the only lever: naming the exact list items and when to tick them steers a capable model well, but nothing enforces it.
   - Proposal (low priority): tell the agent to build its task list from the setup topics in [SETUP_WORKFLOW.md](../../app/SETUP_WORKFLOW.md) and to mark steps done from `setup-state.mjs inspect`, so the list reflects saved progress (and a resumed chat shows earlier steps as done).

## Starting the rehearsal

7. **The rehearsal pasted the whole setup prompt; START_HERE pastes a short starter.** A real user sends only the starter from START_HERE.html ("Read agent/SETUP_PROMPT.md in this folder and guide me through…").
   - Proposal: rehearse exactly as a user does. The runbook's chat 2 now uses the starter; chat 1 of later rehearsals should too. The rest of this rehearsal continues as is; the difference is noted in the evidence.

## Bug: installed prompt readback too strict

8. **Scheduled operation stays "unverified" because of whitespace.** *Fixed 2026-11-30 (HISTORY, setup-state.mjs and setup prompt step 10, model now listed in the installation details).* When creating the scheduled task, Claude's scheduler removed the blank line at the start and the line break at the end of the routine text. The readback no longer matched the filled file byte for byte, so the agent reported operation as unverified.
   - Cause: [setup-state.mjs](../../app/setup-state.mjs) compares the hash of the readback with the hash of the filled prompt (`Installed prompt differs`), and step 10 of the setup prompt asks to "compare exactly".
   - Proposal: compare after normalizing line endings and trimming leading and trailing blank lines on both sides; keep the exact Part B check against the pristine routine. Any change inside the text still fails.
   - Side effect worth keeping: the refusal stopped the task before it ran, and the user had not yet chosen a model, so it would have run on the default (Opus). The model must be an explicit item in the final installation details the user confirms, not something caught by accident.

## Findings from the evidence (2026-11-30)

The rehearsal passed M7.4: chat 4 continued chat 3's stopped run the same day, took over the setup discovery run and carried 20 undecided finds to the next run. The items below are what it did not get right.

### Batch A: setup correctness (implemented 2026-11-30, fixture-tested; prompt changes unrehearsed)

9. **The settings did not match the candidate's answers, despite a final approval.** karriere.at was not set up as a portal (active-portals.json empty, no portal due); the first look-back was 3 days instead of 1 (Gmail read 27–30 Nov); the schedule was weekly on Mondays 07:45 Europe/Berlin instead of weekdays 08:00 Europe/Vienna.
   - Cause: not established; either the agent did not apply the answers or the approval summary was too hard to check. Either way the user cannot catch it today.
   - Proposal: the final approval shows every operational setting as a short table (employers count, alerts label, portals, look-back, schedule, timezone, model, folder), each next to the answer it came from, and asks for one confirmation per row group.

10. **The scheduled task was created without the folder and without a model.** The user attached the folder after creation and had not chosen a model; only the readback bug (item 8) stopped it from running on the default model. The task (ID trig_…) is not among the Claude app's local scheduled tasks, and the agent's capability note says it could not list desktop-local tasks: it apparently had only the cloud-routine tool, and a cloud routine cannot reach a local folder.
    - Fact: Cowork can create local scheduled tasks itself (a scheduled-task tool with the folder, prompt and model), so the user should not need to create one by hand.
    - Proposal: setup creates the task itself with the local scheduled-task tool, with folder, model, schedule and prompt set at creation, paused; it then lists the task and checks each of these against the approved values. If only a cloud routine is available, setup stops and explains that it cannot reach the folder, then gives the manual steps from guides/SETUP_CLAUDE.md instead of creating it.

11. **The self-check failed because deleting is not allowed in the folder.** It writes a temporary tracker into data/.self-check-<random> and deletes it afterwards; without delete permission the cleanup check fails and the folders stay (two left in the rehearsal).
    - Decision (user, 2026-11-30): keep the files instead of asking for delete permission, which could worry the user. Proposal: reuse one fixed folder (data/reports/self-check/) that each check overwrites, and drop the cleanup check, as the tracker storage already does for lock files. The folder holds a few small files and one backup per check.

### Batch C: search quality (deferred 2026-11-30 until a real run shows the noise; PLAN "Later, or only if needed" 1)

12. **Title-only imports with dead links.** Three positions were imported Unverified with title only, two of them on pages returning 404 (Top Employers Institute, Jobgether) and one probably gone (Bitpanda). Proposal: a find whose only link is dead stays in the ledger with the cause instead of being imported, unless another source confirms it.

13. **Out-of-country finds stay pending.** Three HR data roles in Mendoza, Argentina stay pending and carry to the next run. The 0b19982 rule lets the agent exclude a find only on its own title or posting text, and these postings could not be read. Proposal: also allow exclusion on the location shown in the listing itself when it is outside every country in scope.

14. **One-off scripts.** The agent wrote many small scripts for its bookkeeping (data/reports/save*.py, s4.py, check5.py; in the run folder mk-dec.mjs, wrap.mjs, close.mjs and others). Proposal: list which steps they did (setup saves, ledger decisions, run closing) and add or document a helper call for each recurring one.

### Still untested

15. **LinkedIn fallback (M4):** the built-in browser could read LinkedIn, so the employer-page fallback was never needed or accepted. Make it an explicit step in the Codex rehearsal.

16. **Geography change (M3):** Munich was added correctly, but whether the CV or roles were asked again was not recorded. Record it in the Codex rehearsal.

### Order

Batch A (items 9–11) first, then batch B (items 1–5: opening message, grouped questions, 10–15 employers, three-way verdict, "next and why"), then batch C (items 12–14). Item 6 (progress list) and item 7 (starter prompt) need only small prompt or runbook edits. The Codex rehearsal waits for batches A and B.

## Codex rehearsal (2026-11-30)

Installation `SetupRehearsal-Codex` from c3eebbe, refreshed during the rehearsal; evidence in `SetupRehearsal-Codex-materials/EVIDENCE.md`.

17. **The CV in the folder could not be read.** Codex has no tool to extract PDF text and the package ships none; attaching the PDF to the chat worked. *Fixed (fad55ad): setup asks for the CV as a chat attachment; the folder is no longer expected to hold it.*
18. **Setup questions that confused the user:** the Excel export language, the summary language and the workbook's example company. *Fixed (fad55ad, 2c633db): none is asked any more.*
19. **Combined reconfirmation after "no exclusions" was saved.** Writing into an approved profile made the dependent approvals stale. *Fixed in the prompt (2c633db): every profile question, exclusions included, comes before profile approval.*
20. **A truncated filled prompt.** The agent copied from the middle of the routine's header. *Fixed (2c633db): the routine file holds only the prompt; the agent shows it in a copy box when the user must paste it.*
21. **Setup deadlocked on a task it could not inspect.** Codex created a chat-bound automation and invented a "local project automation" setting; final approval stayed stale and the guard blocked every run. *Fixed (2096416, a4b009c): activation no longer depends on the task; user-confirmed task settings count; the approval covers Part A only, so routine updates do not need a reconfirmation; Codex guide: Start each run in new chat.*
22. **Fit ratings ignored a profile cap.** Postings requiring very good or excellent German were rated 4–5 for a B1 candidate. *Fixed in the routine (9408239): caps apply before rating.*
23. **Codex stops early.** Unattended runs stopped after the first checks with no blocker, four times, also at high effort; in a chat it finished only after being told to continue twice. Routine rules added (9408239: work to the end, no early stop, reasons in the summary, fallback for helpers that return nothing) did not change it. *Decision: Codex stays supported; when a run stops before its summary, the user tells its chat to continue (Codex guide). The final rehearsal runs on Claude.*
24. **Guard stops gave no clear instruction.** *Fixed in the routine (uncommitted at the time of writing): a guard stop sends one plain message with the reason and the way back to the setup chat.*

## Final Claude rehearsal (2026-11-30)

Installation `SetupRehearsal-Final`, extracted from the Windows release ZIP of f69893a; one pasted brief, 3 employers, Gmail alerts only, 1-day look-back, Sonnet 5.5. Evidence in `SetupRehearsal-Final-materials/EVIDENCE.md`. Usage: setup about 11% of the daily limit, the run about 8%.

25. **Passed:** welcome list, CV once, brief used with six grouped follow-up questions, fit labels and numbers, only the named employers, settings table, LinkedIn fallback accepted and recorded, one unattended scheduled run to the end (6 minutes, coverage complete, posting-reader error replaced by browser reading), ledger only through ledger.mjs, summary agrees with finish.json, storage probe, all three setup outcomes (ready, verified, complete).
26. **Readback failed on formatting.** The scheduler added blank lines, indented two lines and padded the table; the wording was identical. *Fixed (uncommitted at the time of writing): setup-state.mjs ignores line endings, blank lines, indentation and table padding (after Codex review, spaces inside a line still count); setup prompt and SETUP_WORKFLOW.md say so.*
27. **Setup did not create the task.** The user created it; it was active when first read (setup paused it) and runs Mondays 09:46 Europe/Berlin instead of the approved weekdays 08:00 Europe/Vienna. Setup asked the user to create it (user, 2026-11-30); its reason is not in the evidence files. Setup ran inside the desktop app with ROOT under a /sessions/…/mnt path. *Prompt clarified (uncommitted at the time of writing): the scheduled-tasks tool creates a desktop task; give the task the folder as the computer names it. Confirm in a rehearsal of the scheduling step.*
28. **No copy box for the prompt.** The user had to create the task, but setup showed only the personal part of the prompt, not the whole filled prompt in a copy box as the setup prompt requires. *Fixed in the prompt (uncommitted at the time of writing): whenever the user creates the task or pastes the prompt, the steps include the whole filled prompt in a copy box, never only Part A.*
29. **Initial search stayed partial** until setup marked its own decisions file as reviewed; the run had taken over all 16 setup entries. Minor. *Open.*
30. **Not exercised:** the German-level cap (no German-required posting was rated; a level cap was applied instead). A summary count was unclear (summary "read 1", finish.json 2 full readings).

## Scheduling rehearsal (2026-11-30)

31. **Setup declined to create the task:** it could, but would have had to retype the 67,000-character prompt, risking copy errors, and the tool has no model setting. *Fixed (uncommitted at the time of writing): the task holds a one-line pointer to agent/ROUTINE_PROMPT.filled.md, printed by `setup-state.mjs task-prompt`; readback accepts only it (the full-prompt comparison of item 26 was removed). The model is still checked on the task's settings screen.*
