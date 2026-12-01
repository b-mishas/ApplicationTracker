# Wrapper handoff

## Current sorting port — 2026-12-01T13:55:28.893Z — Codex

User requested port and commit of JobTracker 271ab9d87c6d277e342cc1f9edaf64b6f96c7121. main, starting HEAD f606e57, upstream origin/main; remote/CI unverified. app/app.js and view-model.mjs disable dismissal priority only in All and historical Statistics. Working/custom views and Applied stage grouping remain. Tests added to test-view-model.mjs; no stored-data or preferences migration.

Affected model, columns, Interviews, urgency and wrapper/API suites passed. Disposable Chrome at 1440/1000 CSS px checked all four Statistics views, both date/company sort directions, missing dates last, reload, Reset and Applied grouping. Screenshot inspected; no browser exceptions; fixtures/processes cleaned. Firefox/physical-device acceptance remains open. No live installation or ZIP changed.

Only this port's code, history entry and checkpoint are staged. Preserve pending release-documentation changes in this file, HANDOFF_AGENT.md, HISTORY.md, PLAN.md, README.md, ROADMAP.md and the setup roadmap, plus design/. Commit authorized; no push. No active operations; next action is user review after reload.

## Prior checkpoint

Updated 2026-12-01T13:07:41.995Z — Codex.

## Scope and checkout

Minimal setup diagnostic export improvements. main at b95490d, tracking origin/main, locally ahead four commits; remote/CI unverified. Untracked design/ and FROM_JOBTRACKER_2026-11-29.md untouched. Committed after Claude's review (full `npm test` exit 0); not pushed, dist not rebuilt.

## Implemented

app/diagnostics.mjs retains the existing command and bundle. It exports three allowlisted setup outcomes from the saved setup log; older logs produce null outcomes. The log timestamp identifies the observation time, so export does not imply fresh setup verification. A files section distinguishes missing, unreadable and readable inventory/setup logs. The CLI no longer requires jobs.json before exporting, allowing reports from early installation failures. No private setup-state loading, event history, session tracker or new helper.

app/test-diagnostics.mjs covers legacy logs, outcome filtering, malformed logs and an isolated CLI installation with no data directory or inventory. Setup prompt/template and workflow changes are described in HANDOFF_AGENT.md; HISTORY.md records the milestone.

Earlier release work remains: package metadata/dependencies live under app/ in releases; BUILD_INFO records the commit and dirty-build marker; source checkout layout remains unchanged. Prior packaging evidence is in HISTORY.md. Existing dist ZIPs have not been rebuilt for this change and should not be assumed current.

## Verification and next action

Diagnostics tests, template parity, all 19 setup-state behavioral scenarios and git diff --check passed. Claude reran the full suite (exit 0). No live recipient setup, physical Windows/Mac acceptance or new release audit. Next: rebuild, then package acceptance (PLAN 1[​](#5dwj)) and the recipient trial (PLAN 2[​](#7qwh)); rebuilding or publishing requires a user request. No active operations or known test failures.
