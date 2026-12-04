# Application tracker

A local job tracker and daily search-agent package. The GitHub/source repository is named ApplicationTracker.

## Recipient

Download from the repository's [Releases](https://github.com/b-mishas/ApplicationTracker/releases/latest) page: Application-tracker-windows-x64.zip for Windows x64, Application-tracker-mac-apple-silicon.zip for a Mac with an Apple chip (M1 or newer), or Application-tracker-mac-intel.zip for an older Intel Mac. Extract it into the folder you want to keep and open START_HERE.html. Open the included `Start` file; the tracker opens in a browser and runs locally in the background. Node, flags and Excel support are included; no package installation is needed. Give your assistant this whole folder and follow agent/SETUP_PROMPT.md; it helps define your search profile after interviewing you; groups and countries are assigned in position JSON.

Runtime information lives in data/, settings/tracker.json, customized profile/, agent/PERSONAL_SETTINGS.md and agent/ROUTINE_PROMPT.filled.md. Back up those together. Release ZIPs contain none of these, so a newer ZIP can be extracted over the folder after Stop; Start then rebuilds the filled prompt. Do not share a customized installation as a distribution.

## Development

Use Node 22 or newer. From this repository root:

    npm ci --ignore-scripts
    node app/initialize.mjs
    npm test
    node app/launch.mjs

npm ci installs pinned dependencies for development; the final recipient ZIP already contains them. initialize creates missing settings and an empty inventory without overwriting existing files. launch starts a background server at http://127.0.0.1:8765 and opens the browser; both `Start` files reuse a running server. Bookmark its address. Use the `Restart` file after updates or the `Stop` file to shut it down. Settings → Start server at login offers opt-in per-user startup without opening a browser. Disable it before moving/deleting the installation; enable it again at the new location.

Settings → Advanced shows the current local address and an editable Local port. Save stages a port change for the next explicit Restart; the running server stays open. Occupied ports are rejected, including on Restart before stopping the current server. Update your bookmark after changing the address. The `Start` and `Restart` files offer a terminal prompt if the chosen port is occupied (Enter cancels without changing it).

For command-line use, run `node app/launch.mjs --port 8766` (or `--restart --port 8766` for a running tracker). The chosen port is saved in data/server-port.json and stays fixed. JOBTRACKER_PORT is also supported. Conflicts never silently select another port. Automatic startup uses a Windows Startup shortcut or a macOS LaunchAgent; it starts the tracker, independently of any scheduled AI search.

    node app/self-check.mjs

The self-check verifies installation, schema, inventory, temporary storage/backup, export round-trip and employer template. It returns zero on success and nonzero on failure. No tracker search/time configuration is required. Tests and probes never change actual job records.

## Build

    npm run build

The default build verifies pinned Node runtimes for Windows x64, macOS Intel and macOS Apple silicon, then produces dist/Application-tracker-windows-x64.zip, dist/Application-tracker-mac-intel.zip and dist/Application-tracker-mac-apple-silicon.zip, each with one runtime and a .sha256 checksum. The Windows ARM64 runtime remains pinned in scripts/runtime-manifest.json but is not built by default.

Use `node scripts/build-release.mjs --target TARGET` for one target. Short names are listed first; the existing names still work:

- `win-x64` (`windows-x64`)
- `win-arm64` (`windows-arm64`)
- `mac-x64` (`mac-intel`)
- `mac-arm64` (`mac-apple-silicon`)

Initial build needs internet and the system tar utility. The builder uses templates/ for agent, guide and profile files, never data/ or a customized profile. Runtime downloads are cached in .build-cache/; runtime/, dist/ and the cache stay outside Git. Refresh pristine templates deliberately when maintaining the source docs.

## Releasing

The version lives in one place, `version` in package.json; the build copies it with the commit and build time into `app/BUILD_INFO.json`, which the tracker and the diagnostics file show. The maintainer raises it once per published release, not per build:

1. Raise the version (`npm version 0.2.0 --no-git-tag-version` updates package.json and package-lock.json): the last number for fixes, the middle one for new features. Commit.
2. Build. The build refuses uncommitted changes in shipped files; `JOBTRACKER_ALLOW_DIRTY_BUILD=1` makes a test build marked `uncommitted`, which is never published.
3. Run `node scripts/test-release.mjs`.
4. `gh release create v0.2.0 dist/*.zip dist/*.sha256 --draft --title "Application tracker 0.2.0"`, check the draft on GitHub, then publish it. File names carry no version, so `releases/latest/download/<file>` links stay stable.

## Maintenance

Retain live-search rehearsal installations, reports and conversation logs in `rehearsal/runs/`, outside the disposable `.build-cache/`. See [rehearsal/README.md](rehearsal/README.md) for the layout and preservation rules. Run artifacts stay outside Git and release packages; automated tests remain under `app/`.

Read CLAUDE.md, HANDOFF_AGENT.md, HANDOFF_WRAPPER.md, [PLAN.md](PLAN.md), HISTORY.md and INTERFACE_FOR_TRACKER.md before changing the contract. Settings schema and commands are documented in app/SEARCH_WORKFLOW.md. See THIRD_PARTY_NOTICES.md for bundled software.

Windows verification and macOS acceptance are distinct. See the latest handoff for actual test results. The project does not upload data automatically. Repository commits/pushes are explicit developer actions.

Release audit: node scripts/audit-release.mjs ZIP_PATH checks an archive, including workbook XML. For private-source checks, pass --deny-terms PATH to an external JSON array of forbidden strings. The builder accepts JOBTRACKER_RELEASE_DENY_TERMS_FILE for the same check. Keep private markers outside the source repository. JOBTRACKER_BUILD_CACHE can select an existing official-runtime archive cache.
