# Customization rules

The agent has three layers. Only the first two are personal.

| Layer | File | Who changes it | When |
|---|---|---|---|
| 1. Profile (what to look for) | `profile/candidate_profile.md` | You, in plain words, or the assistant on your request | Any time your search changes |
| 2. Employers | `profile/companies.xlsx` | You or the assistant | Add/remove employers, change priority |
| 3. Personal settings | `agent/PERSONAL_SETTINGS.md` (Part A), built into `agent/ROUTINE_PROMPT.filled.md` by `node app/routine-prompt.mjs` | Setup assistant | Once at setup; again if folder, label, time zone or language change |
| Fixed core | `agent/ROUTINE_PROMPT.md`, **Part B** | Nobody (package maintainer only) | Never during customization |
| Tracker | `app/`, `data/` | Nobody (the tracker manages itself) | Only via the tracker's documented settings |

## What stays identical (Part B)
Safety rules (no applying, no messages, no sign-in, Gmail read-only), work order and completion checklist, subagent and ledger rules, Gmail checkpointing, how postings are read, verification states (Reviewed / Title only / Open / Closed / Unverified), the fixed fit frame (whole numbers 1–5, 5 best, 3 or higher = relevant; shown as Perfect fit, Good fit, Possible fit, Weak fit and Marginal fit), the work-authorization check, deadline handling, duplicate rules, batch and import procedure, coverage checkpoint format and the summary format. These rules keep the agent compatible with the tracker. Changing them breaks imports or makes results unreliable.

## What must be rewritten for each person
- Part A: name, one-line description, folder path, Gmail label, time zone, summary language.
- Profile §1–§10: everything. Pay most attention to §2 (role families and levels), §4 (countries), §6 (confirmed gaps and what is bridgeable) and §8 (fit scale and calibration examples) — these decide the fit ratings.
- Employer list: your own employers with priorities (setup starts with about 10–15 and can add more).
- Tracker settings contain only Excel export language. Search groups/geography belong in the profile, not a second tracker list. Dates use local computer time; hosted imports use process TZ matching Part A.

## Where each profile section is used by the routine
| Profile section | Routine step (Part B) | Effect if wrong or empty |
|---|---|---|
| §2 Role families, titles, keywords | 3 Scope, 5 Portals; group of each record | Wrong roles found or missed |
| §3 Seniority | 3 Scope, seniority field | Junior/too-senior roles reported or dropped |
| §1 Work authorization, §4 Geography | 3 Scope, countries field | Ineligible locations reported, or sponsorship roles dropped |
| §5 Strengths, §6 Gaps, §8 Fit scale and calibration | 6 Fit rating | Fit ratings too high or too low |
| §7 Mismatch signals | 3 Scope (drop without review) | Noise, or good roles dropped |
| §9 Special rules and exclusions | 3 Scope | Old roles reported again; an unscoped "always/never" rule adds unrelated jobs |
| §10 Sources, rotation, schedule | 2 Work order, 4 Gmail, 5 Sources | Sources never checked or browsed against your wish |

## What may be adjusted, but only in the profile
- The wording of each fit level and the bridgeable-gap rule (§8), within the fixed frame.
- Employer schedule (default A every 3 days, B every 7, C every 14; at most 20 employers per run).
- Frequency and day of the coverage-gap searches (default weekly on Monday).
- Portal list and weekday rotation.
- Mismatch signals, special rules and special exclusions (§9).
- Which sources are "alerts only" (never browsed directly).

## Rules for the assistant doing the customization
1. Edit only the profile, the employer list, Part A and documented tracker settings.
2. Copy Part B verbatim. Do not shorten, translate or "improve" it.
3. Never invent experience, skills or dates; mark anything unverified.
4. Assign group names consistently with the profile and use country codes accepted by app/batch.schema.json and app/countries.json (UK is accepted for GB). Do not create tracker group/country/time settings. On a hosted import, process TZ must match Part A.
5. Keep the profile in plain language; the agent rereads it every run.
6. Whenever §8 or the strengths/gaps change, show the current fit scale first, then re-test it against the calibration examples as in setup step 4.
7. Standing rules go into the profile (§9), never into coverage.json or a chat. Every "always" or "never" rule names the roles it covers (for example "roles in my role families", not "any role in my city").
8. Do not add budgets or targets ("about 20 postings", "if time allows") anywhere; the agent treats them as permission to stop early.
9. The scheduled task's prompt is only the line `node app/setup-state.mjs task-prompt` prints, so changes to `agent/ROUTINE_PROMPT.filled.md` need no task update. Change Part A only in `agent/PERSONAL_SETTINGS.md`, then run `node app/routine-prompt.mjs` from ROOT (Start also runs it). A task that still holds the whole filled prompt gets that line instead.

## Changing things later — prompts that work
Open a conversation with access to the job-search folder and send, for example:
- "Read `agent/CUSTOMIZE.md`. Add the role family '…' with levels '…' to my profile. Use that family consistently in future position JSON. Show me the change first."
- "Read `agent/CUSTOMIZE.md`. Add these employers to `profile/companies.xlsx` with priority B: … Verify each website."
- "Read `agent/CUSTOMIZE.md`. In my profile, treat '…' as a bridgeable gap from now on, and add this posting as a calibration example with fit 4: …"
- "Read `agent/CUSTOMIZE.md`. Show me my current fit definitions, then re-calibrate them with these postings and my own ratings: …"
- "Read `agent/CUSTOMIZE.md`. My scheduled job search should run at 07:00 instead. Change only the schedule."
- "Read the last job-search summary and tell me why '…' got fit 2. If the profile caused it, propose a profile change."

## Updating to a newer package version
Stop the tracker, extract the new release ZIP over the job-search folder and start the tracker again. The ZIP holds no files from `profile/`, `data/` or `settings/` and no `agent/PERSONAL_SETTINGS.md`, so it cannot overwrite them. Start rebuilds `agent/ROUTINE_PROMPT.filled.md` from your Part A and the new Part B; installations set up before `PERSONAL_SETTINGS.md` existed get it from their filled prompt on the first Start. The scheduled task holds only a one-line prompt that reads the filled file, so it needs no change.

## Resumable setup and later reconfiguration

Follow app/SETUP_WORKFLOW.md before modifying an installation with setup state. Pause identified schedules with authorization, wait for active searches to finish, and enter editing phase before live changes; a per-file atomic write cannot protect a multi-file configuration. The helper guard blocks new runs during editing. Never infer that a legacy task has the guard installed.

Save user approvals against topic fingerprints; routine Last checked/Careers page updates do not invalidate employer choices. Revisit only affected approvals and dependent calibration. After eligibility/source or §7/§9 listing-filter changes, review the look-back and use the explicit scope reset while searches are stopped. Strengths/gaps alone need calibration, not replay. Employer-only changes replay only the affected employers; the retry list keeps other sources' pending work. Rebuild the filled prompt from current Part B, reconcile the existing task, and approve the assembled configuration before activation. No blanket replacement or duplicate task on resume.

Historical calibration-only examples stay in profile §8 and reading evidence, outside the actionable ledger. Standing optional-access limitations must also be in profile §10. For accepted lack of direct LinkedIn reading use `LinkedIn direct reading: disabled; employer fallback only`; preserve alert extraction and employer lookup. Temporary errors do not authorize this rule. Gmail remains required.

When setting up or changing profile §10 portal/gap-search membership, reconcile the exact approved list with setup-reset.mjs --active-portals as documented in app/SETUP_WORKFLOW.md. This is an attended full replay, not a routine edit or an automatic interpretation of profile prose.
