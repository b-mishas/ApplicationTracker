# Setup rehearsal feedback (M7.4, 2026-11-30)

User observations from the combined setup rehearsal (Sonnet 5.5, rehearsal installation `SetupRehearsal-M7`, fictional candidate Mara). Each item lists the observation, the cause found in the current prompt or code, and a proposed change. Only item 8 is implemented; the decisions belong in [PLAN.md](../../PLAN.md) once agreed.

## Interaction and pacing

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
   - Proposal: keep 1–5 internally, but ask the user for a three-way verdict during calibration (*worth applying* / *borderline* / *not for me*). The agent maps it to 4–5 / 3 / 1–2 and asks one follow-up only where the agent's own rating crosses the 2/3 line.

5. **"I'll propose 20–40 employers" is too much at once.**
   - Cause: step 6 says "normally 20–40 employers overall".
   - Proposal: start with about 10–15 well-matched employers, reviewed in batches of five or so, and offer to add more later. The user's own named employers come first.

6. **Progress list in the app** ("Read setup rules…", "Employers, job alerts, Gmail and LinkedIn", "Find and rate a borderline (fit 3) posting").
   - Finding: this is the Claude app's own task list, written by the agent from its reading of the setup prompt. It is not generated from our orchestration: setup-state's `readiness.next` and `blockers` do not feed it, so step names and order can differ between runs and from the actual state.
   - Proposal: tell the agent to build its task list from the setup topics in [SETUP_WORKFLOW.md](../../app/SETUP_WORKFLOW.md) and to mark steps done from `setup-state.mjs inspect`, so the list reflects saved progress (and a resumed chat shows earlier steps as done).

## Starting the rehearsal

7. **The rehearsal pasted the whole setup prompt; START_HERE pastes a short starter.** A real user sends only the starter from START_HERE.html ("Read agent/SETUP_PROMPT.md in this folder and guide me through…").
   - Proposal: rehearse exactly as a user does. The runbook's chat 2 now uses the starter; chat 1 of later rehearsals should too. The rest of this rehearsal continues as is; the difference is noted in the evidence.

## Bug: installed prompt readback too strict

8. **Scheduled operation stays "unverified" because of whitespace.** *Fixed 2026-11-30 (HISTORY, setup-state.mjs and setup prompt step 10, model now listed in the installation details).* When creating the scheduled task, Claude's scheduler removed the blank line at the start and the line break at the end of the routine text. The readback no longer matched the filled file byte for byte, so the agent reported operation as unverified.
   - Cause: [setup-state.mjs](../../app/setup-state.mjs) compares the hash of the readback with the hash of the filled prompt (`Installed prompt differs`), and step 10 of the setup prompt asks to "compare exactly".
   - Proposal: compare after normalizing line endings and trimming leading and trailing blank lines on both sides; keep the exact Part B check against the pristine routine. Any change inside the text still fails.
   - Side effect worth keeping: the refusal stopped the task before it ran, and the user had not yet chosen a model, so it would have run on the default (Opus). The model must be an explicit item in the final installation details the user confirms, not something caught by accident.
