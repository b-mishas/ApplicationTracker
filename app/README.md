# Application tracker — tracker and agent tools

The visible tracker is Application tracker. The importer command and JSON fields keep the original integration contract.

Open the Application Tracker file in the parent folder. It initializes missing folders, starts a local server and opens the browser. Use the same starter again to reopen it. Settings are available in the page header. For first-launch troubleshooting, read ../START_HERE.html and data/logs/server.log.

From the installation root:

    node app/self-check.mjs

Node here means an available compatible Node executable. The Windows x64 release includes runtime/win-x64/node.exe; the Mac Intel release includes runtime/darwin-x64/node and the Mac Apple silicon release runtime/darwin-arm64/node. Quote paths containing spaces. Linux agent environments need their own Linux Node; host executables cannot run there. No private Codex/Claude runtime, Python or package installation is needed.

See SEARCH_WORKFLOW.md for exact settings, import, employer-workbook and export commands. Settings contains only Excel export language. Groups/countries come from position JSON and dates use local computer time. No tracker search configuration is required before importing. The old --require-configured self-check option is accepted as a compatibility alias.

Table scrolling keeps one semantic table with its header outside the vertically scrolling body. Header and rows share column widths; horizontal scrolling stays synchronized in both directions. The header border covers the reserved scrollbar gutter, including with no results. Manual column settings and unsaved editor drafts are preserved; Country flag/code pairs wrap within narrow cells. Reload the page for frontend changes; no schema migration or server restart is needed for this layout change. Regression check: node app/test-table-scroll.mjs.

Drag a column heading label to reorder columns; the expand column stays first. Alternatively, focus a heading and press Alt+Left/Right. Column order, visibility and sorting are saved in data/view-state.json; each named preset remembers its own column visibility, order, widths and sorting. Moving columns preserves unsaved expanded-row edits.

Drag a heading’s right edge to resize its column. Double-click the edge to restore automatic sizing. For keyboard use, focus the edge handle: Left/Right changes width by 10 px (Shift: 50 px), Home restores automatic sizing, and Escape cancels an ongoing drag. Widths save with the view layout, remain attached to moved/hidden columns and preserve unsaved expanded-row edits. Untouched columns share spare space; manually sized columns keep their width.

Preset defaults: All positions uses the standard nine columns. New adds First found; Shortlisted and Urgent add Posted at the end. Applied and Interviews hide Actions by default and add Applied on at the end; Interviews also adds Last interview. Applications sent replaces Actions with Applied on. Actions remains available through Columns. Exact former default selections upgrade once; custom selections and later choices stay unchanged. Interview invites and Offers received also add Last interview after Applied on. Last interview reads the last round with a known date. Statistics count positions rather than individual rounds; explicit clears suppress legacy fallback. It supports date filtering and sorting. Older shared layouts are retained for custom filter combinations; named presets initially use these defaults.

Urgent shows flagged Shortlisted positions only and hides when none remain. Moving to Applied clears urgency, including a checked Urgent field in full Edit; Undo restores the previous flag. Older saved Urgent views upgrade to this rule while custom filter combinations remain unchanged.

## Correct an entry

Expand a position and choose **Edit**. Row fields and the three detail columns form one draft: correct vacancy details, assessment, countries, dates and source links, then **Save** or **Cancel**. Group accepts your own text. Additional fields are collapsed; IDs, import timestamps and historical status records remain read-only. Source evidence filenames are hidden and preserved. **Primary** chooses the title's link; unfamiliar changed URLs require a Link type choice.

Normal-view Status actions still save immediately. In full Edit mode, status and date changes wait for Save with the rest of the draft. Undo restores that whole saved edit. Enter saves from text controls, Shift+Enter adds a newline, and Escape cancels; buttons/selects retain their normal Enter behavior. A stale save keeps the draft visible with an error.

These corrections use the existing inventory format. Later discovery refreshes can update assessment and vacancy fields under the existing merge rules; this feature does not lock manual corrections against future imports. Restart the server and reload the page after installing this update.

## Smaller windows

Automatic columns shrink before horizontal scrolling begins, with whole-pixel allocation and a stable scrollbar gutter to avoid fractional-width flicker on scaled displays; manually resized columns keep their chosen width. Widening the window restores the automatic sizing without changing saved layouts. Table resize requests are batched once per animation frame and unchanged widths are left alone, preserving open drafts and avoiding redundant layout writes. At 1600 px and below, spacing tightens and Statistics labels shorten to All, Sent, Invites and Offers, with full-title hover hints over the entire preset button, including its count. Drag the navigation panel’s right edge left for short labels or right for full titles. Double-click toggles short/full labels. Left/Right selects short/full labels; Home restores automatic mode. The label mode is remembered in this browser, separately from column preferences. Narrowing the window below 1600 px releases a manual full-label choice back to automatic sizing, so labels shorten before the panel collapses.

