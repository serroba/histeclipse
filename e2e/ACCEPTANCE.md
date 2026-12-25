# PR browser acceptance suite

The required Linux job sets `E2E_SCOPE=acceptance`. The desktop project selects `@acceptance`,
the mobile project selects `@mobile`, and the 120 Hz project selects two playback wiring checks.
A scenario can carry both tags. The selection is deliberate: shared business behaviour runs
once on desktop; mobile concentrates on touch, sheet interaction, narrow layouts and a few
cross-feature journeys. A default local run still runs the full desktop/mobile regression suite.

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

The extended shell dating journey uses the time ladder on desktop and phone, compares
the time needed for the same change in two climates and returns to the ladder.

## Selected execution counts

| File                       | Desktop | Mobile | 120 Hz |
| -------------------------- | ------: | -----: | -----: |
| air.spec.ts                |       1 |      1 |      0 |
| bodies.spec.ts             |       3 |      0 |      0 |
| boundaries.spec.ts         |       2 |      2 |      0 |
| calendars.spec.ts          |       1 |      0 |      0 |
| carbon.spec.ts             |       1 |      0 |      0 |
| craters.spec.ts            |       1 |      0 |      0 |
| dates.spec.ts              |       1 |      0 |      0 |
| deepTime.spec.ts           |       3 |      0 |      0 |
| earthTiles.spec.ts         |       1 |      0 |      0 |
| eclipses.spec.ts           |       3 |      1 |      0 |
| fossils.spec.ts            |       1 |      0 |      0 |
| fullview.spec.ts           |       0 |      1 |      0 |
| genomes.spec.ts            |      10 |      1 |      0 |
| gravitationalWaves.spec.ts |       1 |      1 |      0 |
| history.spec.ts            |       2 |      0 |      1 |
| humans.spec.ts             |       1 |      0 |      0 |
| ice.spec.ts                |       1 |      0 |      0 |
| impacts.spec.ts            |       1 |      0 |      0 |
| journeys.spec.ts           |       4 |      3 |      0 |
| layers.spec.ts             |       2 |      3 |      0 |
| life.spec.ts               |       6 |      5 |      0 |
| lineages.spec.ts           |       4 |      3 |      0 |
| meaning.spec.ts            |       1 |      0 |      0 |
| periods.spec.ts            |       1 |      0 |      0 |
| playback.spec.ts           |       0 |      0 |      1 |
| rocks.spec.ts              |       1 |      0 |      0 |
| search.spec.ts             |       2 |      1 |      0 |
| sheet.spec.ts              |       1 |      3 |      0 |
| sheet.component.spec.ts    |       0 |      1 |      0 |
| sky.spec.ts                |       4 |      2 |      0 |
| smoke.spec.ts              |       9 |      5 |      0 |
| sources.spec.ts            |       2 |      0 |      0 |
| telescopes.spec.ts         |       7 |      3 |      0 |
| time.spec.ts               |       2 |      1 |      0 |
| volcanoes.spec.ts          |       1 |      0 |      0 |
| ways.spec.ts               |       1 |      0 |      0 |

Use `E2E_SCOPE=acceptance pnpm test:e2e --list` to audit the selection. Timings are recorded per
attempt; counts alone are not a runtime guarantee. Measure Actions job duration and runner-minutes
before tuning the two shards or expanding acceptance. The baseline Linux matrix scheduled 538
executions (522 passed, 16 skipped in the sampled run); this selection originally scheduled 113.

Back/Forward assurance is split by behaviour: the shared eclipse/Sky history journey remains
on desktop and mobile; a focused desktop journey checks both the URL and the rendered camera
after zooming, Back and Forward. Camera interpolation and cross-focus restoration retain their
unit tests and existing browser regression. The combined journey previously exhausted its 30 s
total budget on mobile; this split keeps assertions without increasing that timeout.

## Life through time

The lion journey runs as two independent visits on each device (#1380). The catalogue opens the
oldest cats. A link to 10 million years ago opens their crossings and fossil site card. Both
use the standard timeout and the default partition cost until enough CI samples accumulate.

The standalone classification viewer has been retired. The Life catalogue journey in
`life.spec.ts` checks that a legacy link keeps its age and still leads to the 3D fossil tree.
`lineages.spec.ts` covers selecting a genus and following its finds on Earth.

## Obsidian hydration

The extended desktop and phone journey opens the unscaled entry on the time ladder,
compares hydration rims at two temperatures, then returns to the original clock.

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

## Sources and data

The extended desktop and mobile suites follow a source explanation to its dataset, then
use Back to check that the globe, date, layers and explanation are still in place.

## Holocene records

Extended desktop and mobile coverage opens the temperature comparison on demand and
checks that closing it keeps the reader at the same year.

The extended natural drivers journey checks that the four Sun and volcano records load
only on request and fit the same sheet on both screens.

## Tooth enamel dating

The extended desktop and phone journey opens electron spin resonance from Rising Star
and Jebel Irhoud, checks each find’s dating evidence and returns to the same card.
