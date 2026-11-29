# Wrapper handoff

Updated 2026-11-29T18:31:19.125Z — Codex.

## Scope and checkout

Port JobTracker 2fb9b404486a6ff036551eeb95f25449903fb734 and commit here, as requested. Destination main; pre-commit HEAD 27cf627, upstream origin/main. Remote/CI not checked; no push requested. Preserve existing agent work in HANDOFF_AGENT.md, HISTORY.md, INTERFACE_FOR_TRACKER.md, routine/templates, capture-check/tests, orchestration history and Gmail guides, plus untracked FROM_JOBTRACKER_2026-11-29.md and design/. Only this port's HISTORY entry is staged.

## Implemented

Applied (internal In progress) and Interviews now omit Actions in shared defaults; Reset uses those defaults. Columns can still enable Actions. Preset-default version 4 upgrades only exact former default selections, leaving custom columns, widths, ordering and sorting unchanged. Later explicit Actions selections survive reload. No inventory/schema change or live migration. Changed app/column-layout.mjs, its focused tests and app/README.md, with this checkpoint and the scoped history entry. Source handoff/personal settings were not copied.

Earlier responsive batching, compact labels, collapsible rail/pinning/manual density and Shortlisted urgency rules remain intact. Prior starter rename/guide and source-link types are committed; dist remains older. Mac/downloaded-Windows acceptance, release audit and installed optional-source-type prompt regeneration remain separate.

## Verification and next action

Column-layout, Interviews, urgency, view-model, responsive scheduler and wrapper/API checks passed. Disposable Chrome at 1440/1000 CSS px, emulated scale 1.25, checked preset defaults, explicit Actions and reload, Reset, unchanged Shortlisted defaults and old v3 active-view upgrade preserving search and a manual Company width. Screenshot inspected; no browser exceptions. The initial browser harness checked the old document too early after reload; corrected navigation waiting passed. Test processes and fixture directory cleaned. Firefox, physical devices and recipient acceptance remain untested.

No live inventory/settings, running installation or ZIP changed. No active operations. Finish the authorized scoped commit; next action is user review after page reload. Push/build need separate requests.
