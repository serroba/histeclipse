# Checking the fertiliser layer

For a change to totals, nutrient selection or the date of the map, start with one worker.

```sh
pnpm exec vitest run --maxWorkers=1 src/features/fertiliser/fertiliser.dom.test.ts
```

Use `-t 2474` for the nutrient switch and offline case. For changes to the record or year strip,
also run `src/data/fertiliser.test.ts` and `src/features/years/fertiliserStrip.test.ts`.
These tests read the local world series and the Earth release fixtures. No network or
preview build is needed.

| Selected nutrient | 2013 total in million tonnes | 2024 total in million tonnes | Year mapped at both dates |
| ----------------- | ---------------------------: | ---------------------------: | ------------------------: |
| Nitrogen          |                        106.9 |                        115.2 |                      2013 |
| Phosphorus        |                         19.3 |                         19.2 |                      2013 |

The feature test clicks the key, checks the chip and year strip against these totals
and verifies that the same map stays in use without a fresh request. It checks the
year shown for a location and that local totals survive an unavailable map service.
The data tests cover an invalid series, a wrong image and years without maps.

Two temporary edits verified the narrow check. Holding the map at 2012 broke the
date check for the selected location. Using nitrogen totals for phosphorus failed
both the switch and the offline case. Both edits were removed.

## What stays in Playwright

For changes to touch, layout, URL handling or drawing, run the existing browser case
against localhost. Its Earth requests use the checked-in Earth fixtures.

```sh
env -u BASE_URL pnpm exec playwright test e2e/air.spec.ts -g 'Fertiliser maps' --project=desktop --project=mobile --workers=1
```

For a local edit to the totals or held year, the Vitest command above replaces
starting a production preview and two browser journeys. CI’s unit job checks
the same decisions. This change skips no CI jobs. Both browser profiles still run
in acceptance and nightly. They check real image decoding, the
globe layer, visible controls, a phone tap and restoration of the selected nutrient
from a shared address.

Before changing CI selection, follow the [genome trial](https://github.com/serroba/histeclipse/issues/2477).
Compare proposed skips with actual reports on at least 30 comparable first attempts,
including failures, retries and deliberately wrong edits. Run both profiles on
uncertain changes or missing reports. Keep or restore both whenever the proposed
selection misses a regression.
