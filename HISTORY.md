# Application tracker — history

[PLAN.md](PLAN.md) lists remaining work. [HANDOFF_AGENT.md](HANDOFF_AGENT.md) and [HANDOFF_WRAPPER.md](HANDOFF_WRAPPER.md) record the latest verification details. Entries are newest first; add new ones directly below the separator line.

--------------------
## 2026-12-08 — Fewer, still useful inventory backups (Claude)[​](#hp4s)

- `commit()` in app/store.mjs: ordinary tracker saves (server PATCH /api/jobs, opt-in `backupInterval`) back up only when the newest automatic backup is at least 30 minutes old; imports, deletes, migrations and format conversions always back up, and a conversion made by an ordinary save or import gets a protected `before-inventory-upgrade-*` name. After a successful save that made a backup, automatic backups (`jobs-`, `jobs-import-`, `jobs-delete-` names) are pruned to the newest 20 plus the newest per UTC day within 30 days; the new backup is always kept, named backups (`before-*` etc.) and future-dated names and directories are never touched, ages come from file names, failed deletes are ignored. Documented in app/README.md (Backups) and INTERFACE_FOR_TRACKER.md.
- Verified: new app/test-backups.mjs (interval, always-backup writers, protected conversion backup surviving later pruning, directory names, future-dated names, pruning, kept new backup, failed save, failed delete) and full `npm test` pass. Not run: scripts/test-release.mjs. Effect on update: existing installations' old `jobs-*` backups are pruned on the first backed-up save after updating; the pre-upgrade `before-interview-rounds-*` backup stays. No format change, so older code still works with the data.

## 2026-12-04 — Release v0.1.1 (Claude)[​](#85j9)

