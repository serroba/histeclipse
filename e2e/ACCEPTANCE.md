# PR browser acceptance suite

The required Linux job sets `E2E_SCOPE=acceptance`. The desktop project selects `@acceptance`,
the mobile project selects `@mobile`, and the 120 Hz project selects two playback wiring checks.
A scenario can carry both tags. The selection is deliberate: shared business behaviour runs
once on desktop; mobile concentrates on touch, sheet interaction, narrow layouts and a few
cross-feature journeys. A default local run still runs the full desktop/mobile regression suite.

Tag a scenario with both only when the phone takes a different path through it: a sheet, touch,
a panel folded or reached another way, or something that must fit the narrow screen. A layer's
data or a story's steps are the same on both, so they run on desktop; the nightly live run still
covers them on the phone (#1425).

## Assurance retained

- First load, textured output, shared links and Back/Forward.
- Eclipse selection/rendering/playback, globe picking and sky navigation.
- Deep-time and historical travel, layer state and representative data-backed feature cards.
- Actual search/semantic model loading, source navigation and historical calendars.
- Mobile touch, drag sheets, viewport boundaries, tap sizes and upright sky framing.
- Actual GPU assurance in the separate macOS job; the two animation wiring checks at 120 Hz.

Domain permutations remain in unit/property tests. The ice-age controller has feature integration
tests; controls, picker callbacks, chart SVG output and explanations have isolated DOM tests.
The lineage fan hit test is now independent of the canvas, and the remaining pointer journey
uses a known genus rather than scanning thousands of screen positions.

Other existing E2E scenarios remain nightly/on demand as extended regression coverage during
migration. They have **not** all been replaced by unit tests. Removing a scenario entirely requires
a behaviour-to-replacement mapping and evidence that the replacement catches its regression.
New browser tests must be deliberately selected for PR acceptance or documented as extended;
put new calculation/presentation permutations at their faster boundary.

## Selected execution counts

| File                       | Desktop | Mobile | 120 Hz |
| -------------------------- | ------: | -----: | -----: |
| air.spec.ts                |       1 |      0 |      0 |
| amoc.spec.ts               |       1 |      1 |      0 |
| bodies.spec.ts             |       3 |      2 |      0 |
| boundaries.spec.ts         |       2 |      2 |      0 |
| calendars.spec.ts          |       1 |      0 |      0 |
| carbon.spec.ts             |       1 |      0 |      0 |
| coverage.spec.ts           |       0 |      2 |      0 |
| craters.spec.ts            |       1 |      0 |      0 |
| dates.spec.ts              |       1 |      0 |      0 |
| deepTime.spec.ts           |       4 |      1 |      0 |
| earthTiles.spec.ts         |       1 |      0 |      0 |
| eclipses.spec.ts           |       4 |      3 |      0 |
| enso.spec.ts               |       1 |      0 |      0 |
| extinctions.spec.ts        |       1 |      0 |      0 |
| failedLoads.spec.ts        |       0 |      2 |      0 |
| formation.spec.ts          |       1 |      1 |      0 |
| fossils.spec.ts            |       2 |      0 |      0 |
| fullview.spec.ts           |       0 |      6 |      0 |
| genomes.spec.ts            |       1 |      0 |      0 |
| gravitationalWaves.spec.ts |       2 |      1 |      0 |
| history.spec.ts            |       2 |      3 |      1 |
| humans.spec.ts             |       1 |      0 |      0 |
| ice.spec.ts                |       1 |      0 |      0 |
| impacts.spec.ts            |       1 |      0 |      0 |
| journeys.spec.ts           |       5 |      4 |      0 |
| layers.spec.ts             |       2 |      6 |      0 |
| life.spec.ts               |       4 |      1 |      0 |
| lineages.spec.ts           |       1 |      0 |      0 |
| meaning.spec.ts            |       1 |      0 |      0 |
| navigation.spec.ts         |       4 |      0 |      0 |
| oceanCurrents.spec.ts      |       2 |      0 |      0 |
| oceanHeat.spec.ts          |       1 |      0 |      0 |
| oceanTemp.spec.ts          |       1 |      0 |      0 |
| ozone.spec.ts              |       1 |      4 |      0 |
| periods.spec.ts            |       1 |      0 |      0 |
| phone.spec.ts              |       0 |      2 |      0 |
| playback.spec.ts           |       0 |      0 |      1 |
| rocks.spec.ts              |       1 |      0 |      0 |
| search.spec.ts             |       3 |      0 |      0 |
| sheet.component.spec.ts    |       0 |      1 |      0 |
| sheet.spec.ts              |       1 |      3 |      0 |
| sky.spec.ts                |       4 |      3 |      0 |
| smoke.spec.ts              |      10 |      7 |      0 |
| sources.spec.ts            |       2 |      0 |      0 |
| telescopes.spec.ts         |       9 |      2 |      0 |
| time.spec.ts               |       2 |      1 |      0 |
| timeArea.spec.ts           |       0 |      1 |      0 |
| tree.spec.ts               |       2 |      0 |      0 |
| volcanoes.spec.ts          |       1 |      0 |      0 |
| warming.spec.ts            |       1 |      0 |      0 |
| ways.spec.ts               |       1 |      0 |      0 |
| yearsWindow.spec.ts        |       1 |      1 |      0 |

Use `E2E_SCOPE=acceptance pnpm test:e2e --list` to audit the selection. Timings are recorded per
attempt; counts alone are not a runtime guarantee. Measure Actions job duration and runner-minutes
before tuning the shards or expanding acceptance. The baseline Linux matrix scheduled 538
executions (522 passed, 16 skipped in the sampled run); this selection schedules 156.

Back/Forward assurance is split by behaviour: the shared eclipse/Sky history journey remains
on desktop and mobile; a focused desktop journey checks both the URL and the rendered camera
after zooming, Back and Forward. Camera interpolation and cross-focus restoration retain their
unit tests and existing browser regression. The combined journey previously exhausted its 30 s
total budget on mobile; this split keeps assertions without increasing that timeout.

## Tree-of-life boundary

The PR tree navigation journey intercepts only `data/tree-of-life.json` with an 80-node subtree
from the production 8,345-node dataset. It retains real identifiers, ancestry, ranks, extinction
and placement flags, and exercises the real loader, layout, sheet, renderer, selection and URL
wiring. A unit test validates the fixture schema and compares selected lineages/flags to the
production data. Existing real-data layout/property and ancestry tests remain.

Without `E2E_SCOPE=acceptance` (the default/nightly suite), the same journey uses the full dataset
and asserts thousands of rendered nodes; the second full-data shared-link/source journey also
remains. The fixture is not shipped in the application or used by production data loaders.

## Folding-sheet pilot

The detailed finger-following/slow-drag/flick geometry scenario runs against the real
`createDeepTimeBar` factory and production CSS on a test-only source fixture server. Its host
provides fixed content and no-op application callbacks. It asserts that no canvas is mounted
and no datasets, textures or models are requested. The production application is still built
and previewed separately, under its CSP; its ordinary swipe-open/close journey remains selected.

The original detailed full-application scenario remains in the extended mobile suite.
`foldingSheet.test.ts` checks flick, half-height and stillness boundaries with explicit times;
`foldingSheet.dom.test.ts` checks event routing, ignored controls, scrolling and interrupted
settling with fake timers and geometry. Native browser geometry and touch dispatch remain in
the component scenario. This is a one-scenario pilot: measure the full job, including fixture
server startup, before expanding it to other controls.
