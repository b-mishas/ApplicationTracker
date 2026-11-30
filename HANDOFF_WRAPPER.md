# Wrapper handoff

Updated 2026-11-30T18:38:00Z — Claude.

## Scope and checkout

Tidy the release package root and build the packages, as the user requested. main, tracking origin/main; pushed up to 10cc2c7, the packaging commit after it not pushed; remote/CI not checked. Untracked FROM_JOBTRACKER_2026-11-29.md and design/ left alone. JobTracker only read.

## Implemented

- **Package root:** the release now places package.json, package-lock.json, THIRD_PARTY_NOTICES.md, BUILD_INFO.json, RUNTIME_CHECKSUMS.json and node_modules/ under app/. The root holds START_HERE.html, the three platform starters and the folders agent, app, data, guides, profile, runtime and settings. The source checkout keeps its layout (npm and the tests need root package.json).
- app/server.mjs (version, build time, flag icons) and app/diagnostics.mjs read those files from app/ first, then one level up, so both layouts work. Node resolves modules from app/node_modules for app/*.mjs.
- scripts/build-release.mjs writes the new layout; scripts/test-release.mjs reads package files from app/, maps them to their source for the stale-file check and asserts that only START_HERE and the starters sit at the root.
- **Release identity:** build-release.mjs writes the commit to app/BUILD_INFO.json and refuses uncommitted changes in shipped files unless JOBTRACKER_ALLOW_DIRTY_BUILD=1, which marks the build `uncommitted`; test-release checks the commit and warns on such builds; diagnostics report commit and uncommitted. README "Releasing" documents raising the version (package.json, once per published release) and publishing with gh release. dist/ currently holds a marked test build: rebuild after committing.
- Earlier wrapper work (column presets, responsive layout, urgency) is unchanged.

## Verification

Full `npm test` exit 0. `node scripts/build-release.mjs` built Windows x64, Mac Intel and Mac Apple Silicon; all three audits ok (no private markers or developer instructions). `node scripts/test-release.mjs` passed: checksums, current app files, one runtime per ZIP, platform starters, Mac permissions, and a clean Windows extraction in a path with spaces and & that starts and stops without global Node, shows an empty inventory, passes self-check and downloads Excel. Real Mac, downloaded-Windows (SmartScreen) and recipient acceptance remain untested.

## Next action

Test the ZIPs in dist/ on Windows and a real Mac (PLAN 1[​](#5dwj)): first-launch approvals, Start/Restart/Stop, login startup, sample import, workbook helper, Excel, PDF and the guide in a browser. Then the recipient trial (PLAN 2[​](#7qwh)). Publishing needs a separate request.

No active operations.
