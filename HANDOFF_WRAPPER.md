# Wrapper handoff

Updated 2026-12-08T16:35:42.974Z — Claude, backup interval and pruning after Codex review.

## Scope and checkout

main at b6e1429 = origin/main (remote not rechecked this session). Tag v0.1.1 at b6e1429. Uncommitted, awaiting the user's yes to commit (no push): the backup change below, plus earlier uncommitted docs (HISTORY release entry, PLAN Path-to-shipping 1 pointing at the latest release, Codex's WRAPPER_PORTING.md §6 port-reporting rule) to fold into that commit. Untracked .agents/skills/rew/ and design/ belong to other work; preserve them.

## Backups (implemented, verified, uncommitted)

- app/store.mjs `commit()`: new `backupInterval` option; with it, a save backs up only when the newest automatic backup is at least 30 minutes old (format conversions always back up). Only the server's PATCH /api/jobs passes it; imports, deletes, migrations and self-check always back up.
- `pruneBackups()` runs after a successful save that made a backup: keeps the newest 20 automatic backups (`jobs-`, `jobs-import-`, `jobs-delete-` + 13-digit ms + 6 hex), the newest per UTC day within 30 days and the new backup; never touches named backups or future-dated names; failed deletes ignored.
- app/server.mjs (one option), app/test-backups.mjs (new, added to `npm test`), app/README.md (Backups section), INTERFACE_FOR_TRACKER.md, HISTORY.md.
- Verified: test-backups.mjs and full `npm test` pass. Not run: scripts/test-release.mjs (no packaging change).
- Update effect: on existing installations the first backed-up save after updating prunes old `jobs-*` backups (dev checkout: 573 → 25); `before-interview-rounds-*` survives. No data format change; older code still reads the data. No release-note mention needed (users don't open the backup folder).
- Not covered: settings/backups, profile/backups, agent/backups (separate writers, small).

## Release

v0.1.1 published 2026-12-04 (Windows x64, Mac Intel, Mac Apple silicon ZIPs with .sha256), built from b6e1429. Not tested: real Mac, an actual v0.1.0 user installation, an external user.

## Codex review (resolved)

- Fixed: a conversion performed by an ordinary save or import (plan.needed with a jobs/jobs-import/jobs-delete tag) now writes a protected before-inventory-upgrade-* backup, so later pruning cannot remove the pre-upgrade copy; dedicated migration tags (before-interview-rounds) keep their names. Test covers survival through later pruning.
- Fixed: autoBackups counts only regular files, so a directory with a backup name neither suppresses a backup nor is deleted; failed-delete test now uses a commit-level removeBackup seam.
- Not adopted, by user decision: mentioning the retention change in release notes.
- Verified: app/test-backups.mjs (9 groups) and full npm test pass after the fixes.

## Next action

Commit when the user says so (user said not yet; no push). Then PLAN Path to shipping 1[​](#7qwh): Windows trial with an external user. Further update work: PLAN Later 14–16[​](#js69)[​](#8gtk)[​](#pmq5). No active operations.
