# Wrapper handoff

Updated 2026-11-28T17:58:13.548Z — Codex.

## Scope and checkout

User authorized ports of JobTracker 6baec4d16f086db42da0515f4da44f314de5591c and 0e003d740dcbac466f769453670f642ffccd3840 as two commits. Destination main; first port committed as 2ec8d92. This checkpoint accompanies the urgency commit. Starting HEAD and locally recorded origin/main were 3d04a8d; no fetch/push. Remote/CI unverified. Preserve the separate HANDOFF_AGENT.md edit and untracked design/.

## Completed ports

Responsive column shrinking/minimums, compact labels, exact pixels/gutter and sidebar caching already existed because the source port derives from our c00e12d. Added missing table frame batching, unchanged-width write avoidance and sidebar-count/visibility/font notifications; app/test-responsive-layout.mjs covers the scheduler. Retained our rail, pinning/manual density and portable paths/settings/exports; no source metadata copied.

Urgent now means flagged Shortlisted only, hidden at zero; sidebar cache tracks visibility. Exact old named Urgent views upgrade while preserving custom filters, search and layouts. Entering Applied clears urgency through shared status logic and full Edit, overriding a simultaneous checkbox. Same-stage edits preserve flags; Undo restores previous values. Nine preset hints and three rail hints match. Added urgency regressions and docs; no new fields, importer change, bulk reset or migration. Source SHAs/omissions are in HISTORY.md.

## Verification and next action

Affected scheduler/cache, columns, model, urgency/Interviews, editor UI/full editor and wrapper/API suites passed. Disposable Chrome at 580–1800 px and emulated scale 1.25 checked labels, pinned/full navigation, saved keyboard widths and drafts. Urgency browser checks covered saved-view reload with search/manual width, counts/filter/hiding, normal/full Edit applying, conflicting checkbox, Undo and hints. Screenshots inspected; no browser exceptions. Test fixtures/server/browser removed. Firefox, physical scaled-display jitter, touch and recipient acceptance remain untested.

Earlier starter rename/guide is committed in 7bb16e6; dist predates it. Mac/downloaded-Windows acceptance and release audit remain open. Installed optional-source-type prompt regeneration remains separate. No live inventory/settings, running installation or ZIP changed. No active operations. Finish the second authorized commit, then user review; push/build require separate requests.