At 1150 px and below, navigation becomes a 44 px rail showing New, List (Shortlisted) and Applied counts, plus a reserved 10 px spacer (54 px total). The three-dot control is hidden and disabled while collapsed, and returns when navigation opens. Hovering the outlined rail opens it over the results; hovering the three-dot strip alone does not. Keyboard focus also opens it; clicking the rail pins/unpins it. Pinning reserves navigation space. Below 1600 px, full labels use space the table can spare and then wrap inside the reserved panel width. Pinned navigation never covers entries; only temporary unpinned hover/focus expansion overlays results. The 10 px three-dot strip follows the separator and ends directly at the results, with no CSS gap. Escape unpins and closes it. Pin state lasts for the current page session. Very narrow screens or wide custom columns can still require table scrolling; no columns are automatically hidden.

The rail leaves 24 px between the menu symbol and New. Its Applied count matches the sidebar Applied view: Applied, Interview and Offer positions. Counts refresh after saved edits.

## Interview rounds and inventory upgrades

Interview progress uses saved inventory schemaVersion 2: interviews is an ordered array of {date: "YYYY-MM-DD", notes: ""}, with up to eight rounds. A blank date means unknown. The latest round has outcome shortcuts and → Interview N; previous rounds show interview notes. A gray cross removes only the last round, never Interview 1. Normal-view add/remove/outcome actions save immediately with Undo; full Edit stages until Save/Cancel. Date/note edits use Save changes. Last interview uses the last known round date. Interview notes stay separate from general Notes, do not overwrite manual status wording and never enter Excel/PDF exports.

On the first launch after updating, server startup reserves the requested local port, then checks the inventory version before serving tracker/data requests. An occupied port leaves the database unchanged; requests received during checking return a temporary 503 response. Version 1 converts to version 2; later launches validate but do not remigrate. Existing scalar interviewDate becomes one round (including an intentional blank); older history provides only the existing fallback, not invented earlier rounds. IDs, status/history, unrelated metadata, general notes, manual text and dates are preserved. Settings and discovery batches retain their independent version 1 contracts; installed search prompts need no refresh for this feature. Successful legacy CLI inventory writes use the same mandatory conversion, staged readback/preservation checks, backup and migration audit as startup. Validation-only and dry-run imports do not convert the file.

The migration writes a separate temporary file, flushes it, reads and validates it, and checks preserved fields, position counts and application-history behavior. It creates a byte-exact backups/before-interview-rounds-*.json backup and a reports/inventory-migration-*.json audit before atomically replacing jobs.json. It never deletes jobs.json first. Failed validation or replacement leaves the original intact; a retained audit describes an attempt, not proof the replacement completed. Declared known field types are validated against the applicable inventory schema. Newer unsupported schema versions, explicit null/invalid version markers and malformed/inconsistent inventories stop startup without changing the database. Missing legacy markers remain readable. The v1 reader retains the released editor's 200-character group limit despite its schema's earlier 100-character declaration; the v2 schema now matches the editor. Full development tests are run by maintainers, not on the recipient's computer at startup.

To preview manually from the installation root:

    node app/migrate-interviews.mjs --root "PATH/TO/DATA"

This reads and reports the proposed conversion without writing. For an explicit manual apply, stop all inventory writers and run:

    node app/migrate-interviews.mjs --root "PATH/TO/DATA" --apply --expected-revision SHA_FROM_PREVIEW

--apply enables writing; --expected-revision checks that the database still matches the preview. The returned report identifies the backup and audit paths. Automatic startup uses the same revision and lock checks.

When updating an installation, stop the tracker and any scheduled/import writers before replacing program files. Release ZIPs ship no data/, settings/ or profile/ files (the blank profile is in app/templates/profile, and initialize.mjs creates any missing user file without overwriting), so extracting a newer ZIP over the installation keeps the inventory, settings, profile, CVs and agent/ROUTINE_PROMPT.filled.md. scripts/test-release.mjs checks this. Restart the tracker to load updated server code. Downgrading code alone is not supported after conversion: stop writers, retain subsequent edits separately, and restore the exact pre-upgrade backup together with its matching previous code. The upgrade test verifies that backup against the frozen v0.1.0 schema/model. No live conversion is performed by development tests.

## Backups

Every jobs.json write goes through the shared storage transaction, which copies the previous file to data/backups/ before replacing it. Imports (jobs-import-*), deletions (jobs-delete-*) and migrations (before-*) always make a backup; ordinary tracker saves (jobs-*) make one only when the newest automatic backup is at least 30 minutes old, so a burst of edits leaves one copy of the state before it. Format conversions always back up; when an ordinary save or import performs the conversion, its pre-upgrade copy is named before-inventory-upgrade-* so pruning keeps it. After a successful save that made a backup, automatic backups (jobs-, jobs-import-, jobs-delete- names) are pruned to the newest 20 plus the newest per UTC day within the last 30 days; the new backup is always kept. Ages come from the timestamp in the file name; future-dated names are ignored and never pruned, so a clock change cannot switch backups off. Named backups such as before-interview-rounds-* and before-inventory-upgrade-*, and any other file in the folder are never pruned. A failed deletion is ignored and does not fail the save. To restore, stop the tracker and all writers, then copy the chosen backup over data/jobs.json.
