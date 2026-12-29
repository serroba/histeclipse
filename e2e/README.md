# End-to-end tests

Features are written as scenarios: each test is a story of Given, When and Then steps
(`test.step`) in plain Playwright. Reproduce a bug at the narrowest boundary that catches it:
pure calculation, feature integration, isolated DOM component, then E2E for browser behaviour
or cross-feature wiring. Do not add a full-application scenario for every regression.

Run related scenarios together while editing. For example, with `BASE_URL` unset,
`pnpm test:e2e --project=desktop --workers=1 e2e/genomes.spec.ts -g 'Hazleton North|Mtwapa'`
builds the viewer once for both stories. Each invocation starts a fresh production preview.
Vite builds and serves in one process and skips the compressed size report. The regular
`pnpm build` still reports sizes. A failed build stops the run before any old preview can start.

## Where browser time goes

The timing artifact includes `attempts[].steps` and a table by spec and device.
Setup covers Before Hooks. Navigation, explicit waits and other actions use
Playwright's API step names. Expectations include their polling. Nested calls
inside setup and assertions count once. Parallel actions can overlap. Missing
fixture counters display as a dash. `phases.navigations` counts document
requests across the context, including frames and tabs, once per redirect
chain. Link changes inside the viewer make no request.

To inspect a slow case locally, keep `BASE_URL` unset and run

```sh
E2E_PHASES=1 pnpm test:e2e --workers=1 --project=desktop e2e/air.spec.ts -g 'Air layer gives'
```

Inspect `test-results/timings.json` and `timings.md`. The opt-in primary tab
profile adds Chromium task, script, style and layout durations in milliseconds.
These counters overlap. Script time is one part of main-thread work. A closed
page may have no reading. `phases.viewer.samples` keeps observations across
documents, including reloads. The viewer's local User Timing entries describe

- `boot` from app entry through successful setup, including `globe` creation
  with WebGL, contract `features` mounting, required `catalogues` until their
  promises resolve and the first state `draw`.
- `firstFrame` from navigation to the first mapped globe, absent in sky-only
  visits. `activate.*` includes loading and mounting a requested lazy feature.
- The profiler adds completed `fetch` durations from the resource timing
  buffer and [rendering audit](perf/README.md) counts for frames with callbacks,
  WebGL draw calls, long frames and their blocking milliseconds. Sum these
  counters across snapshots at first frame, document exit and test end. An
  interrupted page or a navigation may lose the final snapshot.

Read these alongside the attempt's transfer counters and actual elapsed time.
A busy renderer can delay a promise after the data arrives. Draw calls measure
submissions. Use the separate rendering audit for active CPU profiles and
settling time before considering WASM. Compare normal runs without the probe
to establish a savings claim. No additional data goes to telemetry.

## Projects

| Project         | Runs                                          | Why                                                                                                                |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `desktop`       | everything                                    | Chrome on a laptop screen                                                                                          |
| `mobile`        | everything                                    | Chrome on a Pixel 7: touch, a narrow screen                                                                        |
| `desktop-120hz` | two focused history/deep-time playback checks | frames at exactly 120 Hz, as on a fast Mac or phone: animation that counts frames instead of time goes wrong there |

CI also runs the `desktop` project on macOS, whose GPU limits differ from Linux's (a shader
once passed on Linux and drew a black globe on a Mac). After each deploy, the scenarios tagged
`@live` (via `LIVE` in `support.ts`) run against the live site: what production adds to the
tested build, such as its host, its edge cache and headers, and a stale page after a release.

## Nightly browser suite

