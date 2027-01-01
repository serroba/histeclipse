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

## Human and animal labour

Choose **World supply → Labour** or [open 2024](https://histeclipse.limits.world/?layers=energy&energyView=labour&t=2024-06-01T12:00Z).
Only [world.csv](../public/downloads/labour/world.csv) follows the shared year.
Employment hours are time. Estimating mechanical work would also require
measured power and active duration. Keep fuel, food and feed in their own accounts.

The [source notes](../public/downloads/labour/README.txt) identify each edition,
table, transformation and licence. To reproduce the world selection, take
the World rows for 2005–2024 from the November 2025 ILO modelled estimates.
Use the labels Total, Male and Female in both series. Match the same year and
sex, convert thousands of weekly hours to hours, and preserve the reported
mean per employed person. The two private input digests from 30 December 2026 are

- HOW_2TOT_SEX_NB_A `600d7291225778f10ffaa79a447bc63c03b59674b674eeafa86ae90e596f9377`
- HOW_2EMP_SEX_NB_A `9f498df694856b040e0ba7d0cdb8f21e0cbc2ebb9ca2b7ad80ffa9762012fdbd`

Expanding either comparison loads its CSV once and gives it a separate slider.
Use the 24 complete series in Penn World Table 11.0 for [annual hours](../public/downloads/labour/hours-24.csv).
For [farm work](../public/downloads/labour/farm-work.csv), use Figure 11 annual shares
of physical output and check against Figure 10 over all 88 complete years.
The source notes describe how to preserve both the date discrepancy and the
distinction between mechanical output and fuel input.

The US farm examples distinguish animal counts, hours per animal and
hours worked by teams. Check the working-ox column against the printed
US row on page 619. For the 1921 survey, divide only the four haying tasks
by two. Preserve the differing Ohio hours in the source notes.
The 482 annual hours per head in Table 23 weight farms equally.
For the [Vermont trial](../public/downloads/labour/brattleboro-work.csv),
multiply force by distance for each measured pass before adding work.
Keep both Gilmore manufacturing samples under CC BY-SA 4.0. Preserve
historical labels and skip missing years. The [February 1795 roll](../public/downloads/labour/presidents-house.csv)
counts credited days. Preserve the note on enslavement and payment.

The [electricity sensitivity check](../public/downloads/labour/README.txt)
uses the March 2021 archive, the two Annex groups and the Figure 4 fits.
Retain the published series in the chart. The archive begins in 1970.
No private workbooks, thesis extracts or external providers are needed.

Run `pnpm exec vitest run src/data/labour.test.ts src/features/energy/energy.dom.test.ts`.
Check the gap, country return and on-demand requests locally with
`pnpm test:e2e --project=desktop --project=mobile e2e/energy.spec.ts` and
`BASE_URL` unset. Restore the downloads, sources and reader together on rollback.

## World food supply

Open **Energy metabolism → World supply → Food supply** or start with
[2024](https://histeclipse.limits.world/?layers=energy&energyView=food&t=2024-06-01T12:00Z).
FAO estimates dietary energy available in kilocalories per person per day.
Food can go uneaten and people have unequal access to it. Keep these estimates
separate from recorded intake, dietary requirements, mechanical work and fuel use.

The chart reads the [downloadable CSV](../public/downloads/food/availability.csv)
only on entry. Each line uses FAOSTAT World (5000, M49 001), Grand Total 2901,
element 664. The two editions differ in [methods and population](https://files-faostat.fao.org/production/FBS/Key%20differences%20between%20new%20and%20old%20FBS%20June2022%20.pdf).
The earlier series covers 1961–2013. The current series covers 2010–2024.
[Compare 2010](https://histeclipse.limits.world/?layers=energy&energyView=food&t=2010-06-01T12:00Z)
to see both estimates. The current figures are 17.54–20.81 kcal lower in the
four shared years. Do not join the lines or correct one from the other.
Leave the clock where it is outside coverage and offer a jump to the nearer end.

The [download notes](../public/downloads/food/README.txt) give credits, permissions,
units, flag definitions and the sign of stock changes. Repeated harvests can cover
a field more than once. Crop production, feed and the wheat supply account measure
different flows. Keep the source residual separate from the balance check. Livestock
inventories cannot establish work performed. The [evidence review](https://github.com/serroba/histeclipse/issues/2621)
keeps regional reconstructions, external population, employment, conditional margins
and raw exports private.

### Rebuild and verify food downloads

The approved historical archive keeps the reviewed FAOSTAT inputs and extraction
scripts in `data-pipeline/.cache/energy-history/food/`. Restore the three
[pinned snapshots](../public/downloads/food/sources.csv) under `balances/` (FBSH and FBS)
and `crops/` (QCL). Follow the archive READMEs to restore the supplementary controls.
From the repository root, rebuild the selected World rows offline.

```sh
archive=data-pipeline/.cache/energy-history/food
(cd "$archive/balances" && python3 -B extract.py)
(cd "$archive/crops" && python3 -B extract.py)
(cd "$archive/audit" && python3 -B select_rows.py && python3 -B audit.py)
sh "$archive/review/check.sh"
(cd "$archive/review" && shasum -a 256 -c review.sha256)
diff -r -x '*.zip' "$archive/review/world" public/downloads/food
cmp "$archive/review/food-world-1961-2024.zip" public/downloads/food/food-world-1961-2024.zip
```

Without the private archive, verify the published files directly.

```sh
(cd public/downloads/food && shasum -a 256 -c SHA256SUMS && unzip -t food-world-1961-2024.zip)
pnpm exec vitest run src/data/foodSupply.test.ts src/features/energy src/data/dataPage.test.ts
```

For a new edition, check changes to definitions, terms, flags, differences, coverage
and the chart scale before updating the source manifest and hashes. Replace only the
reviewed World tables and credits. Check the ZIP contents against the unpacked files.

## Wood fuels

Open [Wood fuels in 1961](https://histeclipse.limits.world/?layers=energy&energyView=biomass&t=1961-06-01T12:00Z).
The two plots share a date. Keep their scales and units separate. The [world CSV](../public/downloads/wood-fuels/world.csv)
preserves the 1961–2025 FAO estimates for wood removed for fuel in solid m³ under bark
and charcoal production in tonnes. Wood for charcoal is already in removals. Both series
include industrial uses. Neither tells us how much fuel households burned. Use the
published World rows even when the available countries do not sum to them.
Retain the [FAO citation, CC BY 4.0 terms, definition changes and snapshot hash](../public/downloads/wood-fuels/README.txt).

At [1800](https://histeclipse.limits.world/?layers=energy&energyView=biomass&t=1800-06-01T12:00Z)
leave the world wood quantity blank. The [land-use reconstruction](https://doi.org/10.5194/gmd-13-5425-2020)
credits some wood from clearing against demand before explicit harvest. Harvest alone
cannot identify fuel use. Keep the underlying grids and calculations private pending
[matched inputs and rights review](https://github.com/serroba/histeclipse/issues/2607).

For northwestern and central Europe only, [table 3 of McGrath and colleagues](https://doi.org/10.5194/bg-12-4291-2015)
cites a 1500–1830 estimate of 2–2.5 kg per person per day. Adapted under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), © 2015 the authors.
Multiply by 365 and by 14.7 MJ/kg for 20% moisture by mass or 19 MJ/kg for oven-dry
wood, then divide by 1,000 for GJ before stove losses. The original weight basis is
unclear. Neither scenario establishes a dated world value.
[Forest Research net heat values](https://www.forestresearch.gov.uk/tools-and-resources/fthr/biomass-energy-resources/reference-biomass/facts-figures/typical-calorific-values-of-fuels/),
Crown Copyright, courtesy Forestry Commission (undated), under the
[Open Government Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

The [national file and notes](https://histeclipse.limits.world/data/#wood-fuels) use UNdata,
United Nations Statistics Division, Energy Statistics Database 1.2 and Energy Balances 1.0.
Follow the [Earth release instructions](https://github.com/serroba/histeclipse-earth#national-biomass).
Only 54,292 of 56,072 observations match a reporting area and year with total final energy.
These six products cover 212 areas unevenly across 1990–2024. Preserve each conversion
factor and status flag. The XML marked `Test=true` agrees with the same service’s CSV.
That check cannot establish independent accuracy. Treat these data as provisional.
Blanks mean missing observations. Household use is a subset of final use. Do not sum
production, conversion and consumption, infer traditional use from product labels,
or add these records to the existing balances.

To rebuild, restore the reviewed [FAOSTAT ZIP](https://bulks-faostat.fao.org/production/Forestry_E_All_Data.zip)
under `data-pipeline/.cache/energy-history/biomass/fao/`. The live URL can change.
From `data-pipeline` run the following commands.

```sh
uv run histeclipse-pipeline wood-fuel --out ../public/downloads/wood-fuels/world.csv
uv run pytest --no-cov tests/test_wood_fuel.py
```

Review changed definitions, years, flags, notes and permissions before changing the pin.

## World electricity generation

[Open the electricity account](https://histeclipse.limits.world/?layers=energy&energyView=electricity&t=1900-06-01T12:00Z).
The two charts have independent scales. The clock, selection and view survive a
change of account. The figures count annual world generation in TWh.

| Years     | Source and processing                                                                                                                                                                                  | Boundary and publication                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1900–1959 | © 2023 The Authors, [Pinto and colleagues](https://doi.org/10.1016/j.energy.2023.126775), [table B10](https://ars.els-cdn.com/content/image/1-s2.0-S036054422300169X-mmc2.xlsx), via Our World in Data | Selected the authors’ reconstructed world production, 60 estimates. Early coverage is uneven. Some years include interpolation without flags. |
| 1960–1984 | [Input inventory, table A1](https://ars.els-cdn.com/content/image/1-s2.0-S036054422300169X-mmc1.docx) identifies IEA production inputs from 1960.                                                      | Leave blank. The combined export still follows B10 through 1984 despite the general 1965 transition date. No extrapolation.                   |
| 1985–2025 | Energy Institute Statistical Review of World Energy 2026 via Our World in Data, separate review table                                                                                                  | 41 annual gross figures, before station use. Credit the edition. Combined exports can switch providers again.                                 |

[Article terms](https://eprints.whiterose.ac.uk/id/eprint/196240/) and the
[publisher’s standard agreement, p. 2](https://legacyfileshare.elsevier.com/em/standard-cc-by-jpla.pdf#page=2)
support using the authors’ own published supplement under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
This assessment covers only the reconstructed aggregate. Keep underlying country
tables private. Exclude consumption and fuel shares even for earlier years because
they can depend on later IEA losses, own use and fuel mixes. [OWID’s merge](https://github.com/owid/etl/blob/master/etl/steps/data/garden/energy/2026-06-30/electricity_mix.py#L569)
fills missing values across providers. Check each series on a revision.

The authors target alternator output. Some early inputs such as the
[US Census series](https://www2.census.gov/library/publications/1975/compendia/hist_stats_colonial-1970/hist_stats_colonial-1970p2-chS.pdf#page=10)
report net production. Check the 60 rows against B10, Folha2 CN15:CO74
(maximum relative difference below 0.000007%). Compare the same dates without
interpolation with [UN world supplies](https://unstats.un.org/unsd/energystats/pubs/documents/Series_J_No_1.World_Energy_Supplies-1929-1950.pdf#page=37)
for 1929, 1937, 1949 (PDF p. 22) and 1950, and [UN Statistical Yearbook table 124](https://unstats.un.org/unsd/publications/statistical-yearbook/files/SYB12.pdf#page=292)
for 1948 and 1951–59. Divide million kWh by 1,000 to obtain TWh. B10 is
1.99% below the UN figure in 1948 and 0.04–0.63% below in 1951–59.
The 1950 figure is 8.53% higher. The [UN footnote](https://unstats.un.org/unsd/energystats/pubs/documents/Series_J_No_1.World_Energy_Supplies-1929-1950.pdf#page=35)
excludes Northern American industrial generation. Including the reported omission
would reduce the discrepancy to 1.11%. Leave both originals unchanged.

## Matching population and settlement

- For 1800 hold the rounded 20 EJ constant. Divide joules by population and
  31,536,000 seconds. The [Census compilation](https://www.census.gov/data/tables/time-series/demo/international-programs/historical-est-worldpop.html)
  gives outer scenarios of 813 and 1,125 million, about 780 and 560 W/person.
  [HYDE 3.5](https://doi.org/10.24416/UU01-F45D44) gives 960.3 million, about
  660 W/person, with roughly 80 million urban residents. These scenarios vary
  only population. Do not interpret them as confidence limits on energy.
- [OWID population](https://ourworldindata.org/grapher/population) reaches
  10,000 BCE (source −10000, viewer −9999). Leave year zero unresolved.
  Modern borders and overlapping historical states prevent a national join.
  The viewer has decennial HYDE settlement estimates from 1750 to 1940,
  then [UN urban estimates](https://population.un.org/wup/) from 1950.
  Built surfaces from 1985 and night lights from 1992 cannot count residents.
  Never turn an interpolated population into an observation of energy use.
- WDI covers all 61 annual world supply dates. Switching to rounded
  [UN population](https://population.un.org/wpp/) changes rates by at most
  0.57% in 1991. The UN figures for 2024 and 2025 are projections.
- The [national rates](https://serroba.github.io/histeclipse-earth/releases/energy-rates-1.0.0/energy-rates.csv)
  use July US residents including Alaska and Hawaii, from [Census P25-465, table 2](https://www2.census.gov/library/publications/1971/demographics/P25-465.pdf#page=14)
  for 1949 and [HS-1](https://www2.census.gov/about/history/agency-history/innovations/data-collection/pop-clock/statab-hs-01.pdf)
  for 1950–79. WDI matches the count including military abroad for 1960–79,
  lowering the 1968 result by 0.65%. Use WDI from 1980. In 1997 it exceeds
  the rounded Census count by 10,000. The reason remains unclear.
- [Swedish balances](https://serroba.github.io/histeclipse-earth/releases/se-balances-1.0.0/se-balances.csv)
  match WDI from 1970. Using successive year-end counts from [Statistics Sweden](https://www.statistikdatabasen.scb.se/Resources/PX/bulk/ssd/en/TAB4365_en.zip)
  changes the rates by less than 0.008%. International aviation leaves both
  supply and final use in 1990. Wind and hydro are grouped through 1989.
  Bearbetad statistik från Energimyndighetens webbplats. We translated the
  table and calculated annual watts per resident. See [units, conversions and terms](https://serroba.github.io/histeclipse-earth/releases/energy-rates-1.0.0/sources.json).
  Keep earlier dates empty. The 1800 Swedish territory is uncertain and the US
  fuel estimates lack a common national boundary.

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

The [original digitisation](https://github.com/owid/walden/commit/6b03c44601e51e0210baa9bc0d770fab8602f246)
and [metadata migration](https://github.com/owid/etl/commit/912190b5992506b5f7b699754b774b72eefe0641)
trace the source to Appendix A. We found no specific grant for redistribution
or derivatives. Keep calculated shares and rates based on those cells private too.

For a separate production account, the [Shift portal](https://www.theshiftdataportal.org/legal-notice)
permits attributed redistribution. [World production](../public/downloads/energy-production/production.csv)
uses annual Mtoe from [1991 tables by Etemad and Luciani](https://www.theshiftdataportal.org/energy/primary-energy) via theshiftdataportal.org,
accessed 30 December 2026. Seven categories sum to the published total for
1900–1964. Five including biomass and waste have no values. Follow the
[rebuild instructions and CC BY-SA 3.0 terms](../public/downloads/energy-production/README.txt).
Retain peat, reported zeros and blanks. This cannot replace missing supply figures.

Follow [the storage plan](scientific-providers.md#choosing-where-data-lives) and
[#1996](https://github.com/serroba/histeclipse/issues/1996). Keep original files in
the private archive. The compact world supply and population files together
weigh 7,882 bytes. Generation adds 1,968 bytes. Production and its notes add 11,108 bytes.
Earth serves the US, Sweden and rates downloads only on request.
Ordinary startup loads none of these data files.

## Offline rebuild

Under `data-pipeline/.cache/energy-history/electricity/` restore [generation.csv](https://ourworldindata.org/grapher/electricity-generation.csv),
[generation.metadata.json](https://ourworldindata.org/grapher/electricity-generation.metadata.json)
and [ei.parquet](https://catalog.ourworldindata.org/garden/energy_institute/2026-06-30/statistical_review_of_world_energy/statistical_review_of_world_energy.parquet).
The [generation writer](../data-pipeline/src/histeclipse_pipeline/world_electricity.py)
pins all three files and requires one positive value per selected year.

For supply, restore the mix inputs below and the [total CSV](https://ourworldindata.org/grapher/primary-energy-cons.csv)
and [metadata](https://ourworldindata.org/grapher/primary-energy-cons.metadata.json)
as `tes/tes.csv` and `tes/tes.metadata.json` under the same energy-history archive.
The [writer](../data-pipeline/src/histeclipse_pipeline/world_energy.py) checks all four
digests. Restore the [map population archive](energy-metabolism.md#rebuild-from-the-private-archive)
in `.cache/energy`. Run from `data-pipeline/`.

```sh
uv run histeclipse-pipeline world-electricity --out ../public/data/world-electricity.json
uv run histeclipse-pipeline world-energy --out ../public/data/world-energy.json
uv run histeclipse-pipeline world-energy-population --out ../public/data/world-energy-population.json
uv run pytest --no-cov tests/test_world_energy.py tests/test_world_energy_population.py tests/test_world_electricity.py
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

## Energy and society

[Download eight tables](../public/downloads/energy-society/tables.zip) or read the
[credits, methods and terms](../public/downloads/energy-society/sources.txt).
The comparisons open inside the existing accounts. Their year controls leave the map,
its selected country and the globe date alone. Each chart reads its CSV on first use.

- [Primary supply](https://histeclipse.limits.world/?layers=energy&energyView=world&t=2021-06-01T12:00Z)
  offers 24 EU27 end uses and a separate world fossil return. Compare final and useful
  amounts within each use. Cooling measures heat removed. Reconcile totals by summing
  the two flows separately before division. The fossil example uses 100 − 100/R for a
  source at the stated return R. An average of product returns cannot recover the sum
  of product energy costs. Capital is excluded.
- [Food supply](https://histeclipse.limits.world/?layers=energy&energyView=food&t=2024-06-01T12:00Z)
  keeps the original Food Balances chart. The separate dietary comparison uses three
  indicators from the same FAO Food Security release. Preserve estimated flags, the
  unpaired 2025 gap and the nine US periods. Averages cannot establish individual intake.
- [Wood fuels](https://histeclipse.limits.world/?layers=energy&energyView=biomass&t=0100-06-01T12:00Z)
  describes dry fuel assumptions for 100 CE. In Table 1 the low population is 55 million.
  Footnote 1 appears as an extra digit in the spreadsheet. Use the typeset table and text.

Check the published extracts with `shasum -a 256 -c SHA256SUMS` from
`public/downloads/energy-society`. The ZIP contains those same files. No private
workbooks or institutional records are included.

### Comparing expenditure, output and living standards

The [six comparison tables](../public/downloads/energy-society/indicators.zip)
include their own checksums and [method notes](../public/downloads/energy-society/indicators.txt).
They open only on request. Keep US highway spending and European government
functions in financial units. The European sample retains 733 national and 13
EU aggregate years that reconcile across all three totals. Never add the EU
to its members. The productivity cases vary the GDP or energy convention.
Recovery dates use five benchmarks for each of GDP and supply. The seven-country
sample pairs living standards with governance intervals, leaving 2001 governance
blank. These examples do not establish a mechanism of social collapse.

## Societal accounts

[Open the accounts](https://histeclipse.limits.world/accounts/) from World supply,
Food or Biomass. The page requests one CSV per selected view. Changing the account
keeps the globe's date separate. The [source notes](../public/downloads/accounts/sources.txt)
give the dates, geography, units and reuse terms for each of the 23 tables.
The ZIP holds those same tables with their notes and SHA-256 checksums.

Each [profile](../public/downloads/accounts/profiles.csv) has eight dimensions.
Western and Eastern Han remain distinct. An entry marked Limited can be local,
qualitative or prescriptive. All eight topics have examples, often from different
periods. A model domain, a settlement and a polity can have different populations.
No comparison ranks societies or infers collapse.

- Compare US primary consumption with the sum of end use and electrical losses.
  Keep the small signed difference due to heat factors. Leave earlier per-person
  rates blank. End use cannot establish equipment efficiency.
- Count inventory changes when comparing production with net exports. The two
  FAO wheat editions use opposite stock signs. The dietary experiment uses the
  separate world requirement series and hypothetical supply reductions.
- Preserve UK coal in its original historical tons, with all Ireland included.
  Inland consumption in metric tonnes has a different period and definition.
- For materials, compare successive stocks with additions less retirements.
  Keep the rounding allowance and leave the initial change blank. Road work
  measures an equivalent area. It does not determine the mass of material reused.
- The lamp comparison holds emitted lumen-hours constant. It does not infer
  household adoption, expenditure or lighting levels in a room.

[Historical records](https://histeclipse.limits.world/accounts/#records) groups entries by question and place.
The time and place belong to each row. A value must retain its qualifier, especially for
an upper bound or a roster. Where no amount is recorded, leave both number and unit
empty. A stock of grain can support a transfer without a new harvest. A reported repair
period gives no measure of labour without attendance. Keep the conflicting Western Han
repair descriptions together. The Roman troop roll and the wheat issue are separate
tablets. Tikal plant finds count archaeological contexts across phases.

Each profile links to the corresponding question, for example
[materials](https://histeclipse.limits.world/accounts/#records/materials) or
[outcomes](https://histeclipse.limits.world/accounts/#records/outcomes).
Keep conditional inspections separate from observed repairs and food relief from
mortality. The Roman lead sum covers three objects. Han motive power has no
measured energy equivalent. The Tikal sediment result is the median of seven
sample means at six depths. It cannot establish drinking water exposure.

The seven CSVs used by the page have simple unquoted fields. Retain that format,
update the archive, and check the source links when revising the accounts.

### Matched physical comparisons

- [Changing borders](https://histeclipse.limits.world/accounts/#borders) uses the
  [population coverage rules](energy-metabolism.md) for Indonesia and Timor-Leste.
  Recalculate the combined rate from the sums. The single pre-2002 balance already
  covers both territories. Never extrapolate the later split.
- [US power and wheat](https://histeclipse.limits.world/accounts/#trade) joins
  2010–2024 annual end use and population with the modern wheat balance by year.
  Gross imports divided by harvest plus imports measure exposure before stock
  changes and exports. Keep the FAO imputations visible and energy separate.
- [Timber growth](https://histeclipse.limits.world/accounts/#timber) pairs the
  all-owner totals from Forest Service tables 34 and 35. Compare the same
  region and reference year. Retain all four dates without interpolation.
  A national surplus can coexist with a regional deficit.

The [download notes](../public/downloads/accounts/sources.txt) give column
definitions, source editions, rights and rounding checks. On refresh, verify
the world totals against the viewer and both partitions independently. Run
`pnpm exec vitest run src/data/worldEnergy.test.ts src/data/societalAccounts.test.ts`.

### Reviewing missing evidence

[Evidence gaps](https://histeclipse.limits.world/accounts/#evidence) groups 62 incomplete
calculations under six questions. The two Western Han entries distinguish a field force
from a proposed garrison. The [review table](../public/downloads/accounts/evidence.csv)
retains the observed quantity, what it measures, what is missing and the source pair.
Never fill either blank from a delivery, requirement or difference between totals.

For [wheat uses](../public/downloads/accounts/wheat-uses.csv), keep the four overlapping
years twice, keyed by edition and year. Distinguish a missing row, a blank cell and
a reported zero. The sum of reported uses is partial whenever any use is missing.
Only compare all seven uses with domestic supply when every component is present.
The companion raw-wheat series is a separate check in tonnes. The source notes give
the three archive digests, filters, original units and conditions for reuse.

## Comparing societies

Start with [the 3D globe in 1850](https://histeclipse.limits.world/?layers=empires,energy&energyView=societies&t=1850-06-01T12:00Z&cam=54,10,1.94&yw=1800,1914).
Use **Compare on the 3D globe** in Energy metabolism, or open the historical
comparison from States and empires. Scrub the globe’s Years bar or use its
arrow keys to move one year at a time. At medium speed, Play advances one year
per second for modern countries, four for industrial history and two for world
supply. For sparse early records it visits dated stops. Scrub between them to
inspect a gap. Other active records can change the playback speed.

On a time window of 400 years or less, look below the slider for dates in
the current record. Teal dots mark annual series, gold diamonds flag changes in
coverage or accounting, and violet marks show individual estimates, dated
evidence and periods. A **⁺** groups nearby dates. Tap a year or focus it and
press Enter to read what changes. Choose a date to pause there without changing
the zoom. Escape closes the list without moving the clock.

In Explore or Search, try [industrial Britain](https://histeclipse.limits.world/?explore=industrial-energy),
[Rome](https://histeclipse.limits.world/?explore=rome-fuel),
[power per person in Denmark](https://histeclipse.limits.world/?explore=denmark-energy),
[Denmark and Sweden](https://histeclipse.limits.world/?explore=compare-energy),
[world spikes](https://histeclipse.limits.world/?explore=energy-spikes),
[missing records](https://histeclipse.limits.world/?explore=energy-coverage)
or [the world’s fuel mix](https://histeclipse.limits.world/?explore=world-fuel-mix).
A display you choose takes precedence over the suggested one. From a pin, use
**Why here?** to check the reporting area or nearby historical evidence.
Browser Back returns to the starting view.

Open **Compare over time** for a shared calendar chart. Its solid teal and
dashed gold lines follow the two readings in the sheet. Tap the plot or focus
it and use the arrow keys to move the globe year. Home and End visit the ends
of the record. A break marks missing years or a change of coverage. On the
modern map, a local estimate may appear beside a blank chart value because
the chart uses the original UN series and requires a matching population for
W/person. **Close chart** keeps the selected year. For alignment by peak or
formation use [Compare societies](https://histeclipse.limits.world/compare/).
An offset there can stand for two different calendar years.

### Following Sweden through time

From 1850 open **Follow Sweden through time**. Visit Sweden in 1915, after
the last shared reconstruction, then open the 1970 national balance. In
**Explore energy chapters**, compare delivery to users in Denmark and Sweden
in 2023. Production, night lights and electricity answer different questions.
The links name the place, year, basis and units before you move. The chapter
about Rome uses fuel scenarios. No line joins the ancient evidence, the
industrial estimates, primary balances and final use.

Copy a question’s link to share the destination. **Back to 1850** restores
the original view, including its time zoom and choice of inputs. Opening a
shared chapter without a previous view offers a dated starting point.

Pick another period to move to its region, or tap a reading to centre the camera
on its location. In 1915 England and Wales stays listed with its end date while
Sweden continues in the same colour. **Return to 1914** brings both readings
back in place. Open **Measure, display and areas** to change the comparison.
On a phone, **Show map** keeps the pair, year and units beside the globe.
**Back to energy** restores the view from which the comparison opened.

Columns rise from the surface. Their height in Earth radii is 0.12 times
the square root of the rate divided by 2,000 W/person or 350 GW, respectively,
with the division inside the square root. Rotate the globe to see them in
profile. Use the numbers to compare values at different viewing angles.
A zero has a cap at the surface. An absent value has no column. Modern
reporting areas use 2024 label positions where available. England and Wales
and Sweden use fixed regional anchors. The borders give historical context
and never change the area used for a calculation.

For 1990–2024, use **All spikes** to see mapped final consumption.
**No labels** clears the two names for an unobstructed view. **Pair only**
isolates the two reporting areas. **Classic columns** restores the terrain
and blue columns. **Coverage** replaces heights with availability dots and groups the two lists by the selected year’s status. Use **Fit globe** after zooming in. **Follow this pair
through time** visits four dates on the same clock.

Each spike locates a reporting area approximately. Its height and tip
colour follow the square root of the rate. At half the reference height,
the rate is a quarter of the reference value. Colours saturate at 10,000
W per person or 3,000 GW. Taller spikes continue to grow. Dashed spikes
with cyan dots and ≈ mark [approximate per-person rates](energy-metabolism.md#approximate-rates-on-the-globe).
Open **Estimate** below a reading for the reporting period or territory
mismatch. Classic columns use cyan tips. The mapped count includes estimates
and excludes unlocated records and missing values.

Violet pins locate selected accounts approximately. Read the dated evidence
to distinguish a proposal, a transfer and a model from measured consumption.
The [British ports in 1700](https://histeclipse.limits.world/?layers=empires,energy&energyView=societies&t=1700-06-01T12:00Z&cam=53.3,-1,1.52&yw=1700,1800)
show shipments and imports that may overlap. Han capitals locate registers
for their reporting areas. For Rome the outline follows the study map.
Its western limit conflicts with the population text. At Tikal, 850 is an
endpoint of two periods. The two locations cannot establish a forest trend.

The [national accounts](https://histeclipse.limits.world/?layers=energy&energyView=accounts&t=1970-06-01T12:00Z&cam=56,-40,3.8&yw=1949,2025)
place US primary consumption and Swedish supply on a separate globe view.
Use the menu to switch to UN final energy. A decade change is withheld
where the series crosses a documented change of scope or population source.

The global ring shows the shares of primary supply by fuel from 1965 to 2025. An arc has no geographical meaning. Each share uses the sum of
the components, while the annual power figure uses the published total.

[Compare societies](https://histeclipse.limits.world/compare/) opens separately so
the globe keeps its camera, layers and year. Share the resulting URL to reproduce
the selected areas, dates, units and alignment. The final energy view reads the
same UN balances and keeps only matched populations for per-person charts. The
world view reads the Energy Institute series, with 1800 kept separate. Primary
supply includes conversion inputs that cannot be added to final use.

- Annual power equals joules divided by seconds. A decade change is 100 times
  the ratio of the end and start rates minus 100. Require all eleven observations,
  a positive base and no change in reporting scope. A peak uses the first
  maximum of the chosen measure in the complete displayed window.
- The formation comparison uses calendar offsets from the creation of
  [Czechia and Slovakia](https://www.un.org/en/about-us/member-states/czechoslovakia)
  and [South Sudan](https://www.un.org/en/about-us/member-states/south-sudan).
  Earlier observations are excluded. South Sudan has no figure in year zero.
  These anchors describe states and cannot date a civilisation.
- Historical cards have independent observation selectors. The coal and
  wood equivalents vary assumptions about heat input. Grain, traction,
  timber growth and food remain outside those calculations. Never add
  charcoal to the wood used to make it or labour to the food that sustained it.
- Rebuild the small set of common US and Swedish observations with
  `python3 scripts/compare_snapshots.py /path/to/histeclipse-earth/docs/releases`.
  Keep [credits and limits](../public/downloads/comparison/sources.txt) with it.
  Detailed tables remain on Earth. US wheat loads only for US comparisons.

Open **Energy imports and fuel mix** on either area to read the same pinned
Earth release as the map. Check the reporting code and exact final TJ for the
selected year. Show gross imports divided by primary production plus imports
only for reported, nonnegative amounts with a positive sum. Both raw terms
and signed flows retain their own flags. Carrier shares use final consumption
as their denominator. Neither measure is a share of world primary supply.

### Reconstructing the industrial transition

[Compare England and Wales with Sweden](https://histeclipse.limits.world/compare/?view=industry&year=1800)
from 1800 to 1914. Use the licensed
[Rubio-Varas and Muñoz-Delgado v2 dataset](https://data.mendeley.com/datasets/dx7fwfj28g/2).
Keep its workbook private. Run `python3 scripts/industrial_comparison.py /path/to/workbook.xlsx`
to rebuild the on-demand [extract](../public/downloads/comparison/industry.csv).
The original study includes food and feed in the total. Keep that definition
apart from national statistics and the UK-wide coal retention calculation.
A blank for wood in England and Wales from 1851 interrupts the reconstruction
of the total while coal continues. Share the [credits](../public/downloads/comparison/sources.txt)
with any reuse.

The globe continues the Swedish reconstruction alone through 1969.
We withhold later English and Welsh figures pending a check on fuel coverage
by territory. The new national balances start independently. Never calculate
a change between Sweden’s reconstruction and national accounts.
