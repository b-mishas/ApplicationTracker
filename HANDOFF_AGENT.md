# Agent handoff

Updated 2026-12-04T21:21:03.020Z — Codex review of Claude's routine-prompt fixes; no further findings in the reviewed scope.

## Scope and checkout

main at c5786d0, upstream origin/main; remote/CI unverified. Agent changes are uncommitted. Packaging, release test and update plan: [HANDOFF_WRAPPER.md](HANDOFF_WRAPPER.md). Preserve .agents/skills/rew/ and design/.

## Routine prompt split

- Personal Part A lives in agent/PERSONAL_SETTINGS.md (gitignored, never shipped). app/routine-prompt.mjs builds agent/ROUTINE_PROMPT.filled.md from it plus Part B of the shipped ROUTINE_PROMPT.md; Start, setup step 9 and CUSTOMIZE edits run it. Scheduled task prompt unchanged.
- v0.1.0 installs migrate byte-exactly from the filled prompt, so personalSettings fingerprints and approvals stay valid (release test).
- Safeguards: Part A must have its heading, a settings line, no Part B and no unfilled `{{...}}` values, or nothing is written. PERSONAL_SETTINGS.md is authoritative; agent/.routine-prompt-sync.json holds last-build hashes. A filled-only edit is adopted with a backup; a two-sided edit is refused until `--use-personal`. Replaced files the script did not produce, and the previous filled prompt whenever Part A changes, go to agent/backups/. No timestamps used.
- SETUP_PROMPT steps 1 and 9 and CUSTOMIZE changed identically in agent/ and templates/agent/; test-templates passes.

## Verification

Codex reran test-routine-prompt.mjs and test-templates.mjs: passed. Independent disposable probes confirmed placeholder rejection without any file changes for canonical, migrated and adopted Part A, plus byte-exact last-good backup. No runtime edits needed. Claude previously reported full npm test and Windows release-test passing; Codex did not repeat those or create/modify builds. No live prompts, tasks or profiles touched.

## Other pending work and next action

The untracked rew review skill remains separate; menu discovery and live invocation unverified. A future updater must pause scheduled and import writers and detect active runs explicitly (PLAN Later 15[​](#8gtk)); run-completion.json is not an activity signal. Next: user-authorized commit; review complete. No active operations.