[Live smoke test](https://github.com/serroba/histeclipse/actions/workflows/live-smoke.yml)
runs the production checks after deployment and again at 06:17 UTC. The nightly run
also runs every other scenario against a fresh local production preview in eight shards.
The component server stays available. Keep `BASE_URL` unset for localhost. The
`@live` cases cover the public host, CSP, stale releases, rendering and real Earth data.
The [Bandwidth monitor](../docs/scientific-providers.md#bandwidth-monitoring) also
checks the Universe survey daily. Use fixtures for ordinary data regressions.

Run `python3 -B .github/scripts/browser_suite.py --verify` to compare actual
Playwright discovery for the nine jobs to the full suite, including project names,
nested titles and multiplicity. The first local shard checks this partition.
Reproduce one shard with `PART=1 python3 -B .github/scripts/browser_suite.py`.
Failures keep their traces, timings and JSON reports. The scheduled issue covers
both smoke and local failures. Deployments retain their own result and version check.

Against the live site, browsers add `histeclipse-live-test`
to their user agent, so analytics can leave them out.

Use the [browser transfer report](CI-BUDGET.md#browser-transfer-budget) in the job
summary to find downloads by site and retry. Compare the same spec and profile.
Keep new tabs on the shared network setup before their first navigation.

## Check an isolated control

Run `pnpm test:components` with `BASE_URL` unset. For example, to repeat the mobile sheet test
with one worker, use `pnpm test:components sheet.component.spec.ts --workers=1`.
It exercises the real bar, CSS and touch events on the component server alone. It needs no
viewer build, models or globe. Use `--list` to see the selection. Only mobile
`*.component.spec.ts` tests are eligible. An unmatched filter fails.

For the complete sheet journey use `pnpm test:e2e --project=mobile e2e/sheet.spec.ts`.
The usual acceptance and nightly suites still include the component case. A shard with
app journeys still needs the production preview.

## Choosing a rerun

Under **Actions → Live smoke test → Run workflow**, select the branch containing
the tests. The live modes always visit the public deployment. Leave the target
empty and the profile at `all` outside the two targeted modes.

| Mode              | Use                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `smoke` (default) | Only `@live` on the production host. Deploy additionally checks the expected SHA.           |
| `targeted`        | One local spec or declaration line. Use this first for a failed scenario.                   |
| `targeted-live`   | One spec or line against production when investigating hosting or cache behavior.           |
| `full-local`      | Eight localhost shards, all projects. Production-only assertions can skip locally.          |
| `nightly`         | Eight local regression shards plus live smoke. Use for complete coverage.                   |
| `full-production` | Explicit exception for investigating a deployment-wide issue. This can transfer several GB. |

For either targeted mode choose `desktop`, `mobile`, `desktop-120hz` or `all`. Copy
the current spec path and optional declaration line from the failed run. For example,
`impacts.spec.ts:308` selects one declaration on the December 21 revision. Line
numbers can change. Confirm the title in the log. Empty, missing or invalid targets
fail instead of broadening the run. A file path runs all matching tests in that spec.
To reproduce on this machine, from the repository root run

```sh
PART=target BROWSER_MODE=targeted TARGET=impacts.spec.ts TARGET_PROJECT=mobile python3 -B .github/scripts/browser_suite.py
```

The shared Chromium fixture blocks Honeycomb exports through the DevTools protocol.
Each test gets its own context. Normal navigation in one test can reuse the browser
cache. Playwright [request routing](https://playwright.dev/docs/api/class-page#page-route)
disables that cache. Scope routes to tests that need mocked responses or faults.
When a test holds a request, release it in a finally block and wait for its
handler before removing the last route. See `lineagesRendering.spec.ts`.
Local ENSO, currents and terrain checks use their pinned fixtures. Preserve explicit
provider checks and never enable billing to speed up a run.

## Journeys

What a reader does from landing to leaving, across features (`journeys.spec.ts`):

| Journey                                                               | Covers                                                           |
| --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| A newcomer starts exploring, picks a famous eclipse, looks at the sky | welcome, Explore, famous eclipses, eclipse card, Sky view, Orbit |
| A historian follows the eclipses seen from one empire                 | Layers, states and empires, Seen from, stepping, shared link     |
| A reader travels into the ice ages and back to the day they left      | time switch, deep time, Ice ages, Play to the present, Holocene  |
| A link someone shares opens exactly what they saw                     | link state, famous eclipse, both sources of borders              |
| A link to a destination opens its view                                | destinations (#726), deep time, Humans, the link's `explore`     |
| A visitor explores human origins by topic, and Back returns           | Explore (#727), topics, destinations, history step               |
| A visitor who wandered from a destination fits the topic              | Fit this topic (#729), the line under the date                   |
| From a crater's card, a related discovery and Back                    | Related on cards (#731), deep time, history                      |
| A reader goes to a time by typing it, and Back returns                | Go to a time (#730), years and ages, the date as its button      |

The reference journeys of #724 (`navigation.spec.ts`; human origins is a journey above):

| Journey                                                                     | Covers                                                    |
| --------------------------------------------------------------------------- | --------------------------------------------------------- |
| A visitor finds the Moon landings by topic and comes down with Eagle        | Explore, a destination on the Moon, its line, Back        |
| A visitor explores ancient Australia: an age, its fossils, the climate then | Explore, fossils, Related, Go to a time, Fit this topic   |
| A visitor finds the warming records through All subjects                    | Explore's All subjects (#750), a climate layer, its panel |

## Features

| File                  | Feature                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `time.spec.ts`        | Picking the Holocene or deep time                                                                                                                            |
| `layers.spec.ts`      | The Layers panel: what the globe overlays, and when each layer has data                                                                                      |
| `sheet.spec.ts`       | The deep-time bar as a sheet: folding and swiping its details                                                                                                |
| `humans.spec.ts`      | Humans in the ice ages: dated finds, and competing claims side by side                                                                                       |
| `genomes.spec.ts`     | Ancient genomes: AADR genomes counted by region; a region's places, a place's people; a thin time offers a fuller one, a card who was there before and after |
| `history.spec.ts`     | Travelling through the Holocene: playing the years, states coming and going                                                                                  |
| `ice.spec.ts`         | Ice sheets in the ice ages: [Batchelor et al.](https://doi.org/10.17605/OSF.IO/7JEN3)'s outlines and their range                                             |
| `fullview.spec.ts`    | Full view: clearing the panels, and deep time's strip                                                                                                        |
| `ozone.spec.ts`       | The ozone hole: each spring's cap on the globe and the record beside it (#722)                                                                               |
| `warming.spec.ts`     | Temperature records side by side since 1850, beside the globe (#526)                                                                                         |
| `oceanHeat.spec.ts`   | Where the ocean gained heat: IAP's trend maps, and the heat by year (#589, #527)                                                                             |
| `rain.spec.ts`        | Rain, drought and heat: the trend maps, the one picked kept in the link, and the trend at a place (#530)                                                     |
| `seaTrend.spec.ts`    | Sea level rise: how fast the sea has risen since 1993, place by place (#528)                                                                                 |
| `oceanOxygen.spec.ts` | Ocean oxygen: where the sea has lost it since 2004, by depth and at a place (#531)                                                                           |
| `enso.spec.ts`        | El Niño and La Niña: NOAA's two indices side by side, and where they disagree (#886)                                                                         |
| `amoc.spec.ts`        | The AMOC: each source on its own scale, the dispute said, the array's line (#925)                                                                            |
| `oceanTemp.spec.ts`   | Ocean temperature: the month at 100 m, and at another depth picked (#590)                                                                                    |
| `yearsWindow.spec.ts` | The Years bar's range: fitted to a layer turned on, picked back, kept in the link (#749)                                                                     |
| `chart.spec.ts`       | Geological time along the slider: the chart's units in its colours                                                                                           |
| `air.spec.ts`         | The air in the ice ages: CO₂ and methane against 1750                                                                                                        |
| `ways.spec.ts`        | Ways of life: ArchaeoGLOBE's regions by how people lived                                                                                                     |
| `rocks.spec.ts`       | Rocks at the surface: Macrostrat's map, and deep time at a rock's age                                                                                        |
| `fossils.spec.ts`     | Fossils in deep time: PBDB finds where they lay then                                                                                                         |
| `poles.spec.ts`       | Poles and the magnetic field in deep time: the spin axis, magnetic north, and every reversal, from the Geologic Time Scale 2020                              |
| `impacts.spec.ts`     | Impact craters: today and where they lay, each with a card                                                                                                   |
| `craters.spec.ts`     | Impacts through time: each crater's path as its plate moved, in 3D                                                                                           |
| `lineages.spec.ts`    | Life through time: each fossil group's genera as a radial tree of time, beside the map of the moment                                                         |
| `volcanoes.spec.ts`   | Volcanic eruptions: GVP's eruptions near the year, each with a card                                                                                          |
| `periods.spec.ts`     | Named periods: PeriodO's periods for the place picked, each by its source                                                                                    |
| `sources.spec.ts`     | Why this? The sources of what is on screen, each with its book and licence                                                                                   |
| `playback.spec.ts`    | Playing deep time on a slow connection: map after map, loaded ahead                                                                                          |
| `keys.spec.ts`        | The keys of all that plays: Space plays or pauses, the arrows step, whatever is playing                                                                      |
| `smoke.spec.ts`       | Everything else: loading, links, eclipses, views, sky, the Sun, deep time                                                                                    |

`support.ts` holds the shared steps and the `test` every file imports, which takes the
project's refresh rate.

## Timing baseline

CI writes `test-results/timings.json` and `timings.md` for each browser job, even
on test failures. The small `timings-*` artifacts are retained for 30 days; the Actions
job summary lists project counts and the 20 slowest scenarios, including retry cost.
The JSON records every selected scenario, its project, outcome and each attempt.
Use run ID, run attempt, shard and platform to group reports without mixing reruns.

Summed attempt duration includes parallel work: it is not wall time or runner-minutes.
The report's wall time covers Playwright, not setup or queueing; use Actions job timestamps
for runner cost and workflow timestamps for overall CI latency. Compare execution counts,
retry rates and p95 latency across representative PR runs before changing shard counts.
Test selection and retries are unchanged by reporting (#645, epic #644).

## Isolated UI tests

Use `// @vitest-environment happy-dom` only in component test files (for example
`src/ui/controls.dom.test.ts`). The remaining tests stay in Node. Mount the actual component,
render a small view model, dispatch real DOM events and assert accessible names, pressed/hidden
states and callbacks. Test that rerendering uses the latest callback rather than a stale closure.
Use real browsers for layout, touch, pointer capture, CSS visibility and GPU output: a simulated
DOM cannot prove these. Do not globally enable a DOM environment or start WebGL for UI tests.

## Deterministic playback

Both time players use `util/animationLoop.ts`. Its scheduler is injectable;
`features/scheduledPlayback.test.ts` drives explicit timestamps through the real deep-time and
historical playheads at 30, 60, 120, 144 and 240 Hz. It also covers pause/resume, cancellation,
stale queued frames, reentrant restart and the historical 80 ms throttle. Existing playhead
tests cover stalled-frame caps; `globe/earthSurfaces.test.ts` resolves texture loads out of order
and after layers turn off. Keep browser checks for play controls actually reaching the rendered
scene; do not use real-time E2E waits to enumerate speeds or refresh rates.

## PR acceptance versus extended regression

CI uses the explicit selection in [ACCEPTANCE.md](ACCEPTANCE.md), with two Linux shards.
`pnpm test:e2e` still runs the full suite locally; `E2E_SCOPE=acceptance pnpm test:e2e` runs
what blocks a PR. Nightly browser and macOS workflows keep the broader regression suite.

## Views compared between two builds

`e2e/views` captures 19 of the site's views (the globe today, eclipses, history's layers, the
ice ages, deep time, the Moon, the sky) and the globe's data attributes, and compares them
between two builds (#628). It has a config of its own (`playwright.views.config.ts`) and is not
part of the e2e suite.

```sh
pnpm build && pnpm preview --port 4482        # the branch
# …and the base, built from main, on another port (4481)
pnpm compare:views http://localhost:4481/ http://localhost:4482/
```

The first pass writes the base's captures to a folder (`VIEWS_DIR`, a temporary one by
default); the second compares the branch's with them and fails on a difference, with the
expected, actual and diff images in `test-results/views` and a report in
`test-results/views-report`. Every pull request runs it in the "Visual comparison" workflow,
outside the required gate: a change meant to be seen fails it, and its images say whether the
change is the one intended.

A capture waits until two screenshots in a row match, so maps that arrive in any order are all
in. The panels' frosted glass is turned off for captures (`capture.css`), and up to 20 pixels may
differ by a shade (text's antialiasing on a busy machine); a real change moves hundreds or more.
Views that never settle (anything playing, the ocean currents' particles) are left out.
