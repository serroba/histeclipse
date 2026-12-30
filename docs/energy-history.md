# World energy from 1800

The [historical energy project](https://github.com/serroba/histeclipse/issues/2579)
starts with world primary energy. Keep the existing [final energy map](energy-metabolism.md)
and its national accounts independent. A reader following a country back past 1990
should be able to see a world benchmark without assigning it to a present-day country.

## What a date represents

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

Keep this combined file **private**. The [Energy Institute guide, p. 16](https://www.energyinst.org/__data/assets/pdf_file/0005/1848245/2609-SR-USER-GUIDE31c.pdf#page=16)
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
the private archive. Once cleared, keep the compact world history and credits in
the viewer. Use Earth for optional national detail on request. No new runtime
requests, published data, provider pin changes or paid services in this step.

## Offline rebuild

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