- GitHub release [v0.1.1](https://github.com/b-mishas/ApplicationTracker/releases/tag/v0.1.1), published 2026-12-04 with user authorization: Windows x64, Mac Intel and Mac Apple silicon ZIPs with .sha256 files, built from b6e1429 (BUILD_INFO commit b6e1429, not uncommitted; tag v0.1.1 at the same commit). Contents since v0.1.0: interview rounds with schema-2 upgrade, fixed table header, statistics sorting, update-safe packages and PERSONAL_SETTINGS.md. Release notes include update steps (Stop, copy the ZIP's folder contents over the installation, Start) and the downgrade limit.
- Verified: all three audits, `node scripts/test-release.mjs` (all targets; Windows host extraction, start/stop and the personalized v0.1.0 upgrade with a real Start), uploaded Windows ZIP checksum. Mac packages untested on a real Mac; no external-user test yet.

## 2026-12-04 — Release ZIPs safe to extract over an installation (Claude)[​](#7csx)

- The build no longer ships `data/jobs.json`, `settings/tracker.json` or `profile/` files; the blank profile (candidate_profile.md, companies.xlsx, cv/README.txt) moves to `app/templates/profile`, and `initialize.mjs` (run by every Start) creates missing settings, inventory and profile files without overwriting. The release audit refuses any file under `data/`, `settings/` or `profile/`. SETUP_PROMPT step 1 runs initialize if the tracker was never started. This also fixes the audit, which still expected a schema-1 inventory after the schema-2 commit and failed every build.
- Personal Part A of the routine prompt moves to `agent/PERSONAL_SETTINGS.md` (never shipped); new `app/routine-prompt.mjs` builds `ROUTINE_PROMPT.filled.md` from it and the shipped Part B on every Start, setup step 9 and customization. v0.1.0 installs migrate byte-exactly from their filled prompt, so setup approvals stay valid; after Codex's review the personal file is authoritative, malformed Part A is refused without writes, and a hash record distinguishes a one-sided edit of the filled prompt (adopted with backup) from a conflict (refused until `--use-personal`); no timestamps are used. After Codex's re-review, Part A with unfilled `{{...}}` values is refused, and the previous filled prompt is backed up whenever Part A changes, so the last working settings stay recoverable. New test-routine-prompt.mjs; the release test also checks the rebuild after re-extraction.
- Verified: full `npm test`; test builds (all three targets, later Windows only, marked uncommitted) with audits passing; `test-release.mjs --target win-x64` checks a single build; `scripts/test-release.mjs` now writes a personalized v0.1.0-format installation (inventory fixture, settings, profile, extra workbook row, filled prompt with an older Part B), extracts the ZIP over it, confirms those bytes unchanged, runs the real Start and checks schema-2 conversion with exact backup and report, preserved records/settings/workbook, self-check, the rebuilt prompt and an unchanged personal-settings approval fingerprint. Plan for further update work: PLAN Later 14–16[​](#js69)[​](#8gtk)[​](#pmq5). v0.1.0 installations still contain the files it shipped, which the newer ZIP no longer touches. Mac clean extraction untested on a real Mac. Not committed; no published build.


## 2026-12-04 — Keep table header outside scrolling rows[​](#ryp6)

- Ported JobTracker 87eb767c48a2a07e90f4220a80b20b1e280156ce: one semantic table with a fixed header and body-only native scrolling, shared integer column tracks, guarded two-way horizontal synchronization and a header border spanning the scrollbar gutter. Expanded-editor sizing uses the body viewport. Retained destination rail/pinning, batched resize/no-op style writes and existing border tone. Added country wrapping to avoid the committed source's known overflow regression; source working-copy changes were not copied.
- Frontend only: saved data, schema and view-state format unchanged; no migration or prompt refresh. Added/adapted table-scroll and responsive checks; these plus column-layout, editor UI and view-model suites passed. Disposable Chrome (1440/1000/760 CSS px, emulated scale 1.25) checked vertical/header separation, alignment at the horizontal limit, both scroll directions, 80/90px multi-country containment, draft retention on resize/reorder, filter dismissal, empty-result gutter border, reload persistence and one accessible table. Job revision unchanged, no browser exceptions; screenshot inspected and fixtures/processes cleaned. Firefox, real Mac and physical-device acceptance untested. No ZIP rebuild or live installation change.

## 2026-12-04 — Numbered interview rounds and inventory schema 2 (Codex, review fixes by Claude)[​](#d29p)[​](#25by)[​](#wvz3)

- Ported JobTracker 0c08b4865c8121223e12fad731810a8e6f3ff335: up to eight interview rounds with date and private notes, → Interview N, last-round removal with Undo, staged full Edit. Saved inventory moves to schemaVersion 2 (`interviews` array replaces scalar `interviewDate`); settings and discovery batches stay version 1, so installed search prompts need no refresh. Exports exclude interview notes.
- Upgrade from v0.1.0: the server reserves its port, then converts version 1 before serving requests; every writer shares the same validation, preservation check, staged readback, exact backup and migration audit in `store.mjs`. Frozen `inventory-v1.schema.json` (reader accepts v0.1.0's actual 200-character group limit). Downgrade needs the backup plus matching code.
- Claude review fixes: self-check probes a current-version inventory, so it no longer leaves a migration report per run; startup conversion re-checks once if another writer changes the file between preview and apply. Codex verified both implementations and strengthened regressions for a concurrent user edit/backup, another writer completing the upgrade, retry exhaustion, unsupported replacement data and repeated self-check without migration audits. No additional runtime fix was needed. Restored the two original history IDs when combining their entries.
- Full `npm test` passed during Claude review (65/65 importer, upgrade, interview-round, schema-review, check and portable suites). Codex subsequently reran upgrade, schema-review and portable checks (17 integration groups); all passed. Earlier Chrome at 1440/1000/760 px checked by Codex. Real Mac, Firefox and physical devices untested; v0.1.0 data that breaks its schema in an unknown way would block startup until fixed. No package rebuild or live data migration.

## 2026-12-04 — Explicit rew review skill[​](#r7kw)

- Added project-local `.agents/skills/rew/SKILL.md` and `agents/openai.yaml`: explicit invocation only, one fresh read-only reviewer, no nested/duplicate reviews, and separate bugs versus worthwhile simplifications. Reviews cover correctness, compatibility, duplication and structural simplicity, including staged/unstaged/relevant untracked changes within the selected scope.
- Instructions and metadata inspected; bundled Python validator could not run because the local Python executable is unavailable. Follow-up: shortened repetitive instructions; user reports /rew missing after restart. Enabled metadata discovery as a workaround for possible explicit-only filtering; instructions still require explicit user invocation. Menu appearance remains unverified. Live invocation remains untested. This development-only skill changes no tracker persisted formats, installed search prompts, runtime requirements or installation behavior; upgrade suites are not applicable. No review launched, runtime changes, package rebuild or commit.

## 2026-12-04 — Compatibility rule for released installations[​](#7aev)

- AGENTS.md now requires compatibility triage for every change, focused upgrade evidence for affected contracts, preservation of existing user files and safe migration/recovery. CLAUDE.md links to the same rule. GitHub lists only v0.1.0, source edf7603648f21735e0d068ae0efccacb3d53b00e; package metadata agrees, correcting the requested baseline label 1.0.1.
- Rules/documentation reviewed and whitespace checked; no runtime change or new automated gate. Upgrade compatibility is a requirement for future work, not a claim that it has been tested here. Existing release-documentation edits preserved. User authorized an unprefixed rule commit; no build, live migration or publication.

## 2026-12-01 — Statistics respect the selected sort[​](#pe7f)

- Ported JobTracker 271ab9d87c6d277e342cc1f9edaf64b6f96c7121: All and the three historical Statistics presets no longer force Dismissed entries last. Working/custom views keep dismissal priority; Applied retains stage grouping. Default newest-first application dates, missing dates last and Fit tie-breaking remain. No schema, inventory or preference migration.
- View-model (including actual frontend wiring), column-layout, Interviews, urgency and wrapper/API checks passed. Disposable Chrome at 1440/1000 CSS px and emulated scale 1.25 checked four Statistics presets, date/company directions, reload persistence, Reset and Applied grouping; screenshot inspected, no browser exceptions. Temporary fixtures/processes cleaned. No live restart or ZIP rebuild; Firefox/physical-device acceptance untested.

## 2026-12-01 — First release, v0.1.0 (Claude)[​](#kns3)

- GitHub release [v0.1.0](https://github.com/b-mishas/ApplicationTracker/releases/tag/v0.1.0), published 2026-12-01 by the user: the Windows x64, Mac Intel and Mac Apple silicon ZIPs with .sha256 files, built from edf7603 (BUILD_INFO commit edf7603, not marked uncommitted). Release audits and test-release passed on Windows, including a clean extraction that starts and stops without global Node. Not yet tested by an external user or on a real Mac (PLAN 1[​](#7qwh), 2[​](#5dwj)).

## 2026-12-01 — Minimal setup diagnostics (Codex)[​](#434x)

Setup instructions now update the existing log at topic, blocker and user-wait boundaries and copy only the three readiness outcomes from inspect. Diagnostics export those timestamped snapshots, preserve older logs with unknown outcomes, report missing/unreadable inventory and setup logs, and work before jobs.json exists. Diagnostics fixtures (including an isolated early-install CLI export), template parity and all 19 setup-state scenarios passed. No live recipient rehearsal, package rebuild or commit.

## 2026-11-30 — Releases record their commit (Claude)[​](#w9k5)

- build-release.mjs records the commit in app/BUILD_INFO.json and refuses uncommitted shipped files (an explicit test-build override marks the build); test-release and diagnostics report it. README "Releasing" covers version raising and GitHub releases. Refusal, marked test build, release test and npm test verified.

## 2026-11-30 — Runs of unknown order: rerate instead of repair (Claude)[​](#mu9r)

- Review of 58fde51 (Codex). `--open` grouped run pairs by start time and minute instead of comparing every pair with fresh file reads (quadratic in the number of runs). A tie no longer appears as an `unreadable ledger` asking to restore startedAt, which a run could only invent: a find that two runs of unknown order decided differently is listed `unclear run order (rate again)` and becomes a `decide` retry item; a later run's decision settles it, and identical decisions need nothing. Routine and test updated; capture-check tests and npm test pass.

## 2026-11-30 — Read the setup prompt completely (Codex)[​](#c7vm)

START_HERE requests contiguous reads of at most 20,000 characters through END OF SETUP PROMPT, with smaller reads after truncation. Setup repeats that instruction and wraps long lines; pristine copy matches. Template checks verify the marker, line lengths and starter. Tests passed; live setup loading untested.


## 2026-11-30 — Preserve newer pending finds across same-minute runs (Codex)[​](#v8kx)

Capture-check orders timestamped ledgers by manifest startedAt rather than random run suffixes. Equal timestamps and missing timestamps in same-minute run folders produce an open repair item instead of certifying completion. Regression covers reversed suffixes, equal times and missing times. Capture-check and finish-run tests passed; no live records changed.


## 2026-11-30 — Routine read in parts up to an end line; two Codex review fixes (Claude)[​](#3mah)

- The scheduled task's pointer now reads agent/ROUTINE_PROMPT.filled.md in parts of at most 20,000 characters until its last line, END OF SEARCH PROMPT, since tools can cut a 67,000-character read without notice. The routine ends with that line, rereads only lost sections after compaction, and its 5 lines over 2,000 characters are wrapped. Readback rejects the earlier pointer; test-templates checks the end line.
- finish-run.mjs: recovery of unfinished runs uses the same outcome resolution as finishing, so conflicting undated evidence keeps a source owed (Codex P2, reproduced and covered by a regression). The routine's alert selection now names `reassess` finds explicitly (Codex P2). Full npm test exit 0; a scheduled run with the new pointer is still open (setup roadmap First-user checks).

## 2026-11-30 — Tidy package root; all three ZIPs built and tested (Claude)[​](#c8zu)

- The release keeps package.json, package-lock.json, THIRD_PARTY_NOTICES.md, BUILD_INFO.json, RUNTIME_CHECKSUMS.json and node_modules/ in app/; the root shows only START_HERE.html, the three starters and the folders. server.mjs and diagnostics.mjs read those files from app/ first, then one level up, so the source checkout keeps its layout. build-release.mjs writes the new layout; test-release.mjs asserts it.
- Built Windows x64, Mac Intel and Mac Apple Silicon; audits ok; test-release passed, including a clean Windows extraction that starts and stops without global Node, passes self-check and downloads Excel. Full npm test exit 0. Real Mac, downloaded-Windows and recipient acceptance remain open (PLAN 1[​](#5dwj)).

## 2026-11-30 — The scheduled task holds a one-line pointer (Claude)[​](#n2ue)[​](#88gn)

- In the scheduling rehearsal setup declined to create the task because it would have to retype the 67,000-character prompt. The task's prompt is now one line (`node app/setup-state.mjs task-prompt`) telling the run to read agent/ROUTINE_PROMPT.filled.md; readback accepts that line, or the whole prompt for earlier tasks. Setup prompt, CUSTOMIZE, Claude and Codex guides (and copies) and SETUP_WORKFLOW.md updated; tests cover the pointer, a reformatted pointer and a wrong one. After Codex review (spaces inside a line must count) the full-prompt comparison was dropped altogether: nothing has shipped, so no task holds the full prompt, and readback now accepts only the pointer. The scheduling rehearsal then had setup create the task with the pointer and verify the readback, and a run started from the Scheduled list read the routine file and passed the setup guard (stopped after its first progress message).

## 2026-11-30 — Final Claude rehearsal: setup and unattended run pass; task creation open (Claude)[​](#j7gn)[​](#4cjg)[​](#m9hy)[​](#p8za)

- Installation SetupRehearsal-Final from the release ZIP of f69893a, fictional Mara, Sonnet 5.5, minimal scope (one brief, 3 employers, Gmail only, 1-day look-back). Interview changes, settings table and accepted LinkedIn fallback passed; the scheduled run finished unattended (complete coverage, 1 import, ledger only through ledger.mjs, summary agrees with finish.json, storage probe ok); setup reported ready, verified and complete. Closes the setup roadmap's M3, its LinkedIn-fallback check and the Claude and Codex rehearsal check of M6, and the ledger check in ROADMAP step 5 and orchestration milestone 16.
- Readback now compares wording only (setup-state.mjs, tests, setup prompt, SETUP_WORKFLOW.md), after the scheduler reformatted the prompt.
- Setup asked the user to create the task and showed only Part A, not the whole prompt in a copy box; setup prompt clarified (scheduled-tasks tool, folder as the computer names it, whole prompt in a copy box). German cap not exercised. Details: agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md items 25–30.

## 2026-11-30 — Codex rehearsal concluded: setup works, unattended search does not (Claude)[​](#kg6g)

- Installation SetupRehearsal-Codex (c3eebbe, refreshed during the rehearsal), fictional candidate Mara, GPT-6.1 Terra. Setup completed after fixes found on the way (findings 17–21 in agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md; commits fad55ad, 2c633db, 2096416, a4b009c).
- Routine: a chat-steered run finished after two prompts to continue (16 imported, ledger only through ledger.mjs, summary agrees with finish.json) but ignored the German-level cap; four unattended runs, also at high effort, stopped early with no blocker. Routine rules added (9408239; guard-stop message uncommitted) did not change the stopping.
- Decision (user): rehearsal concluded; Codex stays supported, with the user telling a stopped run to continue; final rehearsal on Claude. Codex guide (and copy), PLAN step 1, ROADMAP step 11 and ROADMAP_SETUP M6 updated. START_HERE unchanged (needs approval).

## 2026-11-30 — Setup activation no longer waits for task verification (Claude)[​](#ae63)

- Codex rehearsal: an automation the agent could not inspect kept final approval stale, so the guard blocked every run, including the verifying one. setup-state.mjs drops the task from the final-approval fingerprint (old approvals still accepted); a task change now only makes scheduled operation unverified. Setup prompt step 10, SETUP_WORKFLOW.md and the Codex guide (and copies): user-confirmed task settings count as evidence, no invented settings, "Start each run in new chat" on. New test; full `npm test` exit 0.

## 2026-11-30 — Ledger sameAs chains re-pointed; plan reduced to a path to shipping (Claude)[​](#f94c)[​](#3ax5)[​](#pza5)[​](#da4n)

- app/ledger.mjs: when a line that others name in `sameAs` becomes a duplicate itself (A → B, then B → C), those lines are re-pointed to the new target, so no duplicate names another duplicate (Codex, reviewing the JobTracker port). Header documents exit codes 0/1/2; the routine and its pristine copy state them; SEARCH_WORKFLOW.md and INTERFACE_FOR_TRACKER.md updated. test-ledger.mjs: chain re-pointing, a refused add on a populated ledger, and command-line exit codes 0, 1 and 2. Full `npm test` exit 0.
- User: the rehearsal's cloud task is deleted, and the two earlier ledger fixes are ported to JobTracker (own session).
- PLAN.md rewritten: a "Path to shipping" (real JobTracker run, one final Claude and Codex rehearsal, packages, recipient trial; done items removed) and "Later, or only if needed" (batch C search fixes and the earlier planned improvements). The finished rehearsal to-do section and the completed M7 implementation plan were removed (git history keeps them). Roadmap links updated; a duplicated ROADMAP step 5 line removed.

## 2026-11-30 — Fit shown as four labels on the 1–5 scale (Claude)[​](#r2n2)

- User decision: keep the stored 1–5 scale and show labels: Great fit (5), Worth trying (4), Borderline (3), Probably not for me (1–2). Replaces the three-way verdict and its conversion (Codex review: a verdict could not choose between 4 and 5 or 1 and 2).
- Setup prompt step 4: the scale is shown once, each number with its label and meaning; the user rates by number or label, whichever is easier (clickable options where the app offers them, otherwise numbered examples answered like "1: 4"); a bare Probably not for me becomes 1 or 2 from the profile scale. "Probably not for me" positions stay in the tracker (user). Profile §8, routine (fit frame and summary Fit column, Part B), CUSTOMIZE.md and their pristine copies updated; templates match, full `npm test` exit 0. Filled routine prompts need refreshing for the new Part B. Tracker labels are PLAN Later 4[​](#yu3w).

## 2026-11-30 — Setup batch B from the rehearsal: interview pacing and structure (Claude)[​](#z5xt)

- Setup prompt (and pristine copy): on a fresh setup only, a welcome message before the checks listing seven steps (bold title, one explanation line each, wording from the user), that progress is saved, and a CV request only when no CV is saved; a resumed setup says where it stands instead. Topic transitions say what was saved and what comes next and why, then questions under topic headings (Codex: not every message); the agent's task list uses the setup topics and ticks only what inspect shows saved.
- Calibration asks the user for a three-way verdict; the agent turns it into the recorded number with the profile's fit scale (worth applying 5 if the scale's 5 fits, else 4; borderline 3; not for me 1 if the scale or a profile rule gives 1, else 2), shows it with a reason and keeps the user's correction. The 2/3 discussion rule stays. Employers start at about 10–15 in batches of about five, named employers first (CUSTOMIZE.md and copy too).
- ROADMAP_SETUP: these four M3 items implemented (instructions only, unrehearsed); fresh-chat resume after every save point deferred (user: users continue in the same chat); the fictional-interview and geography-change acceptance tasks closed with M7.4 evidence (non-independent calibration recorded honestly, the one 2/3 crossing resolved by a general German-C1 rule; Munich added without asking for the CV again); a new open task tries batch B in the next rehearsal. Templates match; full `npm test` exit 0.

## 2026-11-30 — Setup batch A from the rehearsal: settings table, task creation and check, no delete permission (Claude)[​](#5ckp)

- Setup prompt step 9 (and pristine copy): final approval shows the operational settings as one table (employers, alerts, portals, look-back, schedule, timezone, model, folder), each row checked against the saved answers; a mismatch is a question.
- Step 10 and guides/SETUP_CLAUDE.md (and copies): setup creates the task itself on a scheduler that runs on this computer, paused, with folder, model, schedule and prompt set, then lists it and compares it with the table; never a cloud routine; manual steps otherwise. setup-state.mjs accepts an optional task `model`, part of the approved configuration once recorded; tasks without it keep their fingerprints.
- app/self-check.mjs: the storage probe reuses data/reports/self-check and the cleanup check is gone; step 1's test batch goes there too and is kept, so setup needs no delete permission (user decision). SETUP_WORKFLOW.md updated.
- Codex review: commit() still deleted lock files, so the self-check now uses the store's `noDelete` lock path, which renames the lock and no longer purges earlier released locks (app/store.mjs; a `remove` seam lets tests observe deletions). guides/SETUP_CLAUDE.md (and copy) now say "the model from the approved settings table" instead of Sonnet. The only remaining deletion is a failed write's temporary file.
- Tests: test-store-lock (noDelete calls no delete, released locks kept), test-portable (repeated self-check passes, renames its lock, missing root not created), test-setup-state (recording a model invalidates operation evidence). Full `npm test` exit 0. Prompt and guide changes are unrehearsed.
- ROADMAP_SETUP: M7.5 and M7 closed; batch A recorded in M4, batch B added to M3 as open items. Findings: agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md.

## 2026-11-30 — M7.4 attended setup and recovery rehearsal passed (Claude)[​](#nv6z)[​](#w2pg)[​](#h4gc)[​](#u6x6)[​](#qaw6)[​](#rx26)

- Sonnet 5.5, fictional candidate, rehearsal installation `SetupRehearsal-M7`, about 38 usage points (upper bound). Four chats: interview interrupted at calibration; fresh-chat resume with the Munich change to a finished setup (phase active, personalization ready); a routine stopped after source selection; the next chat continued that run (run-202611300834-av3i) the same day, took over setup discovery run-202611300657-bh39, imported 5 and carried 20 undecided finds. Scheduled operation stays unverified: no scheduled run.
- Found and fixed: installed-prompt readback rejected scheduler whitespace (d7a1248). Open: the task's location and schedule, karriere.at missing as a portal, 3-day look-back, title-only imports with dead links, the LinkedIn fallback never exercised, and the interview feedback in agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md (PLAN 6–7[​](#pza5)[​](#qdx8)). Evidence: `SetupRehearsal-M7-materials/EVIDENCE.md`. ROADMAP_SETUP marks M7.4 and the M5 takeover check done.

## 2026-11-30 — Installed prompt readback tolerates scheduler whitespace (Claude)[​](#g5x7)

- Rehearsal finding: Claude's scheduler dropped the leading blank line and final line break of the routine, so setup-state.mjs reported scheduled operation unverified. The readback comparison now ignores line endings, leading blank lines and trailing whitespace; any other difference still fails. Exact Part B against the pristine routine is unchanged; configuration and operation fingerprints are unchanged, so existing approvals stay current.
- Setup prompt step 10 (and pristine copy) explains the tolerance and lists the task's model among the final installation details. SETUP_WORKFLOW.md updated. User feedback from the rehearsal so far: agent/orchestration/SETUP_REHEARSAL_FEEDBACK.md.
- test-setup-state.mjs: tolerated readback verifies, a changed word fails; it fails against the previous helper. Full `npm test` exit 0.

## 2026-11-29 — Hide Actions in Applied and Interviews defaults[​](#6wtd)

- Ported JobTracker 2fb9b404486a6ff036551eeb95f25449903fb734: Applied and Interviews omit Actions by default; Columns can enable it and Reset restores the preset default. Version 4 upgrades exact former default selections once, preserving custom selections, widths, order and sorting. No inventory/schema change or live migration.
- Column-layout, Interviews, urgency, view-model, responsive scheduler and wrapper/API checks passed. Disposable Chrome verified both presets, explicit Actions across reload, Reset, unchanged Shortlisted defaults and v3 reload preserving search/manual width at desktop and narrow viewports; screenshot inspected, no browser exceptions. Test processes/fixtures cleaned. Firefox/physical-device acceptance untested; no ZIP or live installation changed.

## 2026-11-29 — LinkedIn lessons from JobTracker: truncated alerts, looser duplicate hints, ledger states (Claude)[​](#373j)

- Source: FROM_JOBTRACKER_2026-11-29.md (JobTracker c3b7867, read only). app/capture-check.mjs: a jobs.json record's further `sources` links (LinkedIn, Indeed or marked `posting`) and looser names ("gGmbH", a closing country name, a bracketed acronym, a bracketed title ending) make a find `similar`, never `known`; such a link does not count as imported for `--open`. The new test in test-capture-check.mjs fails against the previous script.
- Routine and pristine copy: the announced count may come from the mail's own text; LinkedIn mails showing six of more are truncated, not re-read, and listed under `truncated` in source evidence and Coverage; such a mail is processed, never makes the alerts line partial, is never retried and does not hold the checkpoint back, and finish-run.mjs lists it under `truncatedMails` outside `retry` (test-finish-run.mjs). Unread finds stay pending with the cause; an exclusion names its mismatch and rests on the find's own title or posting text; `duplicate`/`sameAs` needs vacancy-specific evidence (same requisition or reference ID, or same posting details), not a similar title and city nor a shared client or recruiter contact alone; title-fit 3 or higher orders reading but is no cutoff (note §5, Switzerland and Germany pilots). guides/JOB_ALERTS_GMAIL.md (and copy): six-job limit, 20-alert cap, plain phrases instead of Boolean operators. INTERFACE_FOR_TRACKER.md describes the new `similar` cases.
- Codex review: truncation status and the client/contact wording tightened as above. Full `npm test` exit 0; templates match; git diff --check clean. No live run. Not ported: JobTracker's LinkedIn request queue and direct LinkedIn search.

## 2026-11-28 — Ledger refuses findings needing repair and sameAs cycles (Claude)[​](#sd96)

- Codex found two P1 defects in app/ledger.mjs. `add` skipped a find without a source but still listed its file in run-completion.json `inputs` and exited 0, so a resume could skip the vacancy. `set` refused only a line naming itself, so A sameAs B plus B sameAs A hid both vacancies from `--open`.
- `add` is now all or nothing: any find without company, title or source writes nothing, lists no file and exits 1. `set` refuses a sameAs whose target is, or becomes in the same call, a sameAs duplicate, so cycles are impossible within one call or across calls and a pending representative remains.
- Regressions in test-ledger.mjs fail without each fix. The routine and pristine copy, SEARCH_WORKFLOW and INTERFACE describe the behaviour. Full `npm test` exit 0.
- The rehearsal installation SetupRehearsal-M7 was refreshed with the changed app files and routine; its data and the PDF CV were kept. JobTracker, where ledger.mjs came from, probably has the same defects and is unchanged.

## 2026-11-28 — PLAN tidied; rehearsal to-do list (Claude)[​](#ut9q)

- Left PLAN: the M7 task "Choose on correctness, then burden" and checkpoints M7.1–M7.3, all passed. Their record is the entries "Recovery selection checks narrowed; M7.2/M7.3 closed" and "Setup recovery simplified (M7.1–M7.3)". The M7 status line now names the approved rehearsal (Sonnet 5.5, USD 5 cap).
- New PLAN section "Setup+routine rehearsal to-do's": the user's steps for M7.4 with the M2–M5 checks, the milestone 16 real run, the Codex repeat and the recipient trial. Job alerts and the `jt-rehearsal` Gmail label are set up (user, 2026-11-28).

## 2026-11-28 — Shortlisted urgency rules and preset hints[​](#9un5)

- Ported JobTracker 0e003d740dcbac466f769453670f642ffccd3840: Urgent counts/filters only flagged Shortlisted positions and hides at zero. Sidebar intrinsic-width caching includes its visibility. Former named Urgent views (New + Shortlisted with the Urgent action filter) upgrade without changing custom combinations, search or saved layouts.
- Entering Applied clears urgency centrally and in full Edit even with a simultaneous Urgent checkbox. Same-stage edits keep manual urgency; Undo restores the earlier entry. No bulk reset, new field, import change or data migration. Updated all nine full-button preset hints and matched the collapsed rail hints.
- Focused urgency, scheduler/cache, columns, Interviews, editor UI/full editor, model and wrapper/API suites passed. Disposable Chrome verified counts/filtering, saved-view reload with search and manual width, zero-count hiding, apply/Undo, the conflicting full-Edit checkbox and all hints. Screenshots inspected; no browser exceptions. Previous responsive viewport checks cover 580–1800 px at emulated scale 1.25. Firefox/touch/physical scaling and recipient acceptance remain unverified.
- Kept ApplicationTracker's rail/pinning/manual density, portable settings/paths/exports and local dates. Source and live inventory/settings unchanged; fixture/browser/server removed. Two scoped commits authorized; no push, live restart or ZIP rebuild. Existing HANDOFF_AGENT.md edit and design/ remain separate.


## 2026-11-28 — Complete responsive resize batching[​](#5vqb)

- Reviewed JobTracker 6baec4d16f086db42da0515f4da44f314de5591c, itself adapted from this wrapper's c00e12d. Column shrinking/minimums, whole-pixel allocation, compact labels, scrollbar gutter, sidebar caching and tighter spacing were already present; retained our rail, pinning, manual density and portable exports/settings. Did not copy JobTracker metadata or its simpler navigation.
- Ported the missing table-resize scheduler and unchanged-width write avoidance; requests coalesce once per animation frame and read the current columns. Existing drafts/focus and saved widths remain intact. No schema, data or preference migration.
- Focused responsive/column/editor-UI and wrapper/API checks passed. Disposable Chrome at 580–1800 px, emulated device scale 1.25, verified label switching, pinned/full navigation, keyboard width changes/persistence and retained drafts; no browser exceptions. Scrolling begins at the existing column minimums. Screenshot inspected; physical display scaling, Firefox and touch remain unverified. Temporary fixture/browser/server removed. No live restart, source edits, push or ZIP build.


## 2026-11-28 — Recovery selection checks narrowed; M7.2/M7.3 closed (Claude)[​](#5dpw)

- Reviewed Codex's second-round fixes (f072e01). Two are kept unchanged: reviewed files no longer waive capture of recognizable finds, and `setup-reset --active-portals` reconciles portal membership through a journalled full replay.
- The fail-closed selection check also validated folders that a later finish had already reconciled. One damaged old due.json made `--retry-for` exit 2 and finish-run refuse every later run. Validation now covers only the folders the retry carry still reads, plus the run being finished.
- A due.json missing an employer or portal key now means none of that kind is due, as finish-run always read it, instead of being treated as damage.
- 30/30 recovery scenarios and full `npm test` pass; the reference comparison is unchanged (3 MUST, 5 SHOULD failures). M7.4 rehearsal not run.

## 2026-11-28 — Hidden item IDs, plan review and shorter orchestration roadmap (Claude)[​](#ma9c)

- Item IDs (JobTracker's item-ids skill, copied to `.claude/skills/item-ids` and `.agents/skills/item-ids`): every PLAN item and task, ROADMAP step and checklist item, orchestration milestone and HISTORY entry ends with a hidden link whose text is a zero-width space; number references in PLAN, ROADMAP, the orchestration roadmap, HANDOFF_AGENT and INTERFACE carry the target's ID. Rule in CLAUDE.md and AGENTS.md. Checked by script: visible text unchanged, 212 IDs each defined once, 39 references all defined, heading links resolve. Not yet looked at in the desktop Markdown viewer.
- PLAN review: the finish half of item 2 is done, since finish-run's retry list includes every find `--open` lists and Not done agreed with it in JobTracker's 23 and 27 Nov scheduled runs; item 2 now covers only the re-rating rule. The three finished M7 tasks (baseline, shared scenarios, prototype) left PLAN; their record is the "Setup recovery simplified (M7.1–M7.3)" entry below.
- Orchestration roadmap: contents with every milestone and checklist item in ✅/⬜, milestones as headings with a bold result and key details, milestones 14–16 added; removed guidance moved to ORCHESTRATION_HISTORY.md. ROADMAP.md checklists use ✅/⬜ too.

## 2026-11-28 — Run ledger written by a tested script (Claude)[​](#9zg6)

- Ported from JobTracker (cbae28a, 73497ef, f3478d2, c2d6068). `app/ledger.mjs <run-id> add <files>` runs the capture check and records every find at once (known as duplicate, repeats and link-less namesakes onto the existing line, the rest pending, file listed in run-completion.json `inputs`); `set <decisions>` applies decisions by the printed find, with `sameAs` for duplicates of another line, and writes nothing if any line is refused. Test `app/test-ledger.mjs`; in `npm test` and the release file list.
- capture-check: `classify` returns structured results (printed output unchanged); a job ID matches only within one Workday tenant, LinkedIn and Indeed IDs count like URLs, and `--open` keeps each identifier with its company and tenant. JobTracker's regressions added.
- finish-run: `linkFinder.matched` (a found page that was then read), `reads.titleOnly` and `due` counts; the summary copies them instead of counting.
- Routine (both copies): ledger only through ledger.mjs, every find with a `source`; never print the prompt, SEARCH_WORKFLOW.md or script source.
- Why: JobTracker's 27 Nov run kept its ledger with eight one-off Python scripts editing lines by number, and its summary and finish.json disagreed on the link finder. Not ported: board-script access and the run-log counts block (no board script or run-log counts here), cost diagnostics (no cost table here). No agent run with these rules yet.

## 2026-11-28 — Plain-language START_HERE, renamed starter files (Claude)[​](#wc38)

- Starters renamed in every package: `Application Tracker.cmd/.command`, `Restart tracker.cmd/.command`, `Stop tracker.cmd/.command` (each ZIP holds one system's files, so the "(Windows)/(Mac)" suffix went). scripts/build-release.mjs, scripts/test-release.mjs, app/test-startup.mjs and app/README.md follow.
- START_HERE.html cut to what a non-technical user needs: no local address, port, server or start-at-login text, no Settings list, no Coverage check; "Open the Claude or ChatGPT desktop app"; Restart/Stop moved to "If something goes wrong"; bookmark sentence kept with a fallback to the file. The Mac Open Anyway steps use the new name.
- npm test passed. The Windows/Mac views were checked in the built-in browser. scripts/test-release.mjs and a build were not run; the Windows "allow it" wording is untested against a real download.

## 2026-11-28 — Restore Shortlisted when clearing an application date[​](#5he2)

- Ported JobTracker c9e75e0f4981d35b26df9440d1e3f217f05c60e0: clearing a recorded application date returns only a currently Applied entry to Shortlisted. Normal expanded view autosaves the correction; full Edit stages until Save. Clear/reapply, failure restoration, Cancel, notes, explicit blanks and Undo are preserved; undated legacy Applied entries and later stages remain unchanged.
- Adapted editor/model/integration regressions and documented the status contract. Full npm test passed before splitting; isolated Chrome verified normal clear/autosave/reapply, retained unsaved notes, staged Edit/Cancel and desktop/narrow layout. First commit's exact index snapshot separately passed UI-helper, Interviews and view-model checks. Firefox, touch and physical-device acceptance remain open.
- User requested three scoped wrapper commits; source types/Interviews and compact controls are separate preceding commits. No source checkout, live data/settings, push, live restart or ZIP changes. Untracked design/ remains separate; unrelated recovery work was committed independently in b856b44.


## 2026-11-28 — Compact responsive application controls[​](#9gs2)

- Ported JobTracker c802981687b8ef9e7f9836d10b330e4cfcdb2cb5: matching 145 px Status/date controls, 12 px adjacent-control gaps, outcome buttons beside interview date, consistent labels and extra Cancel separation without changing button sizes.
- Adapted to ApplicationTracker's responsive detail panels: application controls stack when their column cannot fit them. Chrome screenshots inspected at 1440×1000 and 900×900; Status/date widths measured 145 px with a 12 px gap, and narrow-panel overflow was eliminated. Full npm test passed before commit splitting; no runtime/data migration or distribution build.


## 2026-11-28 — Source link types and current Offers in Interviews[​](#qs6q)

- Ported JobTracker 85fd9667b25620cd23ac6644371829b91e137062: optional per-source posting/search types, primary synchronization, neutral unknown-source labels, validated import/enrichment and preservation through untyped refreshes. Interviews includes current Interview and Offer. Source actions wrap in narrow detail panels.
- Batch/inventory schemas, interface/workflow and routine/pristine template document the optional field. Existing untyped records remain valid; no migration. Installed prompts need separate regeneration. Portable paths, country/group rules, local dates and exports retained.
- JobTracker e15d33ce646edda43ffc6b970131bfad02269a85 was already present: internal fields protected/hidden, Sources spacing and Applied font weight correct. No duplicate legacy fields copied.
- Verification before splitting: full npm test and isolated headless Chrome at 1440×1000/900×900 passed, including source labels, switching/save and Offer-only Interviews. Firefox/touch/physical-device acceptance remains open. No live data/settings, source checkout, push or ZIP change.


## 2026-11-28 — Recovery review fixes; M7.2/M7.3 reopened (Claude)[​](#xgu2)

- Codex's review reproduced five defect classes in the simplified design:
  - a finished run could erase carried work;
  - an older success could satisfy a newer unattempted selection;
  - random run-ID suffixes decided run order;
  - takeover could hide non-JSON-lines or unknown content, and a stale empty receipt was trusted;
  - an empty finish.json passed.
- Fixes:
  - finish-run keeps inherited employer/portal items until they are checked. A source counts only when checked in the latest run that selected it or later.
  - Runs are ordered by manifest startedAt. Only a completed setup reset drops the carried sources it replays.
  - Finish records are validated.
  - Takeover checks finds in JSON and JSON-lines results; other non-empty files need the taker's `reviewed` list, and legacy empty receipts must still be empty.
  - Progress also reports ambiguous or invalid start times.
- 9 regression scenarios added (24 total), each failing on the pre-fix version. scripts/compare-recovery-baseline.mjs now reproduces the reference comparison from Git. The reference fails 3 MUST and 5 SHOULD checks across the 21 shared scenarios; the current design fails none.
- Documented limits that remain: portals absent from coverage.json are not detected, and a check within a run is assumed to satisfy that run's own selections.
- Full `npm test` exit 0. M7.2/M7.3 stay open until Codex re-reviews. Fixture-only; not committed.


## 2026-11-28 — Setup recovery simplified (M7.1–M7.3, Claude)[​](#rhh7)

- Baseline: app/test-recovery-outcomes.mjs runs 14 outcome scenarios (interruptions, forced retries, same-run ordering, selective and full resets, orphans, removed sources, checkpoint disagreement). Its assertions do not depend on any recovery file format. Run against pinned reference 4931d22, it found 2 MUST failures: "complete" with a missing Gmail checkpoint, and with never-selected sources. It also found 3 SHOULD failures: a redundant re-check, and 3 attended orphan steps including an empty folder.
- Replacement: setup-progress.mjs reads checkpoints, coverage `unfinished`, open finds, run identity and `finish-run.mjs --retry-for`. That list now also carries due sources that later unfinished runs left unchecked. The routine marks the runs it takes over with `takenOverBy`, and their saved finds must reach a run ledger. The scenarios pass 14/14 plus a legacy-file scenario, and mutation checks confirm they catch removed protections.
- Retired: the source-work, select-sources and classify-orphan commands, the selection journal, scope-transition reconstruction, the millisecond selection rule and test-setup-progress.mjs. Earlier due-selection.json and setup-recovery.json files are still read.
- Burden: setup-progress.mjs went from 224 to 92 lines, plus 17 lines in finish-run. The routine prompt went from 9,702 to 9,546 words and SETUP_WORKFLOW from 3,444 to 2,990. A guarded run makes one helper call (`--retry-for`) instead of three or more.
- Verification: full `npm test` exit 0, including setup-state 19/19 with progress fixtures made routine-consistent. Fixture-only: no attended rehearsal (M7.4), live platform or recipient run. Not committed.

## 2026-11-28 — Plan setup recovery simplification comparison[​](#hs68)

- Assessed Claude/Codex proposals against current reset, scheduling and finish/retry behaviour. Added ROADMAP_SETUP.md M7 and a [PLAN.md](PLAN.md) priority: freeze recovery expansion, baseline common outcome tests, evaluate reuse of current checkpoints and simpler attended orphan recovery, choose on correctness/burden, then run one capped attended rehearsal before broader acceptance.
- Renamed the evaluation milestone M7 and added five evidence gates. Kept the roadmap high-level; moved implementation choices, scenario details and checkpoint evidence requirements into [PLAN.md](PLAN.md). Results will be recorded in history as work completes.
- Retained core safeguards in the plan. Explicitly covered forced retries despite recent dates, same-day ordering, interrupted runs without finish/retry files, selective-reset scope and uncaptured orphan payloads. No replacement implementation or acceptance result is claimed; runtime contracts remain unchanged. Linked the orchestration roadmap to the new evaluation sequence.
- Documentation-only change; no paid/live rehearsal, branch switch, personal-data change, commit, push or distribution rebuild.

## 2026-11-27 — Millisecond source evidence and recovery implementation commit[​](#d726)

- Addressed Astra's final precision finding: the routine now obtains system-clock UTC timestamps with node -p "new Date().toISOString()", preserving all three millisecond digits in new source-evidence at values and passing the same command/requirement to delegated employer, portal and refresh readers. Updated the pristine routine, workflow/interface and roadmap progress. Freshness comparisons and selection times are unchanged; ambiguous legacy ordering requires an actual recheck, never invented fractions or rounding.
- Added a same-second regression: selection .640 rejects outcomes .000/.100/.639 and accepts .900, retains the exact persisted selection time, and preserves readable whole-second legacy evidence when it is demonstrably later. Also verifies the documented clock command emits millisecond ISO UTC.
- Focused checks passed: source obligations/recovery 7/7, setup-state 18/18, template parity, finish-run, diagnostics, syntax/local links/whitespace. The broader implementation's full npm test passed in the prior milestone; it was not rerun after this instruction/regression correction. User authorized a scoped [Agent] implementation commit including the prior uncommitted Astra refinements. Unrelated design/ is excluded; no push, ZIP build, personal data or live schedule change.
- Live setup, scheduled-platform and unaided recipient acceptance remain explicitly unfinished.


## 2026-11-27 — Astra source-obligation and orphan-recovery refinements[​](#e27g)

- Accepted Astra's five findings, treating selection freshness and selective-reset carry-over as one source-obligation model. Added app/setup-progress.mjs: stable source selection IDs/times in a per-run due-selection journal, compatible due.json, structured source-work output, and transition-aware progress. Repeated selection/resume preserves generations; an older successful check cannot satisfy newer due work. The routine carries unresolved selections into its existing due/retry flow within existing limits.
- Reset receipts record installation/from/to scopes and affected employers; retained completed receipts carry unchanged-source work through multiple selective resets. A full reset starts a new era. Missing selective history stays unresolved, with an explicit stopped --all-sources fallback. Revert recovery uses full replay, avoiding unsafe narrowing after a partial reset.
- Profile §7/§9 listing filters now invalidate replay/suitability; strengths/gaps alone remain assessment-only. Placeholder detection exempts exact shipped guidance rather than arbitrary blockquotes. Added attended orphan classification: full nested-file fingerprints, proven-empty initialization or verified retained handover, captured-find/source-outcome checks, consumed references and archived previous classifications. No deletion or inferred historical scope.
- Updated roadmaps with checked implementation items and explicit design refinements; live acceptance tasks remain unchecked. Updated prompts/pristine copies, customization/workflow/interface, orchestration roadmap, test registration and future release inclusion. No runtime personal state, real inventory/profile/workbook, installed prompt or schedule changed; no commit, push or ZIP build.
- Verification: full npm test exit 0; final refinements rechecked with source-obligation/recovery 6/6, setup-state 18/18, template parity, finish-run and diagnostics. New fixtures cover stale source success, resume/journal recovery, two selective transitions, CLI-to-finish retry integration, quoted content, nested orphan payloads, missing find/consumed references/source checks, proof drift and classification archives. Syntax, local links and whitespace checked. Live assistant behavior, platform execution and unaided recipient acceptance remain open; classification/extraction truth still needs attended evidence review.


## 2026-11-27 — Claude setup fixes prepared for scoped commit[​](#kv8c)

- User requested one [Agent] commit containing Claude's second-review setup fixes and all pending documentation/rule edits, with Claude first and Codex second in co-author trailers. Includes roadmap milestone ordering/checkbox clarification, matching AGENTS/CLAUDE planning rules and existing PLAN corrections. Unrelated design/ is excluded; deadline/Interviews implementation is already committed separately in 5985c55.
- Reverified setup recovery 18/18 and pristine-template parity; whitespace/local-document links checked. Claude's previously reported full-suite pass is retained in its implementation entry, not repeated here. No live setup, schedule or recipient trial, personal data edit, push or packaging.
- Codex's follow-up suggestions remain for a separate Astra review: due-source outcome freshness, search-affecting exclusion scope, quoted-content placeholder detection and orphan classification/handover. This checkpoint does not implement or claim acceptance of those suggestions.


## 2026-11-27 — Setup milestones first and shorter planning rule[​](#588t)

- Moved implementation milestones to section 1 of ROADMAP_SETUP.md; renumbered the supporting sections and updated contents links/status reference. Section bodies and completion states are unchanged.
- Replaced the detailed progress rule in AGENTS.md and CLAUDE.md with the same concise, general planning principle: current status, visible remaining work, supporting evidence and completion against all requirements.
- Documentation-only verification: section-body preservation, contents anchors, matching rules and whitespace. No runtime changes or tests, staging, commit or packaging.


## 2026-11-27 — Explicit setup acceptance tasks and progress rules[​](#n8nr)

- Converted M2–M4 acceptance paragraphs in ROADMAP_SETUP.md into explicit unchecked tasks, cross-referenced to M6 rehearsals. Retained checked implementation items and withheld overall completion markers; clarified the evidence types in the progress key.
- Added matching AGENTS.md/CLAUDE.md rules: update roadmap progress, distinguish implementation from acceptance evidence, and show every incomplete milestone's remaining work as unchecked tasks rather than prose alone.
- Documentation-only change. Verified checkbox structure, matching rules and whitespace; no runtime tests, implementation edits, live trials, Git staging/commits or packaging.


## 2026-11-27 — Deadline/Interviews port verified for commit[​](#4vba)

- Reviewed the pending port against editor cleanup 4bfdf67 and setup baseline 6fd8573. Removed a duplicate Interviews button after the closing HTML tag and a repeated trailing count block from the earlier port; added unique-ID/navigation-placement assertions. No unmerged entries or conflict markers found.
- Full working-tree and exact staged-snapshot npm test passed (exit 0). The first snapshot exceeded Windows startup-command path limits; a shorter temporary path passed unchanged code. In-app Chromium at 1280×720 verified current-interview filtering versus historical totals, independent columns/layout after reload, deadline formatting, calendar Save/reload and zero-count hiding. No live records/settings, installed prompts or ZIPs changed. Source commits: c381bde2f7cd479e7ac6b72e464e5299da324f95 and b59ce2bb58ec0322b92c35b76594d1c69394f115. Separate setup review fixes remain unstaged.

## 2026-11-27 — Second setup review fixes (Claude)[​](#2mhh)

- Committed Codex's setup implementation separately (6fd8573, Codex first co-author), leaving the Deadline/Interviews port uncommitted. Then fixed the review findings in setup-state.mjs, setup-reset.mjs, the routine/setup prompts and pristine copies, and SETUP_WORKFLOW/INTERFACE.
- Search progress requires finish/due/source evidence only from the latest run; older interrupted or taken-over runs count through dated outcomes, due lists, coverage `unfinished` and open finds. Setup discovery runs carry `setupDiscovery: true`, are listed in `discoveryRuns` and are taken over, never continued, by the routine.
- A stopped-search confirmation must be newer than the last saved state and is cleared on activation. Suitability uses background inputs, roles, seniority, geography and §9; strengths/gaps/mismatch signals affect calibration only and, with timezone and language, no longer change search scope. An employer-only change resets only the added or edited employers.
- Operational verification uses `operation` (installed prompt, installation, task), so profile wording edits keep it. Blockers are ordered by prerequisite; verified Gmail capability gates activation; §10 limitations need recorded consent; profile blockers name line numbers and ignore quoted template guidance. Guard skips the progress scan; locale-independent employer sort; optional state shapes validated; previous-state backups capped at 50.
- Verification: test-setup-state 18/18 (7 new regression scenarios) and full `npm test` passed. Fixture-only: no live setup, scheduled-platform or recipient rehearsal; existing saved scope hashes change and need conservative review.


## 2026-11-27 — Setup readiness review fixes[​](#z6h4)

- Addressed Astra's four findings: explicit employer/source approval bases and actionable topic blockers; unfinished/malformed reset gating independent of scope equality (including legacy guard); descriptive Name excluded from scope/assessment dependencies while whole-topic approval remains; evolving current-scope search progress separated from historical operational verification.
- Added explicit stopped-search recovery after a deliberate scope revert: archive the started receipt and replay both stores against the restored scope using saved pre-reset coverage. It does not discard the journal or bypass malformed/unsupported receipt diagnosis.
- New guarded run manifests retain setupId/setupScope. Search progress reconciles matching runs since reset, dated source outcomes across runs, latest finish/retry, due evidence, coverage unfinished work and open vacancies. Later complete labels alone cannot erase unresolved earlier sources; unclassified evidence stays uncertain. Updated prompts/pristine copies, helper/interface/workflow docs and both roadmaps; preserved prior roadmap navigation/completion markers.
- Verification: 11 behavioral recovery groups passed, including omitted approval bases, name versus authorization edits, interrupted reset + revert + activation/guard, malformed/no-state reset paths, explicit recovery, partial-to-complete later source resolution, later unfinished work, foreign/unknown scope and persistent coverage backlog. Template parity, diagnostics, capture-check, finish-run, syntax, local-link and whitespace checks passed. No full-suite rerun, live setup/scheduled/recipient acceptance, personal data edit, schedule change, commit, push or packaging.


## 2026-11-27 — Setup roadmap navigation and completion markers[​](#gz63)

- Added linked contents and a ✅ marker to the completed M1 milestone in ROADMAP_SETUP.md. Clarified that implementation spans M2–M6 while their acceptance remains open; no additional milestone marked complete. Contents anchors checked; documentation only.


## 2026-11-27 — Resumable setup implementation and recovery checks[​](#5s2y)

- Amended both setup roadmaps for the combined seven concerns; retained Astra's later consistency corrections and acceptance scenarios. M1 has a step/dependency map and concrete version-1 contract; live acceptance remains open.
- Added setup-state.mjs for revision-checked atomic private state, semantic topic approvals, dependent calibration/employer/source review, editing guard, exact prompt checks and separate readiness outcomes. Added setup-reset.mjs with a write-ahead receipt for conservative scope/window replay across workbook/coverage. A scope reset preserves inventory, dropped/refresh evidence and run folders; the routine must not reuse pre-reset source/mail completion markers to skip replay.
- Added revision-checked employer upsert preserving omitted fields/other rows, and machine-readable self-check output. Updated setup/customization/routine/guides and pristine counterparts, helper/interface/workflow documentation, test registration and future release inclusion. No installed task, real profile/workbook/inventory, schedule or ZIP changed.
- Verification: seven behavioral recovery groups (including concurrent stale saves, fresh-process inspection, partial reset replay, dependent invalidation, mounted-path identity, malformed/version rejection, evidence scope, diagnostics privacy and an actual isolated JSON storage probe); template and diagnostics tests; capture-check and finish-run tests; importer 62/62; portability 15/15; syntax/whitespace checks. Initial sandbox importer server test failed fetch; it passed with localhost access. No full-suite rerun, live agent interview, scheduled-platform execution, browser positive-row acceptance or unaided recipient trial in this work. Positive insertion/backup uses isolated portability fixtures; it is not evidence of positive live import.


## 2026-11-27 — Setup roadmap review reconciliation[​](#bt32)

- Reconciled obsolete baseline/contract wording with the other session’s review decisions: semantic approval dependencies and bounded empty-import claims. Added explicit acceptance scenarios for the seven concerns; main ROADMAP.md retained unchanged. Documentation only; no implementation or platform verification claimed.


## 2026-11-27 — Protect and hide internal editor fields[​](#r2g5)

- Ported JobTracker e15d33ce646edda43ffc6b970131bfad02269a85: importer aliases otherIds/postingUrls are protected and hidden; redundant country metadata is hidden while countries stays editable. Work mode basis is read-only metadata. Unknown custom fields remain editable.
- Added Sources heading spacing and reduced Applied-row font weight to 600. Field-policy regression, existing editor helper/integration suites, syntax and whitespace checks passed. Isolated in-app Chromium verified Additional fields, metadata visibility, screenshot layout and saving notes. No live inventory or distribution changes; other browsers/devices untested.

## 2026-11-27 — Setup implementation roadmap[​](#k8bh)

- Added ROADMAP_SETUP.md: proposed lightweight setup state, authoritative artifact boundaries, approval/recovery dependencies, six implementation milestones and acceptance scenarios. Added a high-level section before search-quality measurement in ROADMAP.md.
- Planning documentation only; setup/runtime behavior remains unchanged. No live setup rehearsal, schedule change or package rebuild. Existing unrelated edits preserved.


## 2026-11-27 — Porting guide refined after first reverse port[​](#mxw9)

- Added compare-before-patching guidance, recovery from partially applied patches, a field-contract checklist and early browser-tooling verification to WRAPPER_PORTING.md. Project rules reference the guide.
- Documentation links and whitespace checked; no runtime checks needed for this amendment. Feature-port implementation remains separate and uncommitted.

## 2026-11-26 — Verified deadlines and current Interviews preset[​](#v5fs)

- Ported JobTracker c381bde2f7cd479e7ac6b72e464e5299da324f95 and b59ce2bb58ec0322b92c35b76594d1c69394f115 onto main. Optional verified applicationDeadline imports from newer nonblank observations, displays in bold dark red and is editable as a calendar date. Availability stays stored/imported but is hidden in the wrapper. No migration needed.
- Conditional Interviews beneath Applied counts/filters current Interview records, clears Urgent filtering and retains its own date-sorted layout with Applied on and Last interview. Responsive sidebar visibility caching includes the new preset.
- Routine/pristine template and shared interface/workflow document the optional date; local-time behavior, manual urgency and portable defaults remain. Installed prompts and dist were not updated.
- Focused importer (62/62), editor integration/UI helpers, preset/layout, view-model, API and template checks passed; localhost tests required escalation after sandbox EACCES. Syntax/whitespace checked. Playwright module loading failed; browser visual acceptance pending. No real data, commit, push or release build.

## 2026-11-26 — Responsive table and collapsible navigation[​](#evk2)

- Automatic columns shrink to readable minimums before scrolling, with exact whole-pixel allocation, conservative fractional-width measurement and a stable scrollbar gutter. Saved widths remain intact; manual resizing and persisted validation share the compressed minimums.
- Labels shorten at <=1600 px; navigation collapses at <=1150 px into a 44 px New/List/Applied count rail plus a 10 px spacer. Only the outlined rail opens on hover. Pinning reserves space; full labels wrap rather than cover entries. The centered 10 × 55 px edge control supports drag, double-click and keyboard sizing; it is hidden/disabled while collapsed. No gap remains before results.
- Rail counts refresh after edits; Applied includes Applied/Interview/Offer. Only the selected rail summary is bold, without a background/edge highlight. New is not independently bold. Whole-preset hover hints retain full titles; menu-to-New spacing is 24 px. Sidebar width updates batch per frame, cache intrinsic measurements, invalidate for counts/fonts/breakpoints and avoid redundant writes. No additional view heading or phone layout was added.
- Column, sidebar/editor-helper, view-model, syntax and isolated API checks passed, including lower saved-width boundaries. Chromium verified sizing, drag/double-click, pinning, rail counts/selection, live status updates and visibility/spacing. Firefox fractional-width tests passed at 100%/125% scale; physical laptop jitter, touch devices and recipient acceptance remain pending. No real data/settings or release archives changed.

## 2026-11-26 — Reciprocal wrapper porting guide[​](#pr59)

- Added WRAPPER_PORTING.md for selected JobTracker-to-ApplicationTracker ports: pinned source revisions, reverse file mapping, portable defaults, export/date differences, fixture isolation, migration safeguards and verification/completion evidence.
- Linked the procedure from AGENTS.md and CLAUDE.md. Checked destination paths/contracts against source code and reviewed documentation links/whitespace; no runtime changes, tests, live migration or release build required. Existing responsive-layout work preserved.

## 2026-11-26 — Full entry correction editor[​](#g5cq)

- Adapted JobTracker 0206b78/6efdc18: Edit keeps the three detail columns and makes row/detail fields one synchronized draft. Save/Cancel, source URL/Primary controls, assessment resizing, compact additional fields, keyboard actions and full-entry Undo use existing revision/backup storage. Normal Status autosave remains; full-edit status changes are staged.
- Kept free-text groups, catalogue country validation, local dates, shared export/status logic and the flat app/ layout. Form rendering and shared validation are separate modules; IDs, import bookkeeping, status history and original source provenance are preserved. Batch/inventory contracts and import precedence stay unchanged.
- Full npm test and isolated Chromium passed: custom groups/countries, staged dates/status, Cancel, primary URL, atomic save, Undo, stale-draft retention, stable row height, desktop three-column and narrow stacked layout. Desktop screenshot reviewed; other browsers/actual devices untested. No live records or dist changes.

## 2026-11-25 — Unified floating page notifications[​](#cja9)

- Adapted JobTracker bd821de: one fixed notice for page-level confirmations, warnings and errors, with click dismissal and no layout shift. Success expires after two seconds; warnings/errors persist, including the pending Restart reminder. Stale timers cannot hide newer notices; field-specific and Undo feedback stay local.
- Focused notification regression tests and isolated Chromium flows passed (Settings success, unsaved-export warning, simulated export failure, pending-port reminder, dismissal/expiry and stable table position). No real records changed; other browsers untested.

## 2026-11-25 — Posting dates and settings notice port[​](#bjq4)

- Ported JobTracker `1078034` and `3e38f5a`: the routine/template require calendar posting dates or empty; importer rejects invalid dates per record; Posted shows Unknown for legacy wording. Relative dates use Part A's timezone rather than fixed Berlin.
- Added optional preview-first `app/migrate-posted-dates.mjs`: original observation evidence, explicit revision-checked apply, report and backup; no real inventory migration performed. Included in the future release file list, without rebuilding dist.
- Settings save confirmation overlays the header, dismisses on click or after two seconds and causes no layout shift; Save precedes Cancel. Verification details are in the handoffs.


## 2026-11-24 — Codex review fixes and routine gaps against JobTracker[​](#d47r)

- Codex P2: diagnostics masks whole file paths, including spaces, quotes, UNC and temp folders; START_HERE's problem-report line trimmed to one sentence (user). Codex P2: finish-run's `retry` includes every find `--open` lists, so an assessed but unimported vacancy keeps `searchCoverage` partial (regression added; it fails on 2bb2f48). Codex cost finding: a subagent is never started without a model setting; the lead does the work instead.
- Routine: first-search look-back in Part A (setup asks; 30 days default and fallback), run-log.json written at start, per-mail completion lines so an interrupted first run skips fully extracted mails, 60 mails per mail subagent, no copied mail text, large Gmail listings to a file, employer alert mails never count as employer checks, `postedDate` rule, duplicate hints, coverage.json written via a temporary file, Search coverage line in the summary.
- Codex follow-up: retry items follow the `--open` label (`import` a saved assessment without rerating, `repair` a broken entry, `decide` the rest); the Gmail interval is saved as `gmailInterval` in run-completion.json before listing and an interrupted first run keeps the earliest `from`, so the oldest mails are never dropped; a mail counts as done only after its job lines are saved and, when it returned fewer jobs than announced, after its reread line; 30-day fallback also in Part B; exact Codex model names (`gpt-6-luna`, `gpt-6.1-terra`) beside Claude's.
- Closure notices: user kept the current rule (banner alone stays Unverified, flagged).
- Verified: `npm test` exit 0, template drift test, `git diff --check`. No agent run.

## 2026-11-24 — JobTracker fixes ported (APPLICATIONTRACKER_FIXES.md)[​](#3egv)

- Items 1–2 (keyless ledger lines, whole-word company prefixes) were already in ac8fa4b; verified by its tests.
- Capture check: a job ID matches only under the same company, an identical posting URL also under a name variant, anything else is a `similar` hint; `--open` groups the same way; locations also match by shared city words (Wien = Vienna). The importer's URL identity keeps `#/` route fragments.
- `withLock`: Windows EPERM while a released lock is being deleted waits like a held lock; a failure after the lock file is created frees it and fails at once.
- New agent scripts `app/finish-run.mjs` (finish.json, `refreshed` as attempt/confirmation dates, `dropped` via `app/record-dropped.mjs`, retry list carried by the next run) and `app/read-posting.mjs` (posting text from public ATS endpoints). Routine and template: reading, link-finder, refresh and evidence files with `at`, due.json, careers pages with no jobs opened in the browser, web fetch never a full description, "Last checked" never moves back, gaps list only unmet requirements, portal progress per country or term.
- Verified: ported tests fail on the old code where applicable and pass; `npm test` exit 0; `git diff --check` clean. No agent run.

## 2026-11-23 — First real capture-check run reviewed (JobTracker)[​](#y3bn)

- Read-only review of JobTracker run run-202611231816-e3ef: `--open` agreed with Not done; run-log.json and summary.md complete; 4 added, 0 rejected. 20 of 30 posting extracts were labelled `text: partial` because a tool cut its output, and none were reread. Routine (and template) now define `partial` as a description that itself stops early, tell the reader to fetch the rest of cut output first, and require `reread: true` on reread decisions. Closure wording was already consistent (ad0e2f5; importer question is PLAN item 9). Findings, including weak employer and portal access, reported in JobTracker/BUGS.md.

## 2026-11-23 — Use logs for diagnosing recipients' problems[​](#f9sn)

- Routine (Part B) saves `summary.md` and `run-log.json` (assistant, models, access, checklist status, subagents, errors without URLs or names) in each run folder; setup keeps `data/reports/setup-log.json` per step. New `app/diagnostics.mjs` bundles the setup log and the last runs (statuses, ledger and source counts, import counts, masked errors) into `data/exports/diagnostics-<UTC>.json` for the user to check and send; it sends nothing. START_HERE.html has a copy-ready "Problem report" instruction; the script ships in releases and its test is in npm test. Token cost is not included (the agent cannot measure it). Full npm test passes; no agent run.

## 2026-11-23 — Imported finds recognised under any of their URLs (Codex P2)[​](#z83s)

- `--open` keeps every ID and URL a vacancy has had and checks all of them against jobs.json, so a find imported under an older URL no longer shows as open. Test fails on ac8fa4b; full npm test passes. Same gap reported to JobTracker in its BUGS.md.

## 2026-11-23 — Repeat/identity fixes reviewed (Codex)[​](#u3n7)

- Confirmed previous P1 resolved; capture-check/template tests passed. Reproduced visible false-open when a merged vacancy's older URL is its only inventory match; recorded a nonblocking alias-preservation follow-up. See HANDOFF_AGENT and ORCHESTRATION_HISTORY. No implementation changes.


## 2026-11-23 — Capture check identity and company-name gaps (from JobTracker's review)[​](#k9hz)

- A ledger line without ID or URL no longer joins an identified entry of the same name (it could hide a pending second requisition), and merges keep known identifiers. Company names match by whole words, so Roche no longer matches Rochester. Tests added; full npm test passes; no agent run.

## 2026-11-23 — Repeat finds no longer hide open work (Codex P1)[​](#6mwk)

- A `repeat` recorded as a second, duplicate ledger line replaced the open find it repeated, so `--open` reported nothing to do. The routine and setup now add a repeat's source to the existing line; `open()` also ignores a duplicate line for a vacancy already in the same ledger, while a later run's duplicate decision still closes it. New tests fail on the previous script; full npm test passes; no agent run. Reported to JobTracker (same bug, reproduced) in its BUGS.md.

## 2026-11-23 — Codex review of latest agent changes[​](#95nu)

- Capture-check and template suites passed. Reproduced a repeated-source duplicate hiding a pending vacancy from --open; fix and regression requested in HANDOFF_AGENT and ORCHESTRATION_HISTORY. No implementation changes or agent rehearsal.


## 2026-11-23 — Capture check: name variants for similar[​](#2gk2)

- From JobTracker's port on a real alert ledger: known vacancies came out `new` when the company had a suffix, the title ended with its city, or the vacancy was on the dropped list. `check()` now matches `similar` against dropped entries too (no location = any), treats a company as the same when one normalized name starts with the other (both ≥ 4 characters) and also tries the title without a trailing ", <its city>". Only `similar`, never `known`. Routine (and template) says `similar` may name a dropped entry, counted as previously dropped. Tests include a short-prefix employer, another city and a second requisition; they fail on the previous script. Full npm test passes; dist/ predates this change.

## 2026-11-23 — Release archives rebuilt[​](#6pd2)

- dist/ rebuilt from 330274f with `npm run build` (Windows x64, Mac Intel, Mac Apple Silicon; version 0.1.0). Build audit passed with a local private-marker list; scripts/test-release.mjs passed (checksums, contents, clean Windows extraction, start/stop without global Node). Archives contain capture-check.mjs and the current routine, and no run-state.mjs or maintainer files. Mac archives not tested on a Mac; not published.

## 2026-11-23 — Rehearsal task prompt refreshed[​](#qyh9)

- The Claude scheduled task rehearsal-daily-job-search (rehearsals only; this package has no installed routine) now carries the current Part B verbatim with its Part A unchanged. Its ROOT no longer exists (the installation was archived under rehearsal/runs/legacy-sam-rehearsal/), so it must be repointed before a run; noted in [PLAN.md](PLAN.md).

## 2026-11-23 — Hard or soft location limits in the profile[​](#8uww)

- Profile template §4 records whether relocation and on-site limits are hard limits or preferences; setup asks and never assumes; the routine drops and counts roles breaking hard limits and otherwise notes the constraint in gaps (milestone 12, NK-24318). Full npm test passes; no agent run.

## 2026-11-23 — Template drift test[​](#jd3g)

- New app/test-templates.mjs (in npm test) fails when agent/, guides/ or profile/ differ from their templates/ copies, skipping agent/orchestration and Git-ignored private files; it checks itself on a fixture first. Full npm test passes.

## 2026-11-23 — Posting extracts report how much text was visible[​](#j8gf)

- Routine (and template): posting subagents report `text` full, partial or none and "none stated" requirements; the lead rereads partial or unclear extracts, accepts a full text without requirements and may cite responsibilities as evidence. Replaces "an extract without requirement lines is a failed reading", which reread valid duty-only postings and passed cut-off ones. No test reads prompt text; prompt parity checked.

## 2026-11-23 — Capture check fixes from Codex's JobTracker port review[​](#63hm)

- Five bugs from BUGS.md fixed: the CLI refuses a ROOT without jobs.json (and `--open` one without the profile); the finish check covers all runs; `reassess` overrides a dropped-list `known`; `--seen` flags the same vacancy from two sources as `repeat`; a find that gains an ID or URL stays one vacancy. Tests and full npm test pass; no agent run. Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-23 — Routine posting threshold and orchestration origin[​](#2fhg)

- Routine (and template) no longer says to read up to five ready postings yourself while also saying to delegate from three; one or two are read by the lead. The summary no longer counts additions by `addedThisRun`, a field only the retired helper produced. Roadmap and ORCHESTRATION_HISTORY now note that the work began with 1fbdd54 (run evidence files), before 72a1467.

## 2026-11-22 — Capture check fixes after Codex's review[​](#s22h)

- Open finds of finished runs stay listed, unknown ledger states are reported, and decisions under another profile are flagged for reassessment via a per-run profile hash. Tests and full npm test pass; no agent run. Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-22 — Capture-check implementation review (Codex)[​](#5dzx)

- Focused suite passed; isolated probes confirmed unknown states can falsely report no open work. Recorded fixes needed for unfinished-run discovery and profile-aware reuse in ORCHESTRATION_HISTORY and HANDOFF_AGENT. Review only; implementation unchanged.


## 2026-11-22 — Capture check replaces the search state helper (milestone 13)[​](#eey9)

- New read-only app/capture-check.mjs with an end-of-run check for open finds; routine and setup use the agent's own ledger; run-state and candidate-ledger removed (recoverable from 92e1d73). Tests and full npm test pass; no agent run yet. Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-22 — Codex review of milestone 12[​](#h3sm)

- Recommended capture-check plus persistent plain ledger; full helper now near cost-neutral but shows no incremental benefit over capture-only. Classified NK-24318 as a policy ambiguity for architecture selection, preserving the frozen result. Details and next steps in ORCHESTRATION_HISTORY and HANDOFF_AGENT. No runtime changes or new rehearsal.


## 2026-11-22 — Three-arm break-even check (milestone 12)[​](#adp9)

- Ran the full helper, capture check only and plain ledger once each on 92e1d73 with milestone 10's kill and next-day scenario. Costs were within 5% of each other (USD 1.10 / 1.05 / 1.09).
- The plain ledger silently lost one relevant vacancy. The helper and capture-check arms kept it, but imported one out-of-scope role on a rating judgement.
- The frozen rule's literal wording picks the plain ledger; read as "loses no vacancy", it picks capture-only. This is left for Codex review.
- Report: rehearsal/runs/2026-11-22-three-arm-break-even/evaluation/REPORT.md; details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-22 — Break-even search state helper (milestone 11)[​](#h9xb)

- Compact capture output, carried finds moved into the current run, summary counts for ratings and source outcomes, and routine rules for filtered reads and grouped tool calls. Fixture tests and full npm test pass; no agent run yet (milestone 12). Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-22 — Unannounced interruption and next-day rehearsal (milestone 10)[​](#kx4z)

- Ran one pair on 7d2529c with an unannounced kill after the first subagent result file, then a synthetic next-day run. The fixture had two employers, a paged listing, one 503, aliases, a same-title requisition, an out-of-scope role and a due refresh.
- Both arms imported all 5 relevant vacancies with no losses, wrong or duplicate imports, and finished all due work. run-state cost 12% more (USD 1.17 vs 1.04).
- The verdict rule says shrink. Report: rehearsal/runs/2026-11-22-stress-recovery/evaluation/REPORT.md; details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-22 — Cheaper resume for the search state helper[​](#3etc)

- `run-state init` continues today's unfinished run instead of starting a new one and lists result files an interruption left uncaptured; `summary` ends a run. Routine tells a resumed run to continue sources from saved evidence and reuse saved extracts. Fixture tests and full npm test pass; no agent run yet. Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-22 — Review of slimmer orchestration rehearsal (Codex)[​](#yh7q)

- Checked retained inventories and CLI costs; recorded limits and a targeted unexpected-interruption/next-day test proposal before removing carry-over. No runtime changes or new runs. See agent/orchestration/ORCHESTRATION_HISTORY.md and HANDOFF_AGENT.md.


## 2026-11-21 — Hand-off and recovery rehearsal (milestone 8)[​](#8b54)

- Ran the routine with run-state v3 (49aac06) and without it (b66c262), two repetitions each. Each repetition used a delegated employer batch with six known vacancies under other URLs or IDs, stopped after rating and resumed in a fresh session.
- Results:
  - Both arms imported all 4 relevant vacancies, kept the same-title new requisition and made no duplicate imports.
  - Both recovered every saved rating.
  - The helper avoided rating known vacancies (0 vs 3 per repetition), but repeated more work after resuming.
  - It cost 15% more (USD 1.75 vs 1.52; input +17%).
- Decision rule says shrink to the capture check. Report: rehearsal/runs/2026-11-21-handoff-recovery/evaluation/REPORT.md; details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-20 — Slim search state helper[​](#d5rw)

- run-state.mjs reduced to init, capture, resolve, summary and next after the small-model rehearsal showed 57% more input for equal results. Capture checks every find against jobs.json and the dropped list and reports earlier decisions; no task list; the run ID stays inside ROOT. Fixture tests and full npm test pass; no agent run yet. Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-20 — JobTracker table refinements (Codex)[​](#hmd3)

- Ported bcad8b4, b8999dd and 5d16323: removed the expansion column, added keyboard row expansion, restricted Urgent to New/Shortlisted, muted the zero New count, and compacted specified columns and headings. Focused suites and isolated Chromium checks passed.

## 2026-11-20 — Reset current preset (Codex)[​](#nzz7)

- Reset restores the selected preset’s default filters, search, column visibility/order/widths and sorting; Urgent stays urgent. Custom status combinations fall back to All positions. Other presets retain their saved layouts. Independent Chromium checks passed for all eight presets, reload and preserving other layouts.

## 2026-11-20 — Statistics sorting (Codex)[​](#8tv7)

- All Statistics presets default to application date, newest first. A one-time upgrade replaces the former default sort in saved layouts while preserving custom sorting and columns. Focused layout/model suites and isolated Chromium preset checks passed.

## 2026-11-20 — Small-model acceptance rehearsal (milestone 6)[​](#75gv)

- Ran the search routine headless on Claude Sonnet 5.5 (lead) and Haiku 5.5 as subagent model, with the state helpers (18a85df) and without them (b66c262), on three Greenhouse boards with three seeded traps. Both arms kept all 8 relevant postings, read no trap and reported exact counts. Helpers used 57% more input tokens (1.09M vs 0.69M), so the decision rule says cut further. One run per arm; recovery not exercised. Report: rehearsal/runs/2026-11-21-small-model-acceptance/evaluation/REPORT.md; details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-20 — Known finds checked before rating[​](#zgh8)

- run-state `next` marks pending finds from every source that are already in jobs.json (any status) or on the dropped list as `known`; the routine resolves them as duplicate before any reading or rating. Duplicates no longer return after a profile change. Fixture tests and full npm test pass; no agent run yet. Details in agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-20 — Simplified search state helpers[​](#rk4v)

- run-state.mjs reduced to init/task/read/next/summary: no revision checks, call budgets, stop/resume or import receipts. Delivery and positions added this run are read from jobs.json, so interrupted or repeated imports no longer need reconciliation. The routine is back on the direct importer; summary rules shortened and the four-sections contradiction fixed; dead setup text removed. Fixture tests pass; no agent rehearsal yet. Details: agent/orchestration/ORCHESTRATION_HISTORY.md.

## 2026-11-20 — Local rehearsal closure[​](#3dze)

- Reconciled the existing successful resumed receipt, archived exact batch bytes and completed import/coverage/summary tasks. Inventory bytes unchanged; no new import, external call or subagent. Derived summary has zero unfinished tasks and one confirmed addition.
- Verified all four narrative sections, skipped/null LinkedIn test, no employer successful date, and source/template parity. Original baseline failures preserved. Fresh-agent reporting retest not performed; resumed reporting completed by orchestrator.
- Narrow step-4 measurement concluded with limitations, not full autonomous acceptance or demonstrated savings. Existing native usage and recovery findings retained in rehearsal/runs/agent-pair-2026-11-20T16-35-39-299Z/REPORT.md.



## 2026-11-20 — Agent-pair evidence recovered after model-selection error[​](#t9rc)

- Three rehearsal agents incorrectly inherited Astra. Stopped active agents; no replacement agents launched. Explicit user rule: Astra orchestrates; subagents use gpt-6.1-sol Medium explicitly, no inherited Astra.
- Audited both inventories and receipts: one fit-4 vacancy imported once in each. Preserved pre-import checkpoint; fresh resume agent reused files with zero external reads and imported successfully before interruption. Import/coverage/summary task closure remains pending.
- Baseline omitted Flags and encoded an excluded LinkedIn test as failed. Corrected source/template instructions and workflow contract; agent retest pending. Not full step-4 completion or a valid completed cost comparison.
- Evidence and native usage: rehearsal/runs/agent-pair-2026-11-20T16-35-39-299Z/REPORT.md, verification.json, native-usage.json. Recover local reporting from existing state; no discovery/import rerun needed.



## 2026-11-20 — Roadmap safeguards restored (side conversation)[​](#2duz)

- Restored plan-only maintenance rule, root history/plan pointers, essential artifact responsibilities, batch-hash/report-overwrite rationale and explicit interruption/31-day retention verification cases. Prohibited serialized conversation state explicitly.
- Defined job vacancy versus human candidate; roadmap prose now uses job vacancy, preserving code/file identifiers. Added authoritative detail locations; field/command details checked against CANDIDATE_STATE.md, RUN_STATE.md and routine evidence instructions. No runtime changes or rehearsal execution.



## 2026-11-20 — Step 4 preliminary live check[​](#94t5)

- Simplified roadmap while retaining responsibilities, invariants, milestones, acceptance and limitations.
- One live Contentful posting plus controlled continuous/resumed processing in isolated inventories: one addition each; fresh-process pending response 451 bytes; zero repeated external reads. Evidence: rehearsal/runs/orchestration-live-20261120/REPORT.md and comparison.json.
- Step 4 remains open: not separate live agents, no native token measurement, and manifest initialized after discovery. No token-saving or capture-before-discovery acceptance claim. Next: properly initialized agent-level pair.



## 2026-11-20 — Reporting verification completed (Codex)[​](#sg8s)

- Expanded summary assertions across failure/recovery fixtures; twelve scenarios passed. Fixed unknown-count and coverage-summary instructions; marked roadmap milestone 3 complete. See ORCHESTRATION_HISTORY.md for limits.


## 2026-11-20 — Derived summary implemented[​](#e3ym)

- Added read-only run-state summary command: ledger dispositions, task statuses, unique candidate import outcomes, unknown attempts and cross-run pending work. Updated routine/setup and pristine copies plus runtime/interface guidance. Unrecorded source metrics remain unknown; task statuses cannot prove source coverage.
- Eleven temporary-fixture recovery/reporting scenarios passed, including repeated-import counting. No live rehearsal, installed prompt update or package build. Summary reads assume one lead writer between updates.



## 2026-11-20 — Orchestration filenames standardized (Codex)[​](#86vu)

- Renamed the documents to agent/orchestration/ORCHESTRATION_HISTORY.md and ORCHESTRATION_ROADMAP.md and updated references. Documentation only; overall plan unchanged.

## 2026-11-20 — Orchestration documentation and compaction handover (Codex)[​](#4cky)

- Renamed the roadmap to agent/orchestration/ORCHESTRATION_ROADMAP.md without shortening its existing content. Added ORCHESTRATION_HISTORY.md for detailed implementation/verification records and COMPACTION.md for a continuation instruction.
- Updated links and both project rules: amend the roadmap only when the overall plan changes; routine progress belongs in the detailed history. Preserved the user-requested stop before reporting. Documentation only; no runtime changes or tests rerun.

## 2026-11-20 — Persistent search recovery (Codex)[​](#ht3p)

- Added run-state.mjs and RUN_STATE.md: live task manifests, cross-run pending discovery, profile/scope/deadline/stop guards, saved cursors, immutable batch snapshots and per-attempt importer receipts. Existing importer remains the only inventory writer.
- Reconciliation recovers matching reports after interruption, preserves unknown original outcomes through retries, retains partial/ambiguous work and refuses blind retries. All evidence is retained; no destructive pruning or summary generator. Updated setup/routine and exact pristine copies, workflow/interface docs, tests and future release inclusion.
- Ten temporary-fixture recovery scenarios and candidate-ledger regression checks passed. Importer suite passed 57/57 with localhost access; its initial sandbox run had 56/57 because loopback fetch was blocked with EACCES. Syntax, template parity and whitespace checks passed. Live adherence, other platforms and token savings remain unverified. Stopped after recovery per user instruction; no commit, push, real-data change, installed automation update or ZIP rebuild.

## 2026-11-19 — Persistent candidate capture (Codex)[​](#5ufz)

- Implemented versioned run-ledger capture and assessment helper, compact pending queries, conservative identity, source-occurrence merging, stale-revision checks and atomic locked writes. Added the runtime contract and focused regression suite.
- Setup initializes capture before posting reads/discovery; routine uses the helper and retains setup evidence. Suspended age-only cleanup. Updated identical pristine prompts, workflow/interface docs and future release file inclusion; no ZIP built.
- Fresh-process seven/three/four recovery, source merging, distinct IDs/shared URLs, UTF-8 BOM CLI input, stale revisions, failed-write preservation, lock refusal, dispositions and legacy preservation passed. Live adherence, other platforms, full orchestration/import recovery and token savings remain untested. No real records, installed automations, commits or pushes changed.

## 2026-11-19 — Posting access and employer coverage prompt corrections (Codex)[​](#98w2)

- Adapted the supplied JobTracker changes in the routine and identical pristine template: user-established sign-in sessions with unattended fallback, full-description access tests, task-specific delegation, employer-first company/title searches and one finder round per candidate.
- Required reconciliation of selected employers against results and follow-up for missing names/methods or unsupported access within existing limits. Did not port the deferred board fetcher or invent adapter configuration. Existing coverage schema and importer interface unchanged.
- Static consistency review, exact source/template parity and git diff --check passed. No live search, installed automation update, commit, push or ZIP rebuild; practical access/coverage improvement remains unverified.

## 2026-11-19 — State-driven orchestration roadmap (Codex)[​](#vps7)

- Recorded the rehearsal-informed design in agent/orchestration/ORCHESTRATION_ROADMAP.md: immediate candidate capture, live work state, reusable assessments, interruption/import recovery, safe retention, deterministic bookkeeping and staged verification.
- Added consultation and maintenance rules to AGENTS.md and CLAUDE.md and a [PLAN.md](PLAN.md) pointer. This milestone records documentation only; helper, schema and runtime changes remain planned. No search, commit, push or package.

## 2026-11-19 — Retained rehearsal storage (Codex)[​](#kyd9)

- Moved five rehearsal folders from .build-cache/ into rehearsal/runs/ and the older root sandbox into rehearsal/runs/legacy-sam-rehearsal/installation/. Added directory guides, a run index, local path mapping and a current-run pointer. Updated project report references; original evidence and prompts retain their recorded contents.
- Shared ignore rules keep run data, logs and local helpers outside Git while allowing the two guides; removed the superseded local blanket exclusion. SHA-256 checks passed for all 13,536 moved files; all 568 original data/profile/settings files unchanged. Ignore coverage and guide links verified. No new search, full-suite run, automation change, commit, push or package.

## 2026-11-19 — Review of rehearsal prompt corrections applied (Claude)[​](#f4sm)

- Model rule: never a subagent on a larger model than the lead (Claude Opus/Fable, Codex Sol/Astra named); smallest unavailable → middle; no model choice → subagent without model setting. Replaces "do the work yourself", which grows the lead's context. Small-set rule generalized (up to three sources or five postings of a kind are read directly); rehearsal and employer-only clauses removed from Part B and setup. Source evidence capped at one line per source; run folders older than 30 days deleted. Coverage reconciliation shortened; setup acceptance shortened.
- Setup and Codex guide recommend Terra for the Codex automation; both guides drop "half an hour or more". PLAN: regression cases for the two missed openings, regenerate installed prompts. Static checks: agent/, guides/, profile/ equal templates/; git diff --check clean; npm test exit 0. No live run.

## 2026-11-19 — Run evidence inside the installation (Codex)[​](#mhn5)

- Routine evidence, helper scripts and delegated results now use a unique `data/reports/runs/<run-id>/` folder inside ROOT, with explicit write permission and retained evidence. Setup validation also uses this folder tree, so neither workflow requires another writable folder.
- Updated source prompts, identical pristine templates and the interface path table. Template parity, path-consistency review and whitespace checks passed; no live agent or scheduled-permission test performed.

## 2026-11-19 — Sketch heading typography (Codex)[​](#w5dm)

- Table headings now match wrapper-directions.html: bold 11 px Segoe UI, sentence case, normal letter spacing. Headless Chromium compared computed typography with the sketch and verified filter opening.

## 2026-11-19 — rehearsal-driven prompt corrections (Codex)[​](#pzs6)

- Restricted delegated models and prohibited nested delegation; missing supported models and small employer-only workloads use direct reading. Required bounded browser recovery for JavaScript/incomplete pages, compact source/completion evidence and reconciled counters/exclusions.
- Removed setup minimum-duration assumptions and aligned acceptance with partial/deferred routine outcomes. Updated both pristine prompt copies; exact parity and whitespace checks passed. Static verification only; no live run, code/schema change, filled-prompt update or ZIP rebuild.

## 2026-11-19 — focused Terra follow-up (Codex)[​](#za2m)

- One fresh Terra agent, no helpers, Contentful only, 93 seconds: reused saved reading method and refreshed the existing Shortlisted record. Independent local comparisons verified zero additions, one update, status/notes/manual urgency preserved, other nine records unchanged, correct coverage/workbook dates, archived clean batch and original runtime hashes unchanged.
- Native agent usage: 35,109 uncached input, 373,504 cached input, 3,596 output tokens. One unrelated process-inspection attempt failed; no broader searches. Failed refresh and UI acceptance remain untested. Evidence: `rehearsal/runs/terra-followup-20261119/evidence/REPORT.md`. No code/prompt changes, commit, push or packaging.

## 2026-11-18 — isolated Terra rehearsal evaluation (Codex)[​](#ber4)

- Fictional candidate, three employers, snapshot 5c6c101: ten discoveries imported, six reviewed and four unverified. Contentful complete; Zalando/n8n partial. Independent browser review found at least two plausible missed openings and an unused browser recovery route. Search completeness failed; incomplete coverage reported honestly.
- Original runtime/personal files and copied app code unchanged; Part B identical. Nine synthetic importer checks and five offline replay/preservation checks passed, zero duplicate additions. No second live run or UI acceptance; cached-method reuse and actual Shortlisted refresh untested. Model fallback and evaluator overhead consumed excessive resources; no further agents used for final conclusions.
- Local report/evidence: `rehearsal/runs/terra-rehearsal-20261118-1416/evaluation/REPORT.md`. No production code/prompt change, commit, push or ZIP build.

## 2026-11-18 — preset layouts and Last interview (Codex)[​](#4kqs)

- Added independent saved visibility, order, widths and sorting for all eight presets. Shortlisted/Urgent append Posted; New appends First found; Applied keeps Actions and appends Applied on; Applications sent omits Actions, and Interview invites/Offers received add Last interview. Applied retains newest-application-first sorting.
- Last interview derives from existing milestone/history dates, displays D MMM YYYY and supports date filtering/sorting. Cleared dates suppress legacy fallback. Legacy shared layouts remain readable; versioned one-time upgrades add Posted to saved Shortlisted layouts and Actions to saved Applied layouts while respecting later manual hiding. No inventory/import/export schema change.
- Focused layout/model and isolated API/export/Undo checks passed. Synthetic Chromium verified defaults, legacy migration, per-preset customizations, reload, derived dates, sorting/filtering, upgrade persistence, later manual hiding and narrow layouts. Backend restarted at the same address with user-data/settings hashes unchanged at restart. Other browsers/devices untested. Committed together; no push or ZIP build.

## 2026-11-18 — balanced resize highlight (Codex)[​](#h2de)

- Positioned the full 7 px resize handle inside its heading, keeping its green line centered and preventing the next heading from covering half the highlight. The last-column exception is no longer needed.
- Synthetic Chromium verified every handle lies within its heading, both edges remain reachable, actual resizing works, mouse focus clears, and keyboard/hover feedback remains. Desktop screenshot and whitespace check passed. Committed together with the approved transparent sort-arrow background.


## 2026-11-18 — neutral sort-arrow background (Codex)[​](#sh8p)

- Removed the default sort-arrow area shading so it blends with the table heading. Hover and keyboard-focus feedback remain. Synthetic Chromium confirmed default transparency, hover/focus colours and working sorting; desktop screenshot and whitespace check passed. Included in the table-heading refinement commit.


## 2026-11-18 — clear resize focus after mouse use (Codex)[​](#u292)

- Completed pointer resizing now releases the handle focus, removing the lingering green mark once the pointer leaves. Hover feedback, keyboard focus/arrow resizing and Escape cancellation remain available.
- Reproduced the defect in synthetic Chromium, then verified the fix using real Tab, arrow-key and mouse events. Existing resize/reset/draft/persistence/view-layout checks passed, including narrow layouts. Syntax and whitespace checks passed; other browsers untested.


## 2026-11-18 — resizable columns (Codex)[​](#ahz8)

- Drag heading edges to resize columns. Double-click or Home restores automatic sizing; arrow keys adjust by 10 px (Shift: 50 px), Escape cancels. Shared limits protect compact controls. Manual widths stay exact while untouched columns share spare space; horizontal scrolling handles narrower windows. Widths persist per layout and survive moving/hiding columns. Expand remains fixed.
- Isolated API/export/Undo regressions passed, including independent width persistence, legacy states and invalid-width rejection. Synthetic Chromium verified actual mouse resizing, draft preservation, Escape, keyboard/reset controls, bounds, reload, Applied-view isolation, reorder/hide/show and 390/900/1600 px layouts. Desktop/narrow screenshots inspected. Other browsers and physical devices remain untested.
- Restarted the normal tracker at its existing address; version/module endpoints work and inventory, export preferences, port and view-state hashes are unchanged. No ZIP build or push.


## 2026-11-18 — draggable columns (Codex)[​](#6kpn)

- Drag heading labels to reorder columns, with an insertion marker and fixed expand column. Alt+Left/Right provides keyboard movement. Existing header/filter/sort controls and hidden-column positions are preserved. Order saves with each view layout in data/view-state.json. Moving existing cells preserves expanded-editor drafts and keyboard focus.
- Isolated API regressions passed, including legacy layouts, independent orders and invalid/duplicate-order rejection. Synthetic Chromium mouse and keyboard checks passed for reorder, draft preservation, reload, hide/show, Applied-view isolation, filters and sorting. Other browsers/devices remain untested.


## 2026-11-18 — visible build version (Codex)[​](#46mv)

- Footer displays the version from package.json through /api/version. Future release builds add BUILD_INFO.json with version and UTC build time; the footer tooltip identifies that time or a source checkout. ZIP names remain unchanged.
- Isolated API/export/Undo checks, JavaScript syntax checks and synthetic Chromium footer rendering passed. Release test now checks build metadata; no ZIP was rebuilt, so packaged-build acceptance remains pending.


## 2026-11-18 — routine token-cost changes implemented (Claude)[​](#3df4)

- ROUTINE_PROMPT Part B, following Codex's review: checklist-based completion with done / not due / deferred / partial / failed states and no unlimited-effort wording; fuller subagents (mails one per started 30, postings ten, employers ten or portals two–three); employers on the smallest model only with a cached method that worked before, otherwise middle; per-source limits of fifteen tool calls or five minutes. Employers due by age (A 3, B 7, C 14 days) unless the profile says otherwise, at most twenty attempts per run in next-due order; missing career URLs five per run. Shortlisted refresh rule and weekly coverage-gap searches with catch-up. coverage.json gains employers[].lastAttempt and method, and refreshed; unfinished also records partial and deferred work.
- Profile template, CUSTOMIZE.md, app/SEARCH_WORKFLOW.md and INTERFACE_FOR_TRACKER.md updated; templates/ copies identical. Static checks only: template equality, git diff --check, npm test exit 0, and a trace of the review's cases. No live or model-comparison run.

## 2026-11-18 — routine token-cost proposal reviewed (Codex)[​](#fda6)

- Compared the current routine, profile and coverage contract with JobTracker commit 15dbda5, its handoff and board script. Recorded the complete implementation instructions and next action directly in HANDOFF_AGENT.md; the separate review file was removed as requested.
- Identified completion/cap conflicts, scheduling catch-up and refresh retry requirements, and script risks around seen IDs before processing and capped pagination. Review only: no prompt, script, runtime data or schedule changes; no measured optimized search run or distribution rebuild.

## 2026-11-18 — expanded-view Undo (Codex)[​](#ja89)

- Added Undo at the expanded view's top-right, using the same handler, shared state, icon and feedback as menu Undo. It occupies existing space through absolute positioning, preserving the original expanded height. The local button/feedback belongs only to the latest edited row; menu Undo remains global. Opening another row hides its local control, while reopening the edited row restores it.
- Synthetic Chromium checked both Undo paths, draft protection and matching feedback, consumed/hidden state, unique IDs and desktop geometry (no extra height). Cross-row checks verified ownership transfer, reopening, global Undo targeting the last edited row and same-row success feedback. Syntax/whitespace checks passed. Temporary server stopped; no real data/settings changes. Narrow layouts/other browsers untested this turn. No commit/push/ZIP build.


## 2026-11-18 — active-only Offer badge and tracker restart (Codex)[​](#e74b)

- Gold fill/outline now applies only to active Offer; inactive Offer matches the other outcome buttons. Added an active-only decorative dollar circle using the existing badge class, with equal button widths retained.
- Investigated Rejected not defaulting today: normal server process predated the backend date changes. Restarted this installation at its existing port 56068 using the standard background launcher; before/after inventory/settings hashes matched. No real records changed.
- Synthetic Chromium verified Rejected defaults to 2026-11-18 even with a blank interview date; active Offer gold/dollar, inactive neutral/no dollar, and no button overflow. Syntax/whitespace checks passed. Test server stopped; normal server remains running current backend. No commit/push/ZIP build; other browsers/platforms untested.


## 2026-11-18 — gold Offer outcome button (Codex)[​](#d78x)

- Matched the Offer shortcut to the status badge: pale-gold fill, dark-yellow outline and dark-gold text, including when selected. Equal sizing and neutral Rejected/Withdrawn selection remain.
- Synthetic desktop Chromium rendering and computed-color comparison confirmed identical button/badge colors. Whitespace check passed. Temporary test server stopped; no real data/settings changes, commit, push or ZIP build. Other browsers/platforms untested for this CSS-only change.


## 2026-11-18 — status date defaults and equal outcome buttons (Codex)[​](#u9fw)

- Made interview outcome buttons equal-width in a three-column grid matching the interview date column, with 3 px side padding and neutral grey selection. Used 11 px single-line labels so Withdrawn fits without wrapping; browser measurements confirmed equal widths and no overflow.
- Applied now defaults its application date to today on a real status change, including when an older application date exists. Offer, Rejected and Withdrawn also default their dates to today. Interview leaves an unknown date empty. Explicit dates override defaults; same-status saves preserve edited/cleared dates. Centralized application-date assignment in the shared transition helper.
- Interview dates survive transitions to Offer/Rejected/Withdrawn/Dismissed and clear on New/Shortlisted/Applied. Offer dates survive Rejected/Withdrawn/Dismissed and clear on New/Shortlisted/Applied/Interview. Retained dates remain visible in Dismissed records.
- Full model transition matrix, date-default/override/clear regressions, isolated API/export/Undo checks and syntax/whitespace checks passed. Synthetic in-app Chromium checks verified today's Applied/Rejection dates, blank Interview default, retained dates on rejection and desktop equal-width/neutral-shading rendering. Temporary test server stopped. Real records/settings unchanged; normal tracker not restarted. Narrow screens, other browsers and physical platforms untested this turn. No commit/push/ZIP rebuild.


## 2026-11-18 — unified status actions and milestone totals (Codex)[​](#8afc)

- Replaced the interview outcome selector with Rejected, Offer and Withdrawn buttons beside the interview date. Buttons use the main status autosave/draft/Undo flow. New ordinary saves normalize legacy interviewOutcome into status and remove the redundant field; older records and deprecated API inputs remain readable. Rejection/withdrawal dates use the existing date field with clearer labels.
- Applications sent now uses a valid application date OR current Applied/Interview/Offer. Interview invites uses a valid interview date OR current Interview. Offers received uses a valid offer date OR current Offer, retaining dated withdrawn offers. Empty dates suppress legacy date fallback without excluding qualifying current stages. Backward corrections still clear later milestones.
- Model regressions, isolated API/export/Undo checks, JavaScript syntax and whitespace checks passed. In-app Chromium with synthetic inventory verified dateless Interview/Offer counts, dated withdrawn offers, outcome buttons, note drafts, saving, Undo, reload, Offers filter membership and desktop rendering. Local networking for the API checks required sandbox escalation; the elevated run passed. No real records/settings changed; temporary test server stopped. Other browsers, narrow screens and physical devices were not tested this turn. No commit, push or distribution rebuild.


## 2026-11-18 — sidebar navigation and application shortcuts (Codex)[​](#3dzv)

- Pipeline and Statistics replace the overview and toolbar presets. Applied retains the former In progress membership and dated layout. Interview invites requires a valid interview date. Offers follows current effective Offer status, including undated offers, and appears only above zero.
- Added Applied-stage Rejected and Interview shortcuts using autosave, draft preservation and Undo. Standardized Application steps spacing, simplified Status checklist labels and renamed the export-language setting. On narrow screens, Pipeline and Statistics sit above the results.
- Clearing a milestone date writes an empty string that overrides legacy history. Moving back to New, Shortlisted or Applied clears later milestones. Five local mock scenarios cover legacy, cleared and later-stage histories. The ten mock records remain in ignored runtime data.
- Focused model and isolated API tests passed, including milestone correction, reload, exports and Undo. Earlier Chromium checks covered all eight sidebar views, shortcuts, desktop and 390 px rendering. The final Offers check displayed exactly one current offer in the ten-mock inventory.

## 2026-11-18 — separate agent and wrapper handoffs (Codex)[​](#7xsv)

- Replaced the shared checkpoint with HANDOFF_AGENT.md and HANDOFF_WRAPPER.md; preserved the latest routine-cost review and unfinished wrapper context. Both assistants now select handoffs by function, including API extraction scripts under agent work, and update both only when work spans both areas. PLAN/HISTORY remain shared; the one-editor rule remains.
- Updated documentation references and release builder/audit/test exclusions. Matching-rule and link checks, all three JavaScript syntax checks, and git diff --check passed. Synthetic in-memory archive checks accepted neutral content and rejected legacy and both new handoff names; builder/test guards also matched all three. No ZIP build, runtime/platform acceptance, commit or push; existing unfinished implementation was preserved.

## 2026-11-17 — START_HERE.html: Windows/Mac views, Mac first-start steps (Claude)[​](#46hd)

- A Windows | Mac switch in step 1 preselects the reader's system from the browser; system-specific lines carry `data-os` and the other system's lines are hidden. Without JavaScript both are shown.
- The Mac view has a "First start on a Mac" block: Done, then System Settings → Privacy & Security → Open Anyway, then Open (macOS 15+), with the Control-click route for macOS 14 and older, and the same approval for Stop and Restart. "If something is blocked" links to it. The Windows view drops the "(Windows only for now)" remarks; the Mac view says start at login is not available. The copy fallback names only the reader's shortcut. Copy messages appear in the prompt header left of the Copy button instead of a line below the prompt, so copying no longer changes the box height (measured 107 px before and after). After a successful copy the prompt text dims to 45% opacity at once, together with "Copied", for 0.5 s, then fades back over 0.2 s.
- Checked in the built-in browser (Chromium, Windows): Windows preselected, switch shows only the Mac lines. The macOS steps are written from macOS 15 behaviour and have not been checked on a Mac with this package.

## 2026-11-16 — start at login: Windows only, stale entries removed (Claude)[​](#7umk)

- Settings no longer offers "Start server at login" on macOS: the API reports it as unsupported there and refuses changes, because the LaunchAgent has never run on a Mac and is expected to be blocked for folders in Documents, Desktop or Downloads. The registration code and its data-only test remain. START_HERE.html and the Settings hint say "Windows only for now".
- Each login entry is recorded with its launcher path in a per-user file outside the Startup folder (`%APPDATA%/ApplicationTracker/login-entries.json`). Every start removes entries whose launcher no longer exists, so a moved or deleted folder leaves no broken login command. Only this app's own entry names in the login folder can be deleted.
- npm test passed with new assertions: a live entry stays, a moved folder's entry is removed, a tampered registry cannot delete another file, macOS is not offered. Entries created before this change are not in the registry and are not cleaned.

## 2026-11-16 — login-start limit, Apple silicon package, launcher fixes (Claude)[​](#d8kw)

- Start at login on Windows: the shortcut command omits the data and settings overrides when they are the folders next to app/, and saving is refused with a plain message when the arguments would exceed 1023 characters. Windows cuts shortcut arguments there without an error (measured with WScript.Shell on Windows 11), which previously left an enabled-looking but broken login command for install paths over about 50 characters.
- The default build and scripts/test-release.mjs now cover Application-tracker-mac-apple-silicon.zip; Mac starters name the package the processor needs. A damaged data/server-port.json falls back to the default port. A failed `--background` start appends its error to data/logs/login.log. Stop (Mac).command reports "Stop failed".
- npm test passed (new assertions for the refused long path and the damaged port file). npm run build produced three ZIPs with passing audits; node scripts/test-release.mjs passed for all three and ran the Windows x64 package. No Mac package has run on a Mac.

## 2026-11-16 — routine: link finder, re-check counter, hard rules (Claude)[​](#d2ff)

- Ported from the live JobTracker routine into Part B (bfe28a2): link-finder subagent, `recheck` list in coverage.json with a three-attempt stop, Hard rules and Completion sections at the top, link-finder and re-check counts in the Coverage line. INTERFACE_FOR_TRACKER.md and app/SEARCH_WORKFLOW.md name `recheck`. Text change only; no run performed.

## 2026-11-14 — grouped overview counters[​](#ywa5)

- Ported ClaudeCodeLocal 1299faf: application overview groups Positions collected, Applications sent, Interviews held and Applications in progress; a separate priorities group holds Shortlisted, Urgent and New. A shared parent delegates all seven click filters; groups wrap with a 12 px gap.
- Synthetic Chrome checks passed for group order, all click actions, unchanged four toolbar presets, neutral button styling and no page overflow at 390/900/1280/1800 px. Desktop/narrow rendering inspected; existing save/Undo/export API regressions passed.

## 2026-11-14 — total interviews counter[​](#t6f2)

- Ported ClaudeCodeLocal 19a25bd: clickable Interviews held counter across recorded current/legacy interviews and later outcomes; Status choices distinguish Interview (pending)/(total). Renamed the sent-applications counter to Applications sent, matching the source feature.
- Model and synthetic Chrome checks passed for legacy/outcome membership, pending-only filtering, search, reload, All/Reset and live counters after status autosave and Undo.

## 2026-11-14 — Settings editing and positioning[​](#ert9)

- Confirmed the live server still lacked /api/port-settings (404), which left the control disabled. Added explicit Restart/reload guidance for older servers and restarted the actual tracker at its existing address; inventory and export settings were byte-for-byte unchanged, and the endpoint now allows editing.
- Anchored the Settings dialog near the viewport top, with bounded height and internal scrolling. Chrome reproduced the old vertical-centering jump, then verified a stable heading/top edge during expand/collapse, actual keyboard port entry, Cancel, stale-server feedback and short/narrow-screen usability. Existing port Save/Cancel/conflict browser checks still pass.

## 2026-11-14 — local port Settings[​](#z5sh)

- Added Advanced Settings with a validated Local port, clickable current address and pending-Restart guidance. Saves are revision-protected and leave the server running; Cancel changes nothing. Export settings and position JSON remain unchanged.
- Restart checks the requested port before stopping the server and attempts to restore the old address on a later launch failure. Start/Restart files offer replacement-port input or cancellation when blocked; background login never prompts. The prompt releases the installation lock while waiting. Updated guide, interface and release file list without rebuilding archives.
- Isolated port/API/prompt and existing startup regressions passed, including actual Windows launchers and temporary login registration. Chrome verified validation, occupied-port rejection, Cancel/Save, pending values/current address and desktop/390 px layouts. Existing API regressions passed; actual macOS execution/login and recipient acceptance remain pending.

## 2026-11-14 — total applications counter[​](#zqn8)

- Ported ClaudeCodeLocal edc13d6: clickable total sent-applications counter and Applied (pending)/(total) Status choices. Totals include later outcomes and legacy application/interview history, using existing JSON fields. Other filters, All/Reset and view persistence remain compatible.
- Model regressions and synthetic Chrome checks passed for outcomes, unsent exclusions, search, reload, neutral All and normal-column restoration after In progress.

## 2026-11-14 — bookmarkable local startup[​](#a835)

- Start reuses the running tracker on both platforms; separate Restart files restart it explicitly. A fixed local port (default 8765) is saved per installation, including adoption of older running servers. Concurrent starts are serialized; conflicts fail without random fallback. A different port can be selected with --port or JOBTRACKER_PORT.
- Settings offers opt-in background startup at login through a per-user Windows shortcut or macOS LaunchAgent, independent of agent scheduling and export preferences. Cancel leaves registration unchanged. Updated START_HERE, interface/docs and release file lists/checks; no ZIP rebuilt.
- Isolated Windows checks passed for Start/Restart/Stop, port persistence/conflicts, legacy adoption, origin checks, real temporary shortcut creation/removal and its silent login command. Chrome verified Settings save/Cancel, registration state and desktop/390 px layouts; API and 15 portable regressions passed. Actual OS login and macOS execution remain acceptance checks.

## 2026-11-14 — matching Stop names and build targets[​](#ta83)

- Renamed the source Stop launchers to `Stop (Windows).cmd` and `Stop (Mac).command`, and updated release build/test references. The four-target `--target` option already existed; README.md now names its accepted values.
- Added short `--target` aliases (`win-x64`, `win-arm64`, `mac-x64`, `mac-arm64`) while retaining the original names and output ZIP filenames. Parser checks passed for all aliases, original names, defaults and invalid input; no distribution rebuild was performed.
- Kept START_HERE.html's explicit Windows and Mac starter names after review, avoiding confusion with the guide's own filename. Script syntax, launcher/reference presence and guide wording checks passed. The distribution ZIPs were not rebuilt, so they still contain the prior Stop names.

## 2026-11-14 — platform release archives[​](#b6yd)

- The default release build now creates Windows x64 and Mac Intel ZIPs, each with one pinned Node runtime, its own Start/Stop files, reduced runtime checksums and a .sha256 sidecar. The old combined ZIP and checksum were removed. ARM64 manifest entries remain available for explicit targets, but no ARM64 package is built by default. Starters on ARM64 report that no package exists yet; emulation was not verified.
- Both ZIPs passed the release audit (`textFiles: 5455`, `workbooks: 1`, `ok: true`) and the release test's checksum, current app files, runtime folder, launcher and Mac permission checks. On Windows x64, the extracted package passed Start/Stop without global Node, repeat launch, empty inventory, self-check and Excel download. The ZIPs are 47,058,433 bytes (Windows) and 52,768,267 bytes (Mac).
- `npm test` passed 57/57 importer cases and 15 portable integration checks after correcting a pre-existing print fixture that incorrectly expected generated status text while setting a manual override. Mac execution and ARM64 emulation were not tested on this Windows x64 computer.

## 2026-11-14 — Reset sorting[​](#5bc4)

- Confirmed and ported ClaudeCodeLocal 8d636ce: Reset restores normal columns before setting Actions descending, so remembered In progress/column sorts cannot override the default. Search clearing, default status exclusions and draft protection remain.
- Synthetic Chrome checks passed for reversed Actions, ascending In progress dates, restored custom columns, cleared filters, Urgent/Shortlisted priority, reload and rejected draft discard.

## 2026-11-14 — compact toolbar actions[​](#e4qr)

- Matched Reset and Columns to Settings at 30 px, retaining 37 px search/preset controls. Chrome verified desktop/narrow sizing, alignment, menu placement and Reset.

## 2026-11-14 — manual application wording[​](#zh3d)

- Ported ClaudeCodeLocal 0b3b974 manual status-text behaviour: exact wording or an intentional blank replaces generated history in the editor and saved-data Excel/PDF exports. Notes preserve it; real stage/date changes regenerate defaults unless explicitly overridden. Date changes preview defaults; drafts and Undo remain supported.
- API/export regressions and synthetic Chrome checks passed for exact/blank text, notes, reload, date/stage changes, manual draft precedence, calendar clear/Cancel and Undo. Existing heading/layout retained; no new JSON fields.

## 2026-11-14 — date-clear controls[​](#j85c)

- Ported ClaudeCodeLocal 19d042e: accessible clear crosses beside Application, Interview, Offer and Outcome dates. Clears remain drafts until Save; Cancel restores them. Empty and pending-save controls are disabled; native calendars remain.
- Offer date matches one picker-column width, with consistent 10 px gaps above standalone dates. Renamed Your next step to Application steps. Synthetic-data Chrome verified keyboard/focus, 32 px geometry, half-width Offer, draft/Cancel, pending saves, reload persistence and stage visibility.

## 2026-11-14 — column checklist filters[​](#j55h)

- Inactive checklists start unchecked for one-click selection. Clear removes the selection; All selects every option. Both keep the popup open, and complete/empty selections leave the header neutral. Fresh views and Reset retain New, Shortlisted, Applied, Interview and Offer.
- Existing saved views remain compatible. Model and native Chrome-click checks cover one-click/partial/all/empty selection, popup persistence, presets, text Clear and reload.

## 2026-11-14 — count labels[​](#3skg)

- All count labels use sentence case. Order remains: Positions collected, Applications in progress, Shortlisted, Urgent, New.

## 2026-11-14 — count box order[​](#7v3w)

- Ordered the count boxes: Positions collected, Applications in progress, Shortlisted, Urgent, New. Chrome verified desktop/narrow visual order and all five filter actions.

## 2026-11-14 — simplified search row[​](#wc3y)

- Removed the Found since toolbar shortcuts and their handlers. The count follows the preset group; Reset and Columns stay together at the right edge. Search uses up to 50% of the toolbar width and takes a full row at window widths of 850 px or less.
- First found column date filtering remains available with the label Found since. Chrome verified responsive sizing and action alignment from 320 to 1800 px, stable widths with search/clear/Reset and presets, date filtering/reload and status autosave, including the Applied shortcut.

## 2026-11-14 — preset spacing[​](#3xj8)

- Added 4 px outer margin per side of the preset group, producing 12 px gaps to neighbouring controls on the same row. Chrome verified desktop gaps, unchanged 37 px height and no page overflow at 390/1280 px.

## 2026-11-13 — consistent outlines[​](#zs8e)

- Shared #cfdacf across neutral control outlines, count box borders/dividers, preset/export dividers, the table frame, header underline and column-filter popup. Internal table lines stay lighter.
- Headless Chrome verified border colours, 1 px table structural edges, unchanged internal separators, popup rendering and desktop/narrow layouts.

## 2026-11-13 — toolbar sizing[​](#uj7u)

- Matched toolbar controls to the 37 px search field, retained text sizes and added side padding to New, All and Reset. Adjusted Columns menu placement.
- Headless Chrome checks passed at desktop and narrow widths for dimensions, padding, overflow and filter actions; rendering inspected.

## 2026-11-13 — rejection after interview[​](#vc7c)

- Rejected position titles are regular, with bold titles and Interview -> Rejected for recorded interview rejections. Links and plain text follow the same rule.
- Added Rejected after Interview to the Status filter as a subgroup of the overall Rejected selection, using existing JSON history fields.
- Model and headless Chrome checks passed for older records, filtering/persistence, All/Reset, live updates and Undo.

## 2026-11-12 — Applied shortcut and count filters[​](#vy67)

- New and Shortlisted editors have an Applied shortcut using the existing status autosave, date and Undo flow.
- Count boxes trigger the corresponding quick filters with neutral backgrounds. The Urgent count filters flagged positions across all statuses; the toolbar retains four buttons.
- Headless Chrome verified filter parity, persistence, draft preservation, shortcut visibility, Undo, keyboard use and narrow layout. Existing view-model checks passed.

## 2026-11-12 — guide and launcher naming[​](#mm2f)

- Renamed the recipient guide to START_HERE.html and starters to Start (Windows).cmd and Start (Mac).command; updated documentation, release builder and release-test references without rebuilding the ZIP.
- Shortened everyday instructions, removed redundant prerequisites, and directed search changes back to the existing setup chat. Static guide/template/filename checks and release-script syntax checks passed; renamed-launcher execution and updated rendering remain untested.

## 2026-11-11 — recipient guide and search coverage[​](#k33n)

- Added a Before you start box to START_HERE.html with assistant/app, Gmail, CV and setup-time prerequisites. Removed the separate test-before-scheduling instruction; the guide now follows setup's scheduled-task test order.
- Documented the existing Excel/PDF controls, shared export language and optional report name. Added the agent-owned coverage fields, including dropped-role retention and LinkedIn access results, to SEARCH_WORKFLOW.md.
- Static checks passed for HTML IDs, copy targets, local links, script syntax and source/template parity. Headless Chrome failed to launch (exit -2147483645); visual and scheduled-task acceptance remain pending.

## 2026-11-11 — urgent row markers[​](#8bay)

- Ported ClaudeCodeLocal JobTracker commit 5b4596a. Urgent positions use the urgency symbol’s red for a 3 px left edge in collapsed and expanded rows, taking precedence over status edge colours.
- Headless Chrome verified New, Interview and Offer, clearing urgency, status dismissal, Undo and the In progress view.

## 2026-11-11 — selecting row text[​](#4zme)

- Dragging over linked or plain row text preserves selection for copying. Ordinary clicks still expand/collapse rows or open position links, and explicit buttons remain usable.
- Real drag gestures and row/link/action clicks passed in headless Chrome and Firefox. Chrome also verified keyboard expansion after selection.

## 2026-11-11 — In progress layout[​](#hv79)

- Added Applied on with date filtering. In progress hides Actions, shows Applied on and starts with newest applications first, with unknown dates last.
- Applied on, First found and Posted display dates as D MMM YYYY. Relative posting text is preserved.
- Leaving restores the prior columns and sort. Both layouts survive reload and server restart, including existing filter-only state.
- Targeted model/API checks and headless Chrome/Firefox checks passed for sorting, date edits, view switching, persistence, draft protection and narrow layout.

## 2026-11-10 — column filter shortcuts[​](#w9nf)

- Added a one-click × with a 25 px hit area, keyboard focus return and saved filter state.
- Made active highlights square and continuous. Aligned left-aligned headings with row cells and the clear glyph with capital letters.
- Capped Fit at 80 px, Actions at 114 px and Country at 124 px. Fit uses the shared 12 px left inset. Centered plus/minus controls in a 44 px column. Country pairs wrap, and text columns receive extra width.
- Headless Chrome and Firefox verified controls, sizing, alignment, resizing, hidden columns and draft preservation.

## 2026-11-10 — dismissal[​](#s5zz)

- Dismissing an urgent position clears its urgency in the same save. Undo restores both values. API and headless Chrome checks passed. Pushed [5464936](https://github.com/b-mishas/ApplicationTracker/commit/546493687d5a83a47688be5d916d049dd5219490).

## 2026-11-07 — Undo[​](#t7zs)

- Added one-step Undo for saved position edits and quick actions, using the existing revision and backup checks. Added a curved-arrow icon and one-second grey text feedback beside Undo with stable header geometry. Source and headless Chrome tests passed. Pushed [132ff2a](https://github.com/b-mishas/ApplicationTracker/commit/132ff2a112cda94a76d5812460ee3d4e3913ddbe).

## 2026-11-07 — overview and filters[​](#4zp3)

- Added the New count after Shortlisted. Headless Chrome verified that it updates when shortlisting and counts across table filters.
- Added the Applied preset for Applied, Interview and Offer, with a narrower search field when needed. Chrome verified filter persistence and responsive layout. Pushed both UI changes in [0c38cb9](https://github.com/b-mishas/ApplicationTracker/commit/0c38cb939440d0efd3315a19be93ad174b510db0).
- Removed the Active button and renamed Applied to In progress. The default and Reset views retain the original five-status selection. Pushed [a39b7ea](https://github.com/b-mishas/ApplicationTracker/commit/a39b7ea2f48fafde5638b3298d74063fc353cbb5).

## 2026-11-06 — Windows rehearsal follow-up[​](#h739)

- Aligned settings and workbook JSON input with the importer’s UTF-8 BOM support. Documented how to set and verify the import timezone in PowerShell when Git Bash drops it. Source tests passed, including 15 portable integration checks.
- Verified the release builder’s runtime stage in Git Bash with all four runtime archives and a locked Windows executable. The builder uses Windows tar and preserves a running checkout executable while selecting the pinned runtime for the archive. Windows follow-up committed in [85be9ae](https://github.com/b-mishas/ApplicationTracker/commit/85be9ae48f698f221965731c4430ab0e5665396e).

## 2026-11-05 to 2026-11-06 — tracker workflow and exports[​](#w9y5)

- Made groups and countries record-driven and dates local. Bundled country flags with UK mapped to GB. Kept automatic Fit and Group colours, with stable group assignments and an Oklab palette tested for the first eight colours. Added five ignored development positions.
- Added immediate status and outcome saving with draft preservation, separate interview/offer milestones, and dated export history. Added the New, Shortlisted, Active and All presets, persistent filters and the Urgent count. Applied uses gold-brown text, Interview uses green text and edge, Offer uses a green fill, gold accent and dollar badge, and Rejected uses grey text. Row edges share a 3 px width.
- Made Windows Start restart only its own tracker installation. Fixed Firefox's filter calendar jitter during status saves.
- Grouped Excel and PDF exports. Both share saved rows, localized titles and an optional name. PDF uses A4 landscape with repeating headers. Moved Settings to the far right and added the JSON export tooltip.
- Pushed tracker commit [`82dc7d3`](https://github.com/b-mishas/ApplicationTracker/commit/82dc7d3bb88c0b62da02609e4753c6c42bd6d0c4) to `main`. Source checks passed 57 importer cases, view-model, palette and API checks, and 14 portable integration checks. Headless Chrome verified the editor and exports, including a six-page landscape PDF. Headless Firefox verified calendar stability.

## 2026-11-05 — portable package and onboarding[​](#d6rb)

- Renamed the local and GitHub repositories to ApplicationTracker and kept the `JOBTRACKER_*` environment variables. Added bundled Windows/macOS runtimes, launchers, self-check, ExcelJS export and employer workbook tools, and a pristine-template ZIP builder and audit (`45f07a3`).
- Verified an earlier ZIP on Windows x64 from a clean extraction without global Node. Start and repeat launch, empty inventory, self-check, Excel download, Stop and privacy audit passed. Verified all four runtime hashes and macOS executable permissions.
- Committed agent setup, routine, templates and adjustable fit guidance (`a030d28`, `1fb3caa`, `4e13896`). Consolidated onboarding into `START_HERE.html` and added four copyable chatbot prompts.

## 2026-11-04 — standalone tracker[​](#w3kf)

- Created the separate JobTracker repository (`0f7ad2b`) with pristine agent, guide and profile templates. Used installation-relative data and initialization that preserves an existing inventory. Verified importer, view model, API saves and repeat initialization on Windows.
