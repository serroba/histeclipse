# Testing a feature through its controls

Run `pnpm exec vitest run --maxWorkers=1 .feature.dom.test` for the two pilot
features. Use `air.feature.dom.test` or `climate.feature.dom.test` to narrow the
same command. No viewer build, Chromium or live site is needed.

Start with a pure test for calculations. When the risk spans controls, state,
watched values and link updates, follow [Air](../src/features/deepSurfaces/air.feature.dom.test.ts)
or [Climate futures](../src/features/climateFutures/climate.feature.dom.test.ts).

1. Create a fresh [harness](../src/features/testHarness.ts) with an opening query.
   Supply just the production feature's declared capabilities. Keep the real store,
   change handling, selectors and URL synchronisation. The clock uses zero ΔT.
2. Exercise the controls. Wait for the actual lazy import or data. Use the
   checked-in JSON and a small deterministic substitute where image decoding
   would require a browser. Check the map requested, state and link together.
3. Break the behaviour locally to verify the assertion, restore it and rerun.
   The pilots caught incorrect ice-core ages, a dropped archive method, an
   off-by-one crossing year and an incomplete list of watched map changes.
4. Keep a browser journey for arrival, actual Back and reload, touch, layout,
   WebGL pixels, animation and integrations across features. A simulated Back
   here checks what the feature would restore from its own previous link.

For a local comparison, prefix each command with `/usr/bin/time -p`. Record the
first run and the median of at least three repeats separately. Add user and sys
for CPU seconds. Note other concurrent work. The three-second repeat target
guides design and is advisory.
