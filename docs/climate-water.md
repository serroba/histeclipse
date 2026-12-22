# Water comparisons at a pinned location

A high tide at a gauge, flow through a river reach and water stored in the soil answer
different questions. Keep their locations, reference periods and scenario choices visible
when moving the [climate timeline](https://github.com/serroba/histeclipse/issues/2056).

## Which paths can be compared?

| Selected pathway | [AR6 extreme still water](https://doi.org/10.5285/6b33327d0d0d4bcca872b431279086db) | [ISIMIP3b global water](https://doi.org/10.48364/ISIMIP.230418.10) |
| ---------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| SSP1-1.9         | Unavailable                                                                         | Unavailable                                                        |
| SSP1-2.6         | 2050 and 2100                                                                       | 2015–2100                                                          |
| SSP2-4.5         | 2050 and 2100                                                                       | Unavailable in the selected experiment                             |
| SSP3-7.0         | Unavailable                                                                         | 2015–2100                                                          |
| SSP5-8.5         | 2050 and 2100                                                                       | 2015–2100                                                          |

Only SSP1-2.6 and SSP5-8.5 overlap across both sources. A matching label allows a
side-by-side comparison. The two studies have different models and sampling periods.
Their probabilities cannot be multiplied to predict simultaneous flooding.

## Coastal water

[AR6 WGI Figure 9.32](https://www.ipcc.ch/report/ar6/wg1/figures/chapter-9/figure-9-32/)
tracks how often a gauge's historical 1-in-100-year still water level is exceeded as
relative sea level rises. A factor of 50 means an average of 0.5 exceedances a year.
Events can cluster. A frequency is different from a probability of at least one event.

Keep the historical local tides and storm surges fixed. Wave run-up, terrain,
drainage and flood defences are outside this comparison. Use changes relative to the
local baseline, with no conversion to property elevations. Give the distance to the
gauge separately from the nearest 1° sea-level sample. A grid cell near a pin does
not establish a path for water to reach it.

## Inland water

The [ISIMIP3 protocol](https://www.isimip.org/protocol/3/) distinguishes 3a, used
for historical evaluation, from 3b, forced by climate simulations. For a controlled
comparison pair 3b historical `histsoc` with future `2015soc-from-histsoc` and
hold the impact model, climate model, W5E5 bias adjustment and default sensitivity
experiment fixed. Use 1995–2014 from the same historical run for a 20-year comparison.
Label the full future window. Never turn its mean into a forecast for one year.

[The ISIMIP catalogue](https://data.isimip.org/api/v1/datasets/?simulation_round=ISIMIP3b&sector=water_global&model=watergap2-2e&climate_forcing=gfdl-esm4&variable=dis)
lists WaterGAP2-2e driven by GFDL-ESM4 for all three future paths and the historical
run. It supplies monthly discharge (`dis`), total runoff (`qtot`), soil water
(`soilmoist`) and groundwater recharge (`qr`), and daily discharge. This is one
model pairing. Its differences across scenarios do not measure model agreement.

- Compare the same reach through time. A river integrates upstream flows. Runoff
  describes water generated within a cell. Neither quantity measures drinking water.
- Average rates using the duration of each month. Soil moisture is stored water.
  Recharge is a flux into groundwater. Pumping can still deplete an aquifer.
- Use daily flow for annual maxima. A monthly mean hides short floods. State the
  reference threshold, sample length and counting method when describing recurrence.
  Twenty annual peaks cannot establish a 100-year flood without an additional model.
- Discharge alone gives no inundation outline. Extent needs hydraulic modelling,
  topography and assumptions about channels and protection.

[The fixed-2015 experiment](https://gc.copernicus.org/articles/9/473/2026/)
holds direct human forcing such as land use and reservoir infrastructure at 2015
conditions after a changing historical period. Weather-sensitive water use can still
vary. Demand growth, new dams, operating decisions and future withdrawals require
separate assumptions. These supply indicators alone cannot establish water stress.

## Reproducing the WaterGAP comparison

Run `data-pipeline/.venv/bin/python scripts/watergap.py` from the repository root.
The builder checks 31 ISIMIP SHA-512 digests in `scripts/watergap.sha512`. Allow about
18 GB for the ignored input cache. Run the numerical tests with
`data-pipeline/.venv/bin/python -m pytest scripts/test_watergap.py`.

Use the GFDL-ESM4 / WaterGAP2-2e pairing above, output release 20231122 in v1.10.
Each 1° step samples a 0.5° model cell. Coordinates identify the sample. A neighbouring
tributary might be closer to the pin. Do not add discharge across neighbouring cells,
since they can carry the same upstream water.

For each 20-year window starting in 2021, 2041, 2061 or 2081, average monthly
discharge and soil storage with day weights on the model's 365-day calendar.
Integrate runoff and recharge rates over the selected months. December–February
includes all three months inside the window, without borrowing a year from outside.

For 2041–2060 and 2081–2100, compare each year's largest daily mean discharge
with the 90th percentile of the 20 historical annual maxima for 1995–2014.
Interpolate linearly between the two adjacent ordered observations at rank
1 + 0.90 × 19. Count strictly larger peaks before rounding. A nonpositive threshold
or any missing year prevents a comparison. The nominal 10-year event describes
the reference sample. Short records and tied values limit that interpretation.
