# Notes for coding agents

This file is for AI coding agents working on histeclipse. The developer rules in [CONTRIBUTING.md](CONTRIBUTING.md) apply to you too: run what CI runs before you push, keep pull requests small, and bring tests with the change.

## Designing for exploration

**Keep people immersed, preserve their sense of place, and let curiosity drive the navigation.**

For UX work, follow the [experience baseline](docs/experience.md) and the
[Earth-to-family-tree journey](docs/navigation.md#guiding-principle). Check the affected journey
on a phone, including the way in and back. Report what changed for the reader and any loss of
space or context. Reuse the existing checks. Keep the baseline review local and out of CI.

## Storage plan for new sessions

**Before a new data import, recommend a destination for each part.** Follow the [placement and cost guide](docs/scientific-providers.md#choosing-where-data-lives). If the user has not named or approved the destination, ask once and wait for confirmation before importing or publishing. Include the expected size, monthly traffic, rights and fallback. Respect a choice already made.

Keep navigation, common numbers, indexes and fallback maps in `serroba/histeclipse` behind Cloudflare. Fetch optional detail on demand from GitHub Pages in `serroba/histeclipse-earth` or `serroba/histeclipse-universe`. Keep raw inputs in the archive. Never enable paid services or overages without explicit approval and a spending limit.

Start with [#1996](https://github.com/serroba/histeclipse/issues/1996) and the [Earth handoff](docs/scientific-providers.md#earth-handoff). Check the current pins in `src/data/scientificProviders.json` and the latest successful Deploy size before planning a change.

- **Already external** — [histeclipse-earth](https://github.com/serroba/histeclipse-earth) serves NOAA ENSO monthly maps and both IAP current depths. Keep only their headers in `public/data`. Earth also serves [level 4 relief](docs/scientific-providers.md#terrain). Keep the grid and complete levels 2 and 3 in `public/textures/relief-tiles/`. It serves the sharpest [close-up ground](docs/scientific-providers.md#close-up-ground), public domain: keep its grid and level 4 in `public/textures/earth-tiles/`. Generate updates outside `public/`. Its [gas flares](docs/scientific-providers.md#updating-gas-flares) are for non-commercial use only. Its [oil and gas wells](docs/scientific-providers.md#updating-oil-and-gas-wells) are CC BY 4.0. Its [mined land and mines' outlines](docs/scientific-providers.md#updating-mined-land) are CC BY-SA 4.0: share what is made from them alike. Its [dams](docs/scientific-providers.md#updating-dams) and [night lights](docs/scientific-providers.md#updating-night-lights) are CC BY 4.0. Its [fertiliser maps](docs/scientific-providers.md#updating-fertiliser) are CC BY 3.0. Its [built-up land](docs/scientific-providers.md#updating-built-up-land) is CC BY 4.0. Its [groundwater](docs/scientific-providers.md#updating-groundwater) and [heat and work](docs/scientific-providers.md#updating-heat-and-work) are CC BY 4.0. Its [land water](docs/scientific-providers.md#updating-land-water), [haze](docs/scientific-providers.md#updating-haze) and [ozone layer](docs/scientific-providers.md#updating-ozone) are CC BY 4.0. Its [forest loss](docs/scientific-providers.md#updating-forest-loss) is CC BY 4.0: give no areas from it. Its [farmland](docs/scientific-providers.md#updating-farmland) is CC BY 3.0. Its [ocean acidity](docs/scientific-providers.md#updating-ocean-acidity) is CC0. Its [simulated Moon-forming impact](docs/scientific-providers.md#updating-the-moon-forming-impact) is our own run. Keep Universe separate. Universe also serves the layers [3D close-ups](docs/scientific-providers.md#updating-close-ups) are built from. It serves the [stars from Gaia](docs/scientific-providers.md#updating-gaias-stars) too, CC BY-NC 3.0 IGO: non-commercial use only. So are Gaia's motions in its [stars of Omega Centauri](docs/scientific-providers.md#updating-omega-centauris-stars), otherwise CC BY 4.0.
- **Energy balances** — Earth serves [optional country breakdowns](docs/scientific-providers.md#updating-energy-balances) and national biomass with UNdata and UNSD credit, as well as US history, Swedish balances and per-person rates. Load detail only when requested. Keep the map, [world history](docs/energy-history.md), matching populations, electricity generation and FAO wood fuel estimates in the viewer. Keep the CC BY-SA 3.0 production download separate. Retain CC BY-SA 4.0 on the 1900 and 1950 estimates.
- **Moon landings** — Universe serves [Apollo photographs and overlays](docs/scientific-providers.md#apollo-landing-sites) on request. Preserve NASA/GSFC/Intuitive Machines credit and the educational-use restriction, and NASA / Alan Bean on the surface photograph. Keep explanations and original links in the viewer.
- **Mekong Delta** — Earth serves the optional [30 m close-up](docs/scientific-providers.md#mekong-delta). Keep six hypothetical levels separate from dated projections. Elevation derivatives are CC BY-NC-SA 4.0. Keep both WorldDEM-30 notices for the water mask.
- **Hold temperature** — IAP v4.2 anomaly files, deep maps and the ENSO equatorial section remain local. The currents licence does not cover them. Read the [rights review](docs/scientific-providers.md#iap-redistribution-review) before publishing any copies.
- **Next** — [#1900](https://github.com/serroba/histeclipse/issues/1900) tracks Earth usage and rights. Keep frequently used ancient Earth maps local. Check growth by site under #1996. Check [#1901](https://github.com/serroba/histeclipse/issues/1901) before collection imports.
- Publish and verify Earth first. Then update viewer pins, fixtures, catalogue and tests. Preserve old releases. Keep the existing Cloudflare path for the same host. Compare the live header to the deployed commit before changing it.
- Update both repositories' agent guides, the publishing guide and epic when this plan changes. Record actual deployed bytes, not just the source directory sizes.

## Before adding data or images

Read [the publishing guide](docs/scientific-providers.md#choosing-where-data-lives) and [#1996](https://github.com/serroba/histeclipse/issues/1996). Check the [automatic PR storage report](docs/scientific-providers.md#reading-the-pr-storage-report) in the **Visual comparison** run summary. Explain significant growth and remaining capacity in the PR. The viewer warns above 700 MB and fails above 800 MB. Check both provider reports in their **Verify and publish** summaries. Keep the formatter and tests aligned in all three projects. Never raise a cap to make a PR pass. Review additions over 10 MB and growing collections for independent publication before committing binaries. Keep raw inputs in the archive and ordinary Earth startup independent of remote providers.

**Before expanding traffic**, check [Bandwidth](https://github.com/serroba/histeclipse/actions/workflows/bandwidth.yml) and the [30-day review](docs/scientific-providers.md#bandwidth-monitoring). Report measured bytes, missing coverage and forecast per site. Keep ordinary startup free of provider requests. Investigate failed samples or projected usage at 75 GB before increasing traffic. Cloudflare sees the viewer only. Recheck the monitor after changing pins or loading behavior.

Run `pnpm check:bodies` before moving the build's debug maps. Use the [Pages size check](docs/scientific-providers.md#measuring-the-published-site) on the actual upload. Keep the budget in place when a change exceeds it.

## Browser test traffic

Use the [nightly browser guide](e2e/README.md#nightly-browser-suite). Run behavioral regressions on localhost with `BASE_URL` unset. Reserve `@live` for checks that need production. Preserve every desktop, mobile and 120 Hz case. After changing selection, run `python3 -B .github/scripts/browser_suite.py --verify` and confirm the scheduled issue still reports both environments. Keep release checks and the separate Bandwidth workflow intact.

For a failure, [target the spec or line](e2e/README.md#choosing-a-rerun) on the affected profile. Check the test title against the selected revision. Use the default smoke run for release verification. Keep full production runs exceptional and record why one was needed. Avoid global request routes that disable browser caching. Keep telemetry blocked even on retries.

Read the [browser transfer budget](e2e/CI-BUDGET.md#browser-transfer-budget) before expanding live checks. Keep local tests off the public viewer. Only the five listed provider specs have separate Earth or Universe allowances. Check retries separately. Use the shared page fixture and call `await blockTelemetry(fresh)` for extra tabs before navigation. Recheck the marked viewer edge traffic after 30 complete days. Never add test bytes to edge or reader totals.

## Investigating CI performance

Use the Honeycomb (HC) connector alongside GitHub Actions. Start with the [CI investigation guide](docs/telemetry.md#investigate-ci-performance) for queries, the ten-minute required-check budget and how to identify which jobs delay a merge. The environment is `histeclipse-web` and the pipeline dataset is `histeclipse-ci`.

## Pull requests

Open every pull request so that it merges itself once it is ready, and stay with it until it merges or is closed.

- **When you change a text**, commit only the text. The build and the tests write the search's files (`public/data/passages.json` and `passage-vectors.*`) and git ignores them: never commit them. Leave `search/vectors.*` alone unless the build asks for `pnpm vectors:save`.
- **When you cite a new paper**, run `pnpm papers` and commit what it writes. The pre-push hook and CI refuse a cited DOI whose authors search does not have. Never edit `public/data/papers.json` by hand or pick a side in its conflicts: run the command.
- **Before you push**, run `pnpm check`, commit, and check that `git status --short` prints nothing.
- **Turn on auto-merge when you open it**: `gh pr merge <number> --auto --squash`. `main` needs the "CI OK" check to pass and every review thread to be resolved. It needs no approving review, and the branch need not be up to date with `main`. Never merge with `--admin`.
- **Browser tests on `main` run every two hours**, not on each merge. If a batch is red, [look among the merges since the last green one](e2e/CI-BUDGET.md#browser-tests-on-main-run-in-batches).
- **Watch it to the end, and fix what blocks it**: failing checks, conflicts with `main`, and review comments. Don't leave a failed run for someone else to find.
- **Answer every review comment.** Fix it, push, then resolve its thread. If you disagree, reply with your reason and leave the thread open for the maintainer. Never resolve a thread you haven't addressed.
- **A stack of pull requests**, each based on the branch below it, lands with merge commits, not squash. Turn auto-merge on only for the lowest one: a higher one would merge into its parent's branch instead of `main`. When the lowest merges, GitHub moves the next one onto `main`; turn its auto-merge on then, with `gh pr merge <number> --auto --merge`.
