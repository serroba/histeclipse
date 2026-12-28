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

On 29 December 2026 the 14 Linux partitions selected 636 executions. Desktop accounted for
241, mobile for 393 and desktop at 120 Hz for two. Refresh the counts from the checkout with
`env -u BASE_URL E2E_SCOPE=acceptance pnpm exec playwright test --list`. A test selected
on two profiles counts twice. For the per-project changes, missing estimates and local
failure commands, see [the CI metrics summary](CI-BUDGET.md#reading-the-pr-report).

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
