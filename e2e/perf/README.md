# Rendering audit

How much work the page does during representative interactions, measured the same way each time
so builds can be compared (#661). Findings live in [FINDINGS.md](FINDINGS.md).

## Running it

```sh
pnpm build
AUDIT_COMMIT=$(git rev-parse --short HEAD) REPEATS=4 PROFILE=1 \
  pnpm exec playwright test --config playwright.perf.config.ts
```

- Run on a machine with a real GPU and nothing else busy: no test suite, build or second audit
  alongside. The config launches Chromium with Metal (`--use-angle=metal`), one page at a time.
- `--project desktop` or `--project phone` runs one profile. `-g "eclipse scrubbed by keyboard"` runs one scenario.
- `REPEATS` (default 3) includes the first visit. Use at least 4 for three warm samples.
- `PROFILE=1` also saves a CPU profile of the first repeat's active phase
  (`*.cpuprofile`, open it in the DevTools Performance panel).
- `CPU_THROTTLE` overrides the phone's fourfold CPU slowdown. `PERF_PORT` (default 4187) moves
  the preview server.
- Results land in `test-results/rendering-audit/<project>-<scenario>.json`, with the
  environment: browser, GPU, viewport, device scale, throttle, cache state and commit.

The scenario matrix is not a CI gate: its numbers depend on the machine. Required CI keeps
behavioural checks (idle stages stop requesting frames, e2e/gpu/scenes.spec.ts) without timing
thresholds.

## Comparing a change

Pick a journey that exercises the changed calculation. From a clean checkout of each revision,
run the same command on the same device, leaving `BASE_URL` unset. For example, to measure 60
keyboard steps through an eclipse on localhost:

```sh
pnpm build
revision=$(git rev-parse --short HEAD)
AUDIT_COMMIT=$revision REPEATS=4 PROFILE=1 pnpm exec playwright test \
  --config playwright.perf.config.ts --project=desktop rendering.perf.ts -g 'eclipse scrubbed by keyboard'
cd test-results/rendering-audit
cp desktop-eclipse-scrubbed-by-keyboard.summary.json "$revision.summary.json"
cd ../..
```

The version 1 summary separates the first visit, optionally profiled, from the medians of
`warmVisits`. Compare the same scenario, input, project, host, browser, GPU, screen, refresh
rate and CPU throttle. Check `setupQuiet` and the number that `settled` before comparing phases.
Refresh rate is estimated from animation frames on a blank page before CPU throttling.

Elapsed time includes deliberate waits. Chromium's main-thread task time includes script,
layout and style. Do not add these together. `activeCpuSamples` counts samples in the first
action's main-thread profile, including idle samples. Draw calls count submissions, not GPU
time. A missing counter makes that median `null`. See `unmeasured` for work this audit cannot
attribute. Keep the raw reports and profiles local under `test-results/`.

## Keeping comparable profiles

When changing a numerical routine, worker boundary, data layout or cache, choose the affected
journey. On each revision run the [keyboard example](#comparing-a-change) with the relevant
scenario or the [Whirlpool audit](#whirlpool-close-up). Both write a local `*.summary.json`
with the scenario, input, revision, device and sample groups. Set `AUDIT_COMMIT` as shown.
For each run, save the matching summary before another run overwrites it.

```sh
out=test-results/rendering-audit
name=phone-galaxy.summary.json
cp "$out/$name" "$out/$(git rev-parse --short HEAD)-$name"
```

Use the two saved paths in baseline, candidate order. For example, in the same checkout
with `before` and `after` set to the two short revisions, run

```sh
node --experimental-strip-types --no-warnings e2e/perf/history.ts \
  "$out/$before-$name" "$out/$after-$name"
```

The report shows counts, minimum, median, maximum and the change in median (candidate minus
baseline). It withholds differences for incompatible conditions or incomplete counters.
Read `issues` first. Review the time to a usable frame together with the work that overlaps
that wait. For M51, `prepareBeforeZoomMs` measures preparation already elapsed when the
reader clicks. A positive `replyLeadMs` means the reply arrived before the camera landed. Keep emulated phones, physical devices and CI jobs separate. Runner duration tells
us nothing about a reader's CPU time.

In the PR's testing notes give the journey, comparison and remaining uncertainty. Append a
short entry to [FINDINGS.md](FINDINGS.md) for useful evidence, naming revisions, command,
profile, inputs, cache states, counts, spread and interpretation. Leave raw files, machine
identifiers and private links out of the PR. There is no upload or required CI benchmark.

## Profiles

| Project | Viewport   | Scale | CPU         | Input |
| ------- | ---------- | ----: | ----------- | ----- |
| desktop | 1440 × 900 |     1 | as is       | mouse |
| phone   | 412 × 915  | 2.625 | 4× throttle | mouse |

The phone profile slows the CPU only; the Mac's GPU stays fast, so it shows main-thread cost,
not a phone's GPU cost. The first setup starts with an empty browser context. Later setups reuse
its HTTP cache. Measurement starts after setup, so a warm cache need not cover every request.

## Scenario matrix

Each scenario opens a page, waits until no animation frame has been requested for 500 ms, then
measures three phases:

1. **active**: the interaction itself.
2. **settle**: from the end of the interaction until 500 ms pass without an animation-frame
   callback (capped at 15 s; `quiet: false` means it never came to rest).
3. **rest**: two seconds more, which should be empty.

| Scenario                                      | Active phase                                                    |
| --------------------------------------------- | --------------------------------------------------------------- |
| globe idle                                    | 3 s of nothing                                                  |
| globe drag                                    | a one-second mouse drag, a move every frame or so               |
| globe flight out to the Moon and back         | the zoom rail out to the Moon's orbit, then back to Earth       |
| eclipse plays, then pauses                    | the eclipse of Thales at 60 min/s for 4 s                       |
| eclipse scrubbed by keyboard                  | 60 ArrowRight presses on the eclipse's time slider              |
| deep time plays, then pauses                  | 250 Ma at 5 Myr/s for 4 s                                       |
| fossil tree scrub over globe                  | Lasiurus from 4 to 36 Ma over the globe, 52 slider inputs       |
| fossil tree scrub over map                    | the same sweep with the 2D map behind the branches              |
| sky idle                                      | 3 s of the night sky over Babylon in 3000 BCE                   |
| sky drag                                      | a one-second drag across that sky                               |
| sky glide to the Sun, on to the globe         | a tap on the Sun: the sky's glide, then the globe takes over    |
| launches play through August 1966             | the launches about the Sun from 25 July 1966, 6 s at their pace |
| launches play past Chang’e 2 leaving the Moon | the same from 20 May 2011, past Chang’e 2 leaving the Moon      |
| globe to sky and back                         | Sky, 2 s there, Orbit, 1 s back on the globe                    |
| carbon-14 story plays, then pauses            | Replay of the air-shower story for 4 s, then Pause              |

## What is counted

From the page (`probe.ts`, installed before the app's scripts):

- **callbacks**: animation-frame callbacks run; **awake frames**: display frames with any.
- **gap**: the time between awake frames (median, 95th percentile, worst). It includes deliberate
  pauses inside a scenario, so read the worst gap against the action.
- **draws / drawFrames**: WebGL draw calls, and the frames with any, per canvas (named by the
  nearest `data-testid`: `globe`, `sky`, `story-3d`). A hidden view drawing shows up here.
- **sizeSets**: canvas `width`/`height` assignments per canvas, and how many set the value it
  already had. Each one reallocates the drawing buffer, even an unchanged one.
- **longFrames**: long animation frames (50 ms or more): count, total, blocking and worst.

From Chromium (`Performance.getMetrics`): main-thread task, script, layout and style time and
counts, and the JS heap at the end of the phase. Task time includes the probe's own small
overhead. Treat all times as comparisons on one machine, never as CPU or battery percentages.

Allocations and garbage collection are not counted: the heap figure only shows that nothing
grows without bound across repeats. Use a DevTools allocation profile when a finding needs it.

## Earth intermediate-map comparison (#689)

`pnpm exec playwright test --config playwright.perf.config.ts --project=desktop earthMap.perf.ts`
compares the existing 8192 map with an experimental 4096 map in the same production application.
Only the intermediate-map response is replaced; the tile manifest, tile images, camera, date and
viewport are unchanged. Three interleaved trials per map capture synchronous large-bitmap
`texSubImage2D` call durations (including other large maps; inspect the raw list), and screenshots
at 2.4, 1.6, 1.3 and 1.008 Earth radii show the transition from the base map to tiles. Difference
images amplify channel differences fourfold; numeric differences include the whole canvas, so
they are evidence to inspect, not a perceptual-quality score.

The separate **Earth map comparison** workflow can run this diagnostic on a real Mac GPU. It
also runs when the comparison itself changes in a PR. It adds no timing threshold or scenario
to the required CI gate. Its artifact contains screenshots, amplified differences and raw metrics.
Keep the 8192 source asset available for comparisons while evaluating the visual trade-off.

Results and the decision to retain the 8192 map: [EARTH-MAP.md](EARTH-MAP.md).

## Startup cost (#220)

What the first view costs: the JavaScript loaded before the app starts (the entry and its
preloads, raw and brotli), and over cold loads on a phone profile (Pixel 7, 4× CPU, slow 4G,
the Mac's GPU) the median largest paint, globe's first frame and main-thread script time.

```sh
pnpm build
node --experimental-strip-types e2e/perf/startup.ts 5 /
node --experimental-strip-types e2e/perf/startup.ts 5 '/?t=2026-11-17T12:05Z&cam=20,0,4.5'
```

It serves `dist/` on `PORT` (default 4393) and prints JSON. A plain `/` is a first visit (the
welcome shows); the link is a shared view. Run before and after a change, nothing else busy.

### Split features stay split

A feature split into a front and a body (its `index.ts` imports `./body` when first wanted)
should load only its front with the site. `pnpm check:bodies` (run by CI after the build, and
by `pnpm check`) reads the startup chunks' source maps and fails if any other file of a split
feature has code in them, which a static import or a re-export from the front can cause without
failing anything else. Files that load with the site on purpose are listed, each with its reason,
in `WITH_THE_SITE` in `e2e/perf/lazyBodies.ts`.

## Whirlpool close-up

Run this optional local audit on a quiet machine with `BASE_URL` unset.

```sh
pnpm build
AUDIT_COMMIT=$(git rev-parse --short HEAD) GALAXY=1 REPEATS=3 \
  pnpm exec playwright test --config playwright.perf.config.ts galaxy.perf.ts
```

Each repeat selects M51, zooms to its model and goes back to the same camera three times.
First it verifies the ordinary prebuilt stars. Next it simulates an unavailable stellar worker
to exercise the mosaic reconstruction fallback. The fallback starts with empty HTTP and
IndexedDB caches, then reloads with both retained. A hit still reads and hashes the picture.
All assets are local. A temporary copy of the bundled worker adds timing marks and checks
that its transfer buffers detach. The test deletes this copy on exit.

`<project>-galaxy.json` records the first animation frame after the close-up camera and drawn
volume agree, measured from document setup and from the zoom click. This includes the flight.
Preparation can start before the click. Its interval runs from bitmap close to opening the
cache for writing and includes fitting, packing and any scheduling delays. Chromium's worker
thread clock, where available, measures CPU in that interval. Handoff includes queueing on
the page. Long-frame blocking and JS heap at the close-up cover the page only. Neither GPU
time, worker peak memory nor internal copies are measured. The phone profile uses Chromium's
4× CPU setting on the page. Do not assume a fourfold worker slowdown or a phone GPU.
