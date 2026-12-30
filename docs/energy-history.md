# World energy from 1800

The [historical energy project](https://github.com/serroba/histeclipse/issues/2579)
starts with world primary energy. Keep the existing [final energy map](energy-metabolism.md)
and its national accounts independent. A reader following a country back past 1990
should be able to see a world benchmark without assigning it to a present-day country.

## What a reader can see

Open **Energy metabolism → World supply**. Choose a dated estimate or drag across the annual
chart. The clock can cross a gap without plotting a zero. The country colours disappear.
Use **Country map** to return to the selection, measure and camera. On a direct link there
is no saved country date, so a date outside the map goes to the nearest endpoint.

- [1800](https://histeclipse.limits.world/?layers=energy&energyView=world&t=1800-06-01T12:00Z)
  has a rounded estimate of about 20 EJ including traditional biomass. Adapted from
  [Erker and colleagues](https://doi.org/10.1186/s13705-019-0193-4), citing Grübler,
  under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Nearly 45 EJ in 1900 and about 100 EJ in 1950 are separate estimates adapted from
  [Bożena Horbaczewska, Energy in economics, p. 2](https://doi.org/10.34659/eis.2026.97.2.1271),
  citing a 2022 study by Smil. © 2026 Economics and Environment. These two estimates remain under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Fuel coverage is unclear.
  They appear as attributed notes in the viewer, outside the annual download.
- [Vaclav Smil, p. 70](https://doi.org/10.13128/Substantia-700) puts traditional biomass
  around half of primary energy in 1900. Adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  The denominators may differ. Never use that fraction to calculate a biomass quantity.
- The [annual chart](https://histeclipse.limits.world/?layers=energy&energyView=world&t=2025-06-01T12:00Z)
  shows Energy Institute Statistical Review of World Energy 2026 figures processed by
  Our World in Data. It uses the [reported total](https://ourworldindata.org/grapher/primary-energy-cons)
  excluding traditional biomass. It converts TWh to EJ by multiplying by 0.0036.
  For watts per person multiply TWh by 10¹² and divide by hours in that year and the
  [World Bank WDI world population](https://data.worldbank.org/indicator/SP.POP.TOTL)
  ([terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets)).
  All 35 population observations from 1990 through 2024 match the map's world denominator.
  If population fails the annual totals remain available.
- Each share uses the sum of the nine categories. In 2022 this sum exceeded the
  published total by 126.3872 TWh, about 0.08%. This was the largest absolute
  difference. Leave the discrepancy visible. We have no explanation for it.

The [US pilot](https://serroba.github.io/histeclipse-earth/releases/us-history-1.0.0/us-history.csv)
covers 124 distinct years from 1635 to 2025. Read the [source notes](https://serroba.github.io/histeclipse-earth/releases/us-history-1.0.0/sources.json)
before using it. Keep the US EIA, UNdata, UNSD and [O’Connor and Cleveland](https://doi.org/10.3390/en7127955)
credits and CC BY 4.0 on the study inputs. The estimates in 1800 cover wind, water
and coal. EIA places wood decade means at 1795 and 1805. EIA changes wood coverage
in 1949 and uses gross heat content. The UN uses net heat content and its coverage
includes additional territories for some flows. Do not combine these columns or
draw them on modern borders.

## Private reconstruction

The [OWID chart](https://ourworldindata.org/grapher/global-primary-energy-by-source)
used on 30 December 2026 has 78 world dates and ten source columns.

| Dates                               | Source of the nine categories other than traditional biomass                                    | Traditional biomass                   |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------- |
| Every decade from 1800 through 1960 | Historical reconstruction by Vaclav Smil, Energy Transitions, second edition, Appendix A (2017) | Same reconstruction                   |
| Each year from 1965 through 2015    | Energy Institute Statistical Review of World Energy 2026                                        | Smil series as processed by OWID      |
| Each year from 2016 through 2025    | Same review                                                                                     | OWID holds the 2015 estimate constant |

Keep 1961–64 and the years between historical benchmarks empty. The annual estimates
of traditional biomass need not be independent measurements. A zero is the value in
the export at its published precision. The series supplies no confidence interval.
Show the source change and the years held constant when reading a value.

The early [catalogue table](https://catalog.ourworldindata.org/garden/papers/2023-12-12/smil_2017/smil_2017.parquet)
labels its columns as direct energy. The current OWID chart reports total energy
supply and adds traditional biomass separately. The older chart address containing
`global-energy-substitution` redirects to this chart. A redirect cannot establish
the accounting basis of an older edition. Substitution would value non-fossil
electricity by the fuel needed in a reference thermal plant. Keep such a series separate.

## Comparing accounts

- **Primary energy** counts inputs before conversion, including fuels and the
  primary equivalents assigned to non-combustible sources by the provider.
  The staged sum includes traditional biomass as its own category. The sum is
  computed only if all ten fields are available. One TWh equals 3,600 TJ.
- **Final energy** counts deliveries to end users. Fuels for power stations
  enter upstream. Adding their electricity output to those inputs would count
  the same energy twice.
- **Useful energy** depends on the end-use conversion, such as heat reaching a room
  or work at a shaft. Neither series gives that conversion efficiency.

There are 35 common date labels with the UN series. For example, the project's
[US EIA world curve](../public/data/great-acceleration.json) gives 639.4 EJ of primary
energy in 2024. It omits much household biomass. The [UN overview](../public/data/energy-metabolism.json)
sums to 380.984 EJ of final energy in 218 reporting areas. Only 186 match the
population rules, covering 243.714 EJ. A shared label does not align fiscal years,
geography or fuels. Do not interpret the difference as losses, energy invested or
energy surplus. Check conversion within a single country's balance where available.

## Source rights and storage

Keep the full ten-category reconstruction **private**. The [Energy Institute guide, p. 16](https://www.energyinst.org/__data/assets/pdf_file/0005/1848245/2609-SR-USER-GUIDE31c.pdf#page=16)
permits reuse of the Statistical Review with credit and edition year. That covers
the review's own figures. [OWID's reuse guidance](https://ourworldindata.org/faqs)
requires checking each provider. Its [Smil record](https://github.com/owid/etl/blob/master/snapshots/papers/2023-12-12/smil_2017.csv.dvc)
lists CC BY 4.0, but the [linked book page](https://vaclavsmil.com/book/energy-transitions-global-and-national-perspectives-second-expanded-and-updated-edition/)
does not establish that licence for the appendix. [OWID's metadata reference](https://docs.owid.io/projects/etl/architecture/metadata/reference/)
describes a default licence for some external records. Confirm reuse or replace
the historical inputs before a public release. Do not publish the post-1965 combined
sum on the strength of the review alone.

Follow [the storage plan](scientific-providers.md#choosing-where-data-lives) and
[#1996](https://github.com/serroba/histeclipse/issues/1996). Keep original files in
the private archive. The compact world supply and population files together
weigh 7,882 bytes. Earth serves the US CSV and its source notes only on request.
Ordinary startup loads none of these data files.

## Offline rebuild

For the public files, restore the mix inputs below and the [total CSV](https://ourworldindata.org/grapher/primary-energy-cons.csv)
and [metadata](https://ourworldindata.org/grapher/primary-energy-cons.metadata.json)
as `tes/tes.csv` and `tes/tes.metadata.json` under the same energy-history archive.
The [writer](../data-pipeline/src/histeclipse_pipeline/world_energy.py) checks all four
digests. Restore the [map population archive](energy-metabolism.md#rebuild-from-the-private-archive)
in `.cache/energy`. Run from `data-pipeline/`.

```sh
uv run histeclipse-pipeline world-energy --out ../public/data/world-energy.json
uv run histeclipse-pipeline world-energy-population --out ../public/data/world-energy-population.json
uv run pytest --no-cov tests/test_world_energy.py tests/test_world_energy_population.py
```

### Private staging

Restore the two inputs in `data-pipeline/.cache/energy-history/owid/` as
[world.csv](https://ourworldindata.org/grapher/global-primary-energy-by-source.csv)
and [world.metadata.json](https://ourworldindata.org/grapher/global-primary-energy-by-source.metadata.json).
The web addresses are mutable. Check the [pinned digests](../data-pipeline/src/histeclipse_pipeline/energy_history.py)
before using a new edition. Review all ten linked indicator records, units, missing
entries and provenance before changing a pin. Run from `data-pipeline/`.

```sh
uv run histeclipse-pipeline energy-history --out .cache/energy-history/staged/world.json
uv run pytest --no-cov tests/test_energy_history.py
```

The 30 December snapshot produced 17,101 bytes. The output carries both input
digests, the original fuel order and a separate status for traditional biomass.
Rebuild twice and compare bytes. To check the transcribed history, match all
221 non-empty cells of the Smil catalogue table by world year and fuel before
converting units. The parquet SHA-256 is
`322561ebb546dd75746e7c1a03907bd64e89167f4f462e4d6a11f8a8c578a365`.
This checks transcription within OWID, without independently validating the reconstruction.
To roll back, restore the earlier private files and matching pins together.
