# How much energy reaches people and businesses?

The [country record](https://github.com/serroba/histeclipse/issues/2564) starts in 1990.
Choose **World supply** for the [historical estimates and annual primary energy](energy-history.md).
**Country map** returns to the selected country, measure, year and zoom.
This is the source and accounting review for [#2565](https://github.com/serroba/histeclipse/issues/2565)
and [#2566](https://github.com/serroba/histeclipse/issues/2566). The 1990–2024 map and country histories use a local overview.
The [country balances](https://serroba.github.io/histeclipse-earth/releases/energy-1.2.0/manifest.json)
are available from Histeclipse Earth. The overview and detail use the same edition of UNdata.

## Explore the record

On Earth open **Layers → People → Energy metabolism**. Keep the current year, or use
the named endpoint if the clock is outside the record. Play the years, pause and tap a
country. **Watts per person** and **Total (TJ)** have separate scales. Each tick gives
the lower limit of a colour. Grey marks a missing figure, including a total without a
matching population when looking at watts. The coverage line uses the World Bank world
population for that year. The map uses the same 2024 outlines as the national carbon map.
Use the country list for a reporting area with no separate outline.

Drag the chart or use its arrow keys to change the year on Earth. **Home** and **End**
reach the endpoints. A gap offers a year with a reading. **Electricity, heat and fuels**
opens the balance for the selected area. Changes of year use that same file. The
**Coverage and source notes** section explains the edition and coverage limits. A
link such as `?layers=energy&t=2023-06-01T12:00Z&energyArea=DNK&energyBy=total&cam=56,10,3`
opens with Denmark selected. The country, year and measure survive a reload.

### Follow societal metabolism

[Power (GW)](https://histeclipse.limits.world/?layers=energy&energyArea=CHN&energyBy=power&t=2024-06-01T12:00Z)
shows the average rate of final energy use. Multiply the reported TJ by 1,000 and divide
by the number of seconds in the calendar year. The approximation sign marks fiscal
or mixed calendars, where we divide by a mean Gregorian year of 365.2425 days.
A missing population prevents a per-person comparison but can leave power available.
Growth in either rate is the percentage change since the first continuous reading
under the same coverage. Missing years, changed source notes and the 2011 change
in France start new runs. A zero baseline has no percentage change.

Choose **Compare on Earth → States and empires** to see the borders at that date.
The readout stays with the reporting area. **Back** restores its chart, date and camera.
From the active **States and empires** row in Layers, choose **Explore energy use**
for 1990–2024. A pinned place uses 2024 outlines. Other dates offer **World energy and
historical accounts**. The dated examples link to public society profiles. The examples
are independent of the pin and never assign an energy rate to a historical border.

**World supply** gives the average commercial primary rate in TW. Divide reported
TWh by 8,760 hours or 8,784 in a leap year. The annual comparison starts in 1965.
The fuel chart retains EJ and the latest observation has a dated shortcut. Country
final rates cannot be summed or divided by that primary total to obtain national shares.

[World shares](https://histeclipse.limits.world/accounts/#primary) compares like with like
for 2015–2025. Use the Energy Institute total in both numerator and denominator.
The seven regions form one partition. The 79 named areas and twelve groups form
a separate partition. Leave both signed rounding differences visible.
[Why totals differ](https://histeclipse.limits.world/accounts/#reconciliation) compares
the UN domestic sum against the world series from 1990 through 2024. Adding
reported international transport fuels back to domestic supply tests one
boundary. Many balances omit one or more terms. Do not fill the remaining gap.

### Make a comparison

**Compare the same areas** holds the group fixed. The 147 reporting areas have energy
and population figures every year with no recorded source or boundary notes. Changing
membership accounts for about 96% of the increase in covered energy from 1991 to 1992.
The fixed group covers 52.01% of world population in 2024.

In **Electricity, heat and fuels**, choose **Where does the energy go?** to compare
carriers and sectors either side of the final total. Each country keeps the same scale
through time. **Electricity supply** compares gross generation and imports against
exports, energy sector use, network losses and deliveries. Grey shows the difference
between those sides. Of 3,098 area-years with all six figures, 658 agree within 0.003 TJ,
allowing for rounding each input to 0.001 TJ. A missing figure hides the grid diagram.
The tables retain available values. See **Electricity balance** for a separate
account using signed plant flows. It includes electricity consumed by heat plants
in the net plant figure. Counting that input twice would overstate losses.

Start with **Supply and trade**, follow **Conversion and losses** and **Final and
non-energy use**, then open **Where does the energy go?** to see how end users divide
the final total. **Combined heat and power** and **Heat balance** appear where the
area has relevant figures. Keep the same step selected while changing years.

From a country, open **Compare on Earth** to visit night lights, extraction or territorial
emissions. The return button restores the country, camera and original year during this
visit. Night lights begin in 1992. For earlier years the button names the jump. Areas
without a matching outline may have no corresponding national carbon figure.

## What we count

Use the national balance's **final energy consumption**. This is energy delivered to end users
for energy purposes, including transport and industry. The Great Acceleration curve measures
primary energy further upstream. A rise or fall in either series alone says little about
household living standards.

- Start with the published total. When checking it by carrier, add delivered electricity,
  supplied heat and fuels used directly only if the split is complete. Sector totals are
  another breakdown of that same energy. Electric heating already appears under electricity.
- Production, imports, exports, international marine and aviation bunkers and changes in
  stocks belong to the supply account. Domestic transport counts towards final use.
  Keep transformation, energy industries' own use, distribution losses, non-energy uses
  and statistical differences separate. Record any discrepancy before applying a rounding
  tolerance. Never turn an unexplained residual into waste heat.
- For example, suppose a combined heat and power plant takes 100 TJ and produces 30 TJ
  of electricity and 50 TJ of heat. Network losses are 2 and 5 TJ. Another 7 TJ of imported
  electricity reaches users, who also burn 10 TJ directly. Final use is 35 + 45 + 10 = 90 TJ.
  The plant's fuel has already been accounted for. Exports or imports of electricity alone
  cannot tell us where a particular household's electricity came from.

Average watts per person are annual TJ × 10¹² divided by elapsed seconds and the matching
population. In a 365-day year, 8.76 MWh per person gives 1,000 W. In a leap year it takes
8.784 MWh. Use the actual reporting interval. The calculator takes the **start** year and
month, so July 2023 through June 2024 includes 29 February.

Keep each number's source, period and status. A reported zero remains zero. Retain the UN
estimate flag and notes. A missing or suppressed value has no numeric value. Preserve any
published reason for suppression. Omit the rate for an unknown or invalid denominator, but keep
the energy. Label rates and covered sums as calculations. Break trends at gaps, revisions of
scope and changes in method. Never interpolate an absent observation.

## Which energy series to use

Use the United Nations Statistics Division (UNSD) [UNdata Energy Balance flow, version 1.0](https://data.un.org/WS/rest/dataflow/UNSD/DF_UNData_EnergyBalance/1.0?references=all).
It gives a common unit across fuels and separates energy use from feedstocks. The SDMX key is
`REF_AREA.COMMODITY.TRANSACTION.UNIT`. Select `.B09_TE.B25_FEC.HSO` for all areas, all products,
final **energy** consumption in TJ. The broader `B24_NA` includes non-energy use (`B52_11`).
Never add the renewables memo (`B10_RE`) to the product total.

### Coverage checked on 30 December 2026

The [availability query](https://data.un.org/WS/rest/availableconstraint/UNSD,DF_UNData_EnergyBalance,1.0/.B09_TE.B25_FEC.HSO/all/all?mode=exact&startPeriod=1990)
reports keys and counts for 1990–2024. Replace the commodity and transaction in that URL to repeat each check.
These counts include estimates and say nothing about whether a given value is zero.

| Series in TJ                                    | Commodity | Transaction | Distinct areas | Area-years |
| ----------------------------------------------- | --------- | ----------- | -------------: | ---------: |
| Final energy, all products                      | `B09_TE`  | `B25_FEC`   |            218 |      7,367 |
| Final electricity                               | `B07_EL`  | `B25_FEC`   |            218 |      7,367 |
| Final heat                                      | `B08_HT`  | `B25_FEC`   |             85 |      2,436 |
| Final natural gas                               | `B04_NG`  | `B25_FEC`   |            110 |      3,339 |
| Households                                      | `B09_TE`  | `B50_1231`  |            218 |      7,367 |
| Transport                                       | `B09_TE`  | `B40_122`   |            218 |      7,367 |
| Manufacturing, construction and non-fuel mining | `B09_TE`  | `B26_121`   |            207 |      6,894 |
| Transformation                                  | `B09_TE`  | `B10_08`    |            218 |      7,355 |

Setting both period bounds to one year shows how the reporting areas change.
Compare the [1990 final energy keys](https://data.un.org/WS/rest/availableconstraint/UNSD,DF_UNData_EnergyBalance,1.0/.B09_TE.B25_FEC.HSO/all/all?mode=exact&startPeriod=1990&endPeriod=1990)
and [2024 heat keys](https://data.un.org/WS/rest/availableconstraint/UNSD,DF_UNData_EnergyBalance,1.0/.B08_HT.B25_FEC.HSO/all/all?mode=exact&startPeriod=2024&endPeriod=2024).

| Reporting areas | 1990 | 1992 | 2000 | 2010 | 2020 | 2024 |
| --------------- | ---: | ---: | ---: | ---: | ---: | ---: |
| Final energy    |  178 |  205 |  208 |  211 |  218 |  218 |
| Final heat      |   37 |   53 |   64 |   76 |   83 |   85 |

The rise in the number of records cannot establish growth in heat consumption.
The selection has no world row (`001`). Report a covered sum and the matching population each year.
Check [country notes](https://data.un.org/_Docs/Energy_Statistics_Database_notes_UNdata.pdf)
for changes in territory, reporting period and method. For instance, `251` covers France and Monaco.
Do not silently join this to France alone (`250`). Russia (`643`) has no 1990 key in this selection.

The response and schema have separate pins. Preserve leading zeros in area codes,
`ESTIMATE` (Y/N), `FOOTNOTES` and `UNIT_MULT`. This flow uses multiplier codes 0, 1, 2 and 3 for
units, thousands, millions and billions. Check the actual rows, overlaps, revisions and annual coverage
before publication. Keep missing heat distinct from zero. Supplied heat describes a carrier and cannot
measure all heating in homes. A net transformation balance alone cannot identify gross generation or
trace a particular fuel through the electricity grid.

### Rights and independent checks

- [UNdata terms](https://data.un.org/Host.aspx?Content=UNdataUse) and the [database notice, p. 4](https://data.un.org/_Docs/Energy_Statistics_Database_notes_UNdata.pdf#page=4)
  allow redistribution of data and metadata with credit. Cite **UNdata, United Nations Statistics Division,
  Energy Balances**, the release and access date. Identify our calculations separately. The [commodity
  statistics API](https://unstats.un.org/unsd/energystats/data/UNSD_Energy_Statistics_API_Manual.pdf)
  (`DF_UNDATA_ENERGY`) can check generation and trade. It has different units, multipliers and status codes.
- Compare European countries with [Eurostat complete balances](https://ec.europa.eu/eurostat/databrowser/product/view/nrg_bal_c)
  from 1990, using [energy use](https://ec.europa.eu/eurostat/cache/metadata/en/nrg_ind_fecf_esmsip2.htm)
  (`FC_E`) in TJ for all products, electricity (`E7000`) and heat (`H8000`). [Credit Eurostat](https://ec.europa.eu/eurostat/help/copyright-notice)
  and check third-party and geographic restrictions before any redistribution.
- Check district heat and combined generation against [Danish Energy Agency, Energy Statistics 2023, pp. 14–16](https://ens.dk/media/6308/download#page=14).
  Match gross production, net production and final consumption separately. Page 2 permits attributed quotation.
  Use the report for verification and leave its tables and artwork out of the release.
- Do not substitute [IEA total final consumption, p. 13](https://www.iea.org/files/aec94c37-55fc-43f0-ac0c-9552384a7f26/WORLDBAL_Documentation_July2026.pdf#page=13).
  It includes non-energy use, and international bunkers enter its world account differently from country accounts.

## Population and reporting territories

Use the World Bank’s [World Development Indicators, SP.POP.TOTL](https://data.worldbank.org/indicator/SP.POP.TOTL) for the full history. The [indicator definition](https://databank.worldbank.org/metadataglossary/world-development-indicators/series/SP.POP.TOTL) gives annual midyear estimates of residents in people, regardless of citizenship or legal status. Its 1960–2025 range does not guarantee every country-year. Use the same year for calendar-year energy. Check [fiscal periods](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf#page=1) separately. Australia’s year ends in June and India’s starts in April. Keep the total and withhold watts per person until the period and denominator are aligned.

Pin one release and its checksum. [Revisions can change earlier years](https://datahelpdesk.worldbank.org/knowledgebase/articles/114939-how-are-revisions-managed). Compare overlapping estimates with [UN World Population Prospects 2024](https://population.un.org/wpp/) through 2023. The Great Acceleration curve uses that edition’s medium projection from 2024 onward. Avoid splicing it into gaps.

Reuse `read_wdi` in `data-pipeline/src/histeclipse_pipeline/great_acceleration.py`. It selects economies with a nonempty region in the ZIP’s country metadata and keeps `WLD` separate. Use an explicit list of matched areas on the energy side. [UNdata’s country notes](https://data.un.org/_Docs/Energy_Statistics_Database_notes_UNdata.pdf#page=4) explain departures from [M49](https://unstats.un.org/unsd/methodology/m49/overview/). Check those notes against the chosen edition, keeping the reporting code, years and product scope. Names, map outlines and label positions cannot establish a match.

| Case to test         | Expected result                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Czechoslovakia (200) | [WDI lists Czechia and Slovakia separately in 1990](https://databank.worldbank.org/reports.aspx?country=SVK%2CCZE%2CPOL%2CHUN&source=2). The [1992 balance](https://data.un.org/WS/rest/availableconstraint/UNSD,DF_UNData_EnergyBalance,1.0/.B09_TE.B25_FEC.HSO/all/all?mode=exact&startPeriod=1992&endPeriod=1992) has both successors. The flow has no predecessor row. Leave 1990–91 blank. Test overlapping reports with synthetic data only. |
| Denmark (208)        | Exclude Greenland and the Faroe Islands. Keep their figures separate.                                                                                                                                                                                                                                                                                                                                                                              |
| France (251)         | Account for Monaco and the change in overseas coverage in 2011. Withhold the rate if the populations cannot be matched.                                                                                                                                                                                                                                                                                                                            |
| Switzerland (757)    | Check Liechtenstein’s inclusion for oil separately from other fuels. Flag any mixed coverage.                                                                                                                                                                                                                                                                                                                                                      |
| Taiwan               | [WDI lacks a separate row](https://datahelpdesk.worldbank.org/knowledgebase/articles/114933-where-are-your-data-on-taiwan). Keep any separately reported energy total without a rate.                                                                                                                                                                                                                                                              |

The coverage audit lists missing population and territory or period exclusions separately. For a subset, use only disjoint, matched pairs in both sums. Reserve `WLD` for a comparable world total.

- **Indonesia and Timor-Leste.** [UNSD counts both in Indonesia through 2001](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf#page=2).
  Use the sum of the two WDI populations until then, with an explicit note. From 2002 each
  gets its own balance and population. The [general WDI country note](https://databank.worldbank.org/metadataglossary/world-development-indicators/country/IDN)
  warns of combined data through 1999. We checked this indicator separately. In the pinned ZIP,
  sum `SP.POP.TOTL` for the 22 economies in East Asia and the Pacific outside the high-income group
  using the country metadata. The result equals the `EAP` total in each year from 1990 to 2001
  only when both `IDN` and `TLS` are counted. Repeat this check when updating.
- **Georgia.** [Geostat’s balance coverage](https://geostat.ge/media/63145/Energy-Balance.PDF#page=2)
  from 2013 matches the area under government administration in [WDI](https://databank.worldbank.org/metadataglossary/world-development-indicators/country/GEO).
  [UNSD lists Geostat as a source](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=38).
  Keep earlier totals without a rate because territorial coverage changed.
- **Large gaps.** Retain annual totals for India and Japan, whose reporting years start in
  April. For the US, oil statistics include territories outside the 50 states and DC.
  UK coal and oil supplies include shipments to Crown Dependencies. In both cases the
  [scope varies by fuel](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf#page=3).
  Adding those territories’ populations to every fuel would introduce a different mismatch.

The indicator lists CC BY 4.0. Follow the [World Bank dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets), credit the Bank and named providers, link the terms and identify changes. The `worldBankWdi` citation includes the indicator, providers and release.

### Fiscal years and population

[UNdata's reporting conventions](https://data.un.org/_Docs/Energy_Statistics_Database_notes_UNdata.pdf#page=16)
and the country notes for [India](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=45)
and [Japan](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=50)
place April to March under the starting year. The rows themselves have no date bounds.
For each country the fiscal and calendar years differ in length in 18 of 35 cases.
Changing the population denominator cannot turn a fiscal total into a calendar total.
Keep these observations out of the matched sample.

For a sensitivity check, place each WDI midyear population on 1 July and interpolate
linearly to the next. Split each reporting year at July boundaries. Multiply the
average of each segment's endpoint populations by its actual days. Divide final TJ
times 10¹² by the sum of these person-days times 86,400. Require bracketing observations.
For April 2024 to March 2025 this gives about 643.11 W per person in India and 2,414.75
in Japan. These trial figures assume the reporting convention continued. The country
notes cover India through 2023 and Japan through provisional 2024. The energy source's
own estimate flags remain independent. Using calendar seconds and the label year's
population changes the result by up to 0.82% and 0.40% respectively over 1990–2024.

[Australia](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=9)
uses July to June under the ending year. [UNSD excludes overseas territories](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf#page=2).
The 2023 and 2024 WDI counts match [national estimates](https://dbr.abs.gov.au/region.html?lyr=aus&rgn=AUS)
whose [scope includes some external territories](https://www.abs.gov.au/methodologies/australias-population-country-birth-methodology/2022).
Keep this rate out of matched comparisons. A single fiscal adjustment
also cannot resolve reporting years that vary by fuel.

### Approximate rates on the globe

The UN series has 1,044 population proxies for 34 reporting areas over 1990–2024.
Six conditional estimates for Ukraine are separate from that baseline.
Taiwan adds another 35 national estimates and Eurostat supplies 19 earlier
observations. IEA sector sums add 29 earlier individual and 61 combined balances.
The matched sample, country charts and all energy totals stay unchanged.
A cyan dot, gaps in the spike and ≈ identify a proxy denominator. The UN
flag for an estimated energy total is independent. Open **Estimate** under
a country for its specific limitation. Rounding to three significant digits
does not quantify uncertainty. Small differences and rankings can be misleading.

- **Fiscal years.** Apply the interpolation above to Australia, Bangladesh
  and Nepal (July to June ending in the label year), Eswatini (April to March
  ending in that year), India and Japan (starting in April), Pakistan
  (starting in July), Afghanistan and Iran (starting 21 March). Assume the
  [UN conventions](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf)
  apply throughout. Require both midyear counts around every segment. The
  result retains the fiscal period and any territorial mismatch. For example,
  Australia in 2013 covers July 2012 through June 2013.
- **Mixed periods.** Use the labelled year's WDI population and 365.2425 days
  where fuels differ in Bhutan, Egypt, Tonga, New Zealand (1990–93), Rwanda
  (2018–24) and Samoa (2017–23). Use the same approximation for Myanmar
  because the starting versus ending year is uncertain. These rates can be
  biased when population or energy use changes rapidly.
- **Different territories.** Use national WDI population and calendar days
  for France, Italy, Norway, Switzerland, the UK and the US. Keep the energy
  boundaries documented above, including fuel-specific differences. No
  attempt is made to split the fuel totals across territories. Keep the
  French coverage break in 2011 and all changes between methods.
- **Moldova.** Use [WDI](https://databank.worldbank.org/metadataglossary/world-development-indicators/country/MDA)
  as a proxy for 1992–2024. Both exclude Transnistria. The UN energy balance also
  excludes Bender and WDI does not separately confirm this boundary. WDI applies
  growth for the whole country through 1994. Preserve breaks in 1995 and at the
  2014 and 2024 census changes. See the [national energy definition](https://statbank.statistica.md/pxweb/Resources/PX/Databases/40%20Statistica%20economica/15%20ENE/serii%20anuale/Balanta_energetica_en.pdf)
  and [2024 census coverage](https://statistica.gov.md/en/final-results-of-the-2024-population-and-housing-census-geographical-10121_61877.html).
- **Georgia.** For 1992–2012 use the WDI population under government administration
  as a proxy. The [UN sources](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=38)
  change in 2007. WDI describes changes around 2008–09. The
  [IEA country notes](https://iea.blob.core.windows.net/assets/08e3af5c-a438-4e50-b44d-1419cb7ff309/WORLDBAL_Documentation.pdf#page=402)
  warn about electricity delivered to Abkhazia and a change of reporting office in 2013.
  Block decade comparisons across these breaks. The earlier proxy stays outside matched sums.
- **Island areas.** Use [UN DESA World Population Prospects 2024](https://population.un.org/wpp/)
  ([CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/)) for the ten
  reporting areas without separate WDI populations. Match the three-letter and
  numeric UN codes. Multiply the medium series in thousands by 1,000 and use
  midyear residents and calendar days, except for Saint Helena. There use April
  through March and the fiscal interpolation above. The population may also cover
  outlying islands. WPP estimates end in 2023. The 2024 rates include a projection,
  as does Saint Helena in 2023 because the interval needs the next midyear count.
- **Ukraine.** For 2015–18 multiply the number of private households by
  mean household size in Ukrstat's _Social and Demographic Characteristics
  of Households of Ukraine_, table I.2, [2015](https://stat.gov.ua/sites/default/files/2026-10/zb_sdhd_15.pdf#page=11),
  [2016](https://stat.gov.ua/sites/default/files/2026-10/zb_sdhd_16.pdf#page=12),
  [2017](https://stat.gov.ua/sites/default/files/2026-10/zb_sdhd_17.pdf#page=11)
  and [2018](https://stat.gov.ua/sites/default/files/2026-10/zb_sdhd_18.pdf#page=11),
  CC BY 4.0. Compare the [territory of the energy data](https://stat.gov.ua/sites/default/files/2026-10/zb_per_19.pdf#page=4).
  Surveys began before each year, omit institutions and can miss displaced people.
  Break the comparison in 2019. In 2019 and 2020 subtract 4.634 million from the
  [2019](https://stat.gov.ua/sites/default/files/2026-09/zb_chnas_20.pdf#page=6) and
  [2020](https://stat.gov.ua/sites/default/files/2026-09/zb_chnas_21.pdf#page=7)
  average populations present (42,027,809 and 41,745,385, Ukrstat, CC BY 4.0).
  This is our sensitivity estimate. It holds the [December 2019 difference](https://ird.gov.ua/irdp/p20220041.pdf#page=25)
  fixed for two years. It combines measurement and territorial differences.
  The [energy account](https://stat.gov.ua/sites/default/files/2026-10/zb_per_20.pdf#page=5)
  excludes Crimea, Sevastopol and occupied parts of Donetsk and Luhansk.
  There is no aligned annual population for 2014. Leave 2021–24 blank too
  given [changed estimates](https://iea.blob.core.windows.net/assets/2144706e-a521-4353-a9c0-2ff3b170669f/WORLDBAL_Documentation_July2025.pdf#page=613),
  displacement and [wartime uncertainty](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=101).
  Total power remains available.

Rebuild with `python3 scripts/energy_proxies.py data-pipeline/.cache/energy/population.zip /path/to/WPP2024_TotalPopulationBySex.csv.gz`
from the repository root. The script checks the SHA-256 of the same WDI
release as the matched series and the [WPP archive](https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20%28Standard%29/CSV_FILES/WPP2024_TotalPopulationBySex.csv.gz) used by Great Acceleration. The energy feature bundles whole person-days.
Divide final TJ times 10¹² by person-days times 86,400 for W/person. Credit
[World Bank WDI and providers](https://data.worldbank.org/indicator/SP.POP.TOTL)
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for the
population inputs and UNdata and UNSD for the balances.

### Display coverage by year

Choose [Coverage](https://histeclipse.limits.world/?layers=energy&energyView=societies&energyDisplay=coverage&energyArea=AUS&energyPeer=COK&cam=-16,156,5.1&t=2024-06-01T12:00Z&yw=1990,2024) to group both menus by data availability.
The main roster covers 218 UN balance areas, Taiwan and the Marshall Islands.
Four further areas have separate observations until 2010. Up to five combined
accounts have their own dots. A violet marker gives Liechtenstein's local
proxy and three more markers give other evidence. Total GW mode identifies
power derived from UN commodity records. In W/person mode it distinguishes
a matched population from a proxy and a missing denominator. UN estimates of
energy itself remain in the country details. Dots for gaps have no quantitative
height. Changing coverage is not a change in world consumption.

The table isolates the UN baseline before the globe supplements. The full 2024
view has 220 total power readings and 219 rates per person, including 33 estimates.

| Year | Matched | Approximate | No population match | No balance |
| ---- | ------: | ----------: | ------------------: | ---------: |
| 1990 |     150 |          28 |                   0 |         40 |
| 2000 |     179 |          29 |                   0 |         10 |
| 2010 |     182 |          29 |                   0 |          7 |
| 2013 |     188 |          30 |                   0 |          0 |
| 2024 |     186 |          31 |                   1 |          0 |

Across all 35 years the four categories contain 6,312, 1,044, 11 and 263
observations or gaps respectively. The 263 absent balances precede the first
reported year for 40 areas. Do not apportion a combined balance to successor
states or imply that a state existed before its formation. The denominator of
218 includes combined accounts such as France with Monaco. It does not count
every country or territory separately.

The UN layer uses 189 existing shapes and 29 points from [Natural Earth 1:10m
Admin 0 map units 5.1.1](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_0_map_units.zip)
([public domain](https://www.naturalearthdata.com/about/terms-of-use/)).
Run `uv run --no-project --with pyshp==2.3.1 --with shapely==2.2.0 python scripts/energy_locations.py /path/to/ne.zip`.
The script checks every point against the map unit. Use the largest island
in the Caribbean Netherlands for the combined account because its label is
offshore. A point locates a reporting area without assigning a political
boundary or measuring energy use at that precise site.

### Earlier territorial estimates in Europe

Source: [Eurostat, simplified energy balances (nrg_bal_s)](https://ec.europa.eu/eurostat/databrowser/view/nrg_bal_s/default/table?lang=en),
accessed 31 December 2026. [Reuse terms](https://ec.europa.eu/eurostat/help/copyright-notice).
We selected EU members and candidate countries from the 17 December edition.
Keep the [JSON-stat response](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_bal_s?lang=en&unit=TJ&siec=TOTAL&nrg_bal=FC_E&sinceTimePeriod=1990&untilTimePeriod=2024)
private. Run `python3 -B scripts/energy_europe.py estat.json WPP2024_TotalPopulationBySex.csv.gz`.
Use the [energy balance](https://ec.europa.eu/eurostat/cache/metadata/en/nrg_bal_esms.htm)
flow FC_E, all products, TJ. International bunkers and non-energy use are excluded.
Divide by each year's seconds and use UN DESA WPP 2024 midyear counts as proxies.

Use Germany for 1990 and Croatia, Czechia, Estonia, Latvia, Lithuania, North
Macedonia, Slovakia, Slovenia and Ukraine for 1990–91. These are retrospective
territories, including places that were then part of larger states. Retain the
UN figure from its first observation. At the first overlap Eurostat differs
from the UN by −2.41% to +5.62%. Mark the source break. Earlier Serbia belongs to a joint
account. Charts and aggregates retain the UN observations alone.

### Earlier and combined balances

The 220-area roster has 7,492 balances and 7,487 rates in 7,700 area-years.
Of 208 slots without a separate balance, 187 link to one of 82 joint
observations. Another five balances lack a population match. On the previous
219-area roster there are 7,454 rates in 7,665 area-years. The four dated
overseas series add 84 observations outside either fixed roster.
Never add combined figures to the separate ones. For example, the wider
Serbia and Montenegro account includes Montenegro even when the latter has
a separate estimate. Never subtract that estimate to infer Serbia's rate.

Use the [IEA Energy Statistics Data Browser](https://www.iea.org/data-and-statistics/data-tools/energy-statistics-data-browser?country=ETHIOPIA&fuel=Energy%20consumption&indicator=TFCShareBySector)
public charts, 2026, [CC BY 4.0](https://www.iea.org/terms/creative-commons-cc-licenses).
This is a work derived by Histeclipse from IEA material and Histeclipse is solely liable and responsible for this derived work. The derived work is not endorsed by the IEA or its Member countries in any manner.

Rebuild with `uv run --no-project --with pyshp==2.3.1 python -B scripts/energy_gaps.py folder wpp.gz`.
Use the WPP file above. In the private folder save the chart JSON from
[sector](https://api.iea.org/stats/indicator/TFCShareBySector?countries=ETHIOPIA&startYear=1990)
and [fuel](https://api.iea.org/stats/indicator/TFCbySource?countries=ETHIOPIA&startYear=1990)
under `iea/ISO3.json` and `sources/ISO3.json` respectively. Use
[stats keys](https://api.iea.org/stats/countries) for each code in the script.
Save [Natural Earth populated places](https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_populated_places_simple.zip)
as `places.zip` for government seat markers. Keep the original editions for
hash checks.

Check sector totals against products within 4 TJ rounding, then exclude
non-energy use. Follow the [area definitions](https://www.iea.org/files/2c90ff4a-8b1a-4df6-9649-cc5bfa35d527/WORLDBES_Documentation_July2026.pdf).
Sum midyear WPP populations for former Sudan and the Netherlands Antilles
through 2011, Serbia and Montenegro through 2004 (including Kosovo only
through 1999), and Ethiopia with Eritrea through 1991. For Ethiopian July–June
periods use the mean of consecutive July counts and label by start year.
Break comparisons when scope changes.

### Territorial supplements from 1 January 2027

Rebuild with `python3 -B scripts/energy_territories.py directory wpp.gz`
using Poppler, pnpm and the WPP edition above. Archive the raw files privately.
The generator checks input editions and writes `territoryInputs.json`.
Save Ukraine's four surveys in `more2786/hhYY.pdf`. Save
[Montenegro’s first national communication](https://wapi.gov.me/download/0d163116-80a6-434f-9ae1-5628b0c37992?version=1.0#page=63)
as `bal.pdf`. For 1990 and 1997–2004 check table 3.5 against industry,
transport and general consumption in table 3.4 within 0.02 PJ. Exclude
non-energy use, own use and losses. Convert PJ to annual average MW, rounded
to 0.1 MW, then divide by WPP midyear population. Use only derived statistics
from this administrative report. Keep the report and published tables private.
See [Montenegro’s law, articles 8 and 142](https://www.wipo.int/wipolex/en/legislation/details/22248).
No licence for the publication is implied.

Credit [UNdata and UNSD](https://data.un.org/Host.aspx?Content=UNdataUse).
Request [annual transaction 12](https://data.un.org/WS/rest/data/UNSD,DF_UNDATA_ENERGY,1.2/A.584..12?startPeriod=1990)
as `text/csv`, replacing 584 with each area code. Save as `code.csv`.
Multiply each distinct end-use product by its supplied factor to get TJ.
[Convert gross natural gas to net](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/07umc.pdf)
with 0.9. Do not add sector subtotals, transformation, bunkers or non-energy use.
Use WPP midyear populations, including its medium projection for 2024.
UNdata marks its XML export as a test message. The 2,192 Marshall Islands
records matched the CSV. Our sums include estimates and stay outside the
published UN balance series.

- `more2789` contains 584, 580, 583 and 585. The Marshall Islands have six
  final-use carriers from 1992. Fishing fuel can dominate changes in the
  rate. The same method matches all 99 overlapping UN balances for Northern
  Mariana Islands, Micronesia and Palau within 0.001 TJ.
- `unmore2789` contains 312, 175, 254, 474 and 638. Check all 893 product
  rows against sector uses for 1990–2010. Sum the three [separate WPP populations](https://population.un.org/wpp/assets/Files/WPP2019_Release-Note-rev1.pdf#page=2)
  for Guadeloupe, Saint Barthélemy and French Saint Martin. Bagasse switches
  to conversion in 1998. Mark changes of reported fuels in Mayotte, French Guiana
  and Réunion too. The four separate areas including Martinique and the combined
  Guadeloupe record end when France's reporting changes in 2011. The map uses
  Natural Earth town markers, including Dzaoudzi in Mayotte.
- For the [Pacific grouping](https://data.un.org/WS/rest/data/UNSD,DF_UNDATA_ENERGY,1.2/A.582..?startPeriod=1990)
  save all transactions as `unmore2789/582all.csv`. Show net generation only.
  Namibia's 1990 figure is net electricity consumption only, from the US EIA
  [International Energy Statistics](https://www.eia.gov/opendata/bulkfiles.php),
  series INTL.2-2-NAM-BKWH.A, updated 19 November 2026. Save `more2789/INTL.zip`.
  Neither electricity figure supplies a final-energy rate.

### Other evidence on the globe

- Save the JSON response for [Liechtenstein, Amt für Statistik, table 551.101](https://www.statistikportal.li/de/publikation/551-energie/2025/01/v-1/p47682)
  as `liechtenstein.json`. Select annual totals in MWh under CC BY 4.0.
  For the separate local proxy save the same file as `more2788/out.json`
  and the UN transaction 12 file as `more2788/un/438.csv`. Add local petrol,
  diesel, heating oil, LPG and coal through 2011 (coal sales end then)
  to available UN final-use products. Never add the national all-fuel total.
  Commuter sales, stocks, wood coverage and possible pumping losses limit
  comparisons. The alternative national calculation adjusting for cogeneration
  and pumping differed by less than 1% in each year. This tests method sensitivity
  only. Keep the violet marker outside spikes, decade comparisons and sums.
- [Marshall Islands OEPPC, Second National Communication, tables 16–17](https://rmi-data.sprep.org/dataset/unfccc-republic-marshall-islands)
  gives partial fuel estimates. Keep the reorganised selection for 2000, 2005
  and 2010 in `marshall.json` under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
  Commercial kerosene is missing. Commercial LPG repeats household LPG.
- [UN reporting scope](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf)
  includes Monaco in France, San Marino and the Holy See in Italy, and
  Liechtenstein in Swiss oil statistics. Links to local reports and wider
  balances preserve those distinctions. Missing readings are never zero.

### Taiwan's national supplement

[Compare Taiwan with Australia on the globe](https://histeclipse.limits.world/?layers=energy&energyView=societies&energyDisplay=coverage&energyArea=TWN&energyPeer=AUS&cam=13,126,5.1&t=2024-06-01T12:00Z&yw=1990,2024).
The [UN geographical notes](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf#page=2)
exclude Taiwan from China's series. The national supplement uses the existing
Taiwan outline. It stays outside the UN tables, sums and chart comparisons.

Taiwan Ministry of Economic Affairs, Energy Administration, 2026.
[Annual Domestic Energy Consumption Data, dataset 11158, 24 December 2026](https://data.gov.tw/en/datasets/11158).
The open data are available for reuse under the terms and conditions of the
[Open Government Data License 1.0](https://data.gov.tw/license).
Keep the [annual CSV](https://www.moeaea.gov.tw/ECW/populace/opendata/wHandOpenData_File.ashx?set_id=21)
and the WPP archive outside the viewer. Run
`python3 -B scripts/energy_taiwan.py annual.csv WPP2024_TotalPopulationBySex.csv.gz /path/to/tables`.
The script pins all inputs. The CSV covers 2005–2025. Only 2005–2024 are used here.
For 1990–2004 use the Taiwan Ministry of Economic Affairs, Bureau of Energy,
[OECD-format Energy Balances, 2021 edition](https://www.moeaea.gov.tw/ECW/populace/web_book/wHandWebReports_File.ashx?book_code=B_CH&chapter_code=B&report_code=09&type=pdf)
under its [open data declaration](https://www.moeaea.gov.tw/ECW/populace/content/Content.aspx?menu_id=2900)
and the same Open Government Data License 1.0. Save the 15 PDF reports with
`report_code` from 09 to 23 as `tw-09.pdf` through `tw-23.pdf` in the tables directory.
Poppler's `pdftotext` reads the grand total in tonnes of oil equivalent on row 34.
Check the five sectors and the subtraction separately with whole-tonne rounding.
The [older 2005 table](https://www.moeaea.gov.tw/ECW/populace/web_book/wHandWebReports_File.ashx?book_code=B_CH&chapter_code=B&report_code=24&type=pdf)
gives 47.105 million tonnes versus 47.321 million in the new series. Keep the
change in edition as a comparison break in 2005.

Sum industry, transport, agriculture, services and households. Check against
domestic consumption less energy industry own use and non-energy use. The
[annual balances](https://ea01.moeaea.gov.tw/a0303/02/publication/annually/)
separate international marine and aviation bunkers upstream. All 20 sector sums
agree with the balance's energy consumption line. Multiply thousand tonnes of
oil equivalent by 41.868 to get TJ. National heat values can differ from UN
conventions. Divide by the calendar year's seconds for average power and use UN
DESA WPP 2024 midyear population (TWN, 158, CC BY 3.0 IGO) for approximate rates.
The 2024 count is a projection. The result for 2024 is about 63.27 GW or
2,730 W per person.

## What the 30 December 2026 import contains

### Coverage of the calculated rate

There are 6,312 usable energy and population pairs. Of the remaining observations,
307 have no matching WDI population and 748 have differences in geography or reporting
period. Each retains the energy total and an explanation. The denominator changes as
areas enter or leave coverage. A trend for this changing subset cannot establish a
trend for the whole world. Compare a fixed group for changes over time.

| Year | Matched / reporting areas | Share of WDI world population | Share of reported energy | Matched energy, EJ |
| ---- | ------------------------: | ----------------------------: | -----------------------: | -----------------: |
| 1990 |                 150 / 178 |                        55.04% |                   46.12% |             80.163 |
| 2000 |                 179 / 208 |                        63.15% |                   55.01% |            137.103 |
| 2010 |                 182 / 211 |                        62.76% |                   60.56% |            186.597 |
| 2020 |                 185 / 218 |                        63.03% |                   63.20% |            215.956 |
| 2024 |                 186 / 218 |                        63.19% |                   63.97% |            243.714 |

The [area rules](../data-pipeline/src/histeclipse_pipeline/energy_territories.py) include
changes for Indonesia, New Zealand, Rwanda, Ukraine and Samoa. Check the
[UNSD country metadata](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf),
[Ukraine notes](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/06cn.pdf#page=2)
and [New Zealand electricity periods, p. 121](https://www.iea.org/files/cb3a6a93-3e09-4866-b978-1ed00cc3375f/DocumentationforElectricityInformationJuly2026edition.pdf#page=121)
when updating the historical series.

### Final use and transformation

The [overview](../public/data/energy-metabolism.json) has 7,367 annual observations in
218 reporting areas. UNSD flagged 2,565 as estimated. All 7,367 have final electricity
and household observations. Heat has 2,436 observations across 85 areas. Georgia, for
example, lacks heat data in 1990–98 and reports zero in 1999. The status of each series
belongs to that series alone.

The [optional detail](../data-pipeline/src/histeclipse_pipeline/energy_detail.py) covers
electricity trade, own use and losses, signed plant and combined heat and power entries,
eight carriers and three broad sectors. Only 217 observations have all eight carriers.
All 217 reconcile with the total to within 0.000001 TJ before rounding. The same holds for
all 6,894 complete industry, transport and other sector splits. Households are part of
other. Missing entries stay missing. Negative plant balances occur, so do not label these
as gross generation or infer how electricity from a given fuel reached a specific sector.

### Gross and net generation

The [production reader](../data-pipeline/src/histeclipse_pipeline/energy_generation.py)
uses the Energy Statistics Database flow `DF_UNDATA_ENERGY` v1.2. It joins 40,358
observations to the balances by exact reporting code and year. Preserve the 26 other
codes and partial 2025 series in the archive. For each source keep estimate flags.
The commodity files supply GWh for electricity and TJ for heat. Multiply GWh by 3.6 once.

- [Gross electricity](https://data.un.org/Data.aspx?d=EDATA&f=cmID%3AEL%3BtrID%3A01)
  and net electricity each match 7,358 observations. Leave Lesotho 1990–98 empty.
  Electricity from combustion has 7,302 records. The other six sources are hydro,
  wind, solar, nuclear, geothermal and ocean energy. Keep fuel subcategories separate.
- [Gross heat](https://data.un.org/Data.aspx?d=EDATA&f=cmID%3AST%3BtrID%3A01)
  has 1,841 matches and [net heat](https://data.un.org/Data.aspx?d=EDATA&f=cmID%3AST%3BtrID%3A019)
  1,842. This includes heat supplied to industry. Final heat in a balance has a
  different scope. Chile reports zero net heat for 2012 but no gross figure.
  Net exceeds gross in 17 heat observations by at most 1 TJ. Retain both and avoid
  deriving own use by subtraction.
- Check Denmark in 2023. The commodity series gives 34,068.991 GWh gross and
  33,224.443 GWh net electricity, and 133,146.316 TJ gross and 132,536.435 TJ net
  heat. These are alternate measures of production. Keep them apart from signed plant
  balances and from what end users consume.

### Combined heat and power (CHP)

[UN accounting rules](https://unstats.un.org/unsd/energy/ires/IRES-web.pdf#page=119)
give transformation inputs a negative sign and outputs a positive sign. The CHP row
(`B12_08821`) is already in the plant balance (`B11_088`). In Denmark in 2023, CHP
electricity exceeded the signed plant balance of +32,148.860 TJ. Never divide by
that balance to get a generation share or add CHP to final use.

Compare the archived balances with the [UN print edition](https://unstats.un.org/unsd/energystats/pubs/balance/2023/bcf.pdf).

| 2023 CHP (TJ)       | Archived electricity | Archived heat | Printed electricity | Printed heat |
| ------------------- | -------------------: | ------------: | ------------------: | -----------: |
| Denmark (PDF p. 40) |          +39,420.270 |   +84,889.861 |             +39,420 |      +83,428 |
| Canada (PDF p. 6)   |          +65,008.800 |   +19,268.000 |             +65,502 |      +19,569 |

The balance code names main activity producers. Yet both archived rows match the
sum of combustible CHP production by main activity producers (`015CC`) and
autoproducers (`016CC`) in [plantTypes.csv](https://data.un.org/WS/rest/data/UNSD,DF_UNDATA_ENERGY,1.2/A..7000+8000.015CC+016CC+015CE+016CE+015CH+016CH+015PH+016PH?startPeriod=1990).
For Canada, (17,961 + 97) GWh × 3.6 gives 65,008.8 TJ and 19,170 + 98 gives
19,268 TJ of heat. Across
1990–2024, where both producers report, only 972 of 1,290 electricity comparisons
and 677 of 892 heat comparisons agree within 0.001 TJ. The full balance series
includes 66 negative CHP heat entries among 1,582 observations.

The [Danish Energy Agency, pp. 15–16](https://ens.dk/media/6308/download#page=16)
reports 41,650 + 16,659 + 25,112 = 83,421 TJ of CHP heat, 62% of gross district
heating. The archive exceeds that figure by 1,468.861 TJ. The cause remains open.

### From supply to end users across 218 areas

Release 1.2.0 adds 33 global series with 129,450 observations, including 22,352
estimates. The 1,022 Danish observations already in 1.1.0 agree, leaving 128,428
new observations. The following checks use all 7,367 area-years with final energy.

| Account                  | Diagrams | With every term reported | Areas with a diagram |
| ------------------------ | -------: | -----------------------: | -------------------: |
| Supply and trade         |    7,367 |                    3,047 |                  218 |
| Conversion and losses    |    7,367 |                    2,287 |                  218 |
| Final and non-energy use |    6,441 |                    6,441 |                  204 |
| Combined heat and power  |    1,446 |                       33 |                   53 |
| Heat balance             |    2,426 |                       16 |                   85 |
| Electricity balance      |    7,367 |                    2,981 |                  218 |

The columns count diagrams and the subset with complete inputs. A partial diagram
requires the stage totals and agreement within 0.0005 TJ per observed term. Missing
flows could offset each other. The tables distinguish missing terms, zeros and
estimates. A missing required total, incompatible sign or unresolved partial balance
leaves a table. All-zero rows also stay in the table. The heat account uses the
signed balance of all plants. In Japan in 2023 plants took in 90,970.419 TJ more heat
than they supplied. Keep this on the use side. Adding separate joint and heat-only
plant figures would double count flows.

### Denmark from supply to use

The [Danish balance](https://data.un.org/WS/rest/data/UNSD,DF_UNData_EnergyBalance,1.0/208...HSO?startPeriod=1990)
contains 9,944 observations. The CSV and XML match. Release 1.1.0 adds 1,022
observations across 31 series. The full response includes 700 existing observations
that match the global files. The following checks use 2023 TJ, rounded to three decimals.

- Production of 393,070.137 and imports of 919,481.529, less exports of 638,035.209
  and international shipping and aviation fuel of 58,617.267, plus a stock draw of
  11,933.146, give domestic supply of 627,832.336.
- Subtract the signed statistical difference (−2,274.265). Apply signed transfers
  (−584.905), net transformation (−17,499.329), own use (−38,831.453) and losses
  (−34,654.326). The published consumption of 538,536.588 includes 7,880.728
  of non-energy uses. The published final energy of 530,655.861 agrees within
  0.001 TJ after removing them.
- Combined heat and power plants took 147,587.391 of reported fuels (147,587.392 when
  summing the individually rounded figures on the site) and produced
  39,420.270 of electricity and 84,889.861 of heat. This leaves a net change of
  −23,277.260. The fuel inputs do not identify the share of each producer type.
- The grid difference of 9,029.427 agrees within 0.001 TJ with the 7,296.080 of
  electricity consumed by heat plants plus a statistical difference of 1,733.346.
  Subtract the latter in the grid account. Keep heat inputs absent in 1990–93 and
  2008, when the reported statistical difference alone accounts for the grid gap.

### Release status and edition differences

The public CSV and structure-specific XML agreed on
all 235,292 balance observations across 54 series, including units, estimates and notes.
Both formats come from the same service. Its XML envelope says `Test=true`.
[SDMX guidance, §5.3](https://sdmx.org/wp-content/uploads/SDMx_Guidelines_for_DSDs_1.0.pdf#page=28)
explains the flag. The data catalogue entry at `/data/#energy-metabolism` gives the
snapshot date, the flag, the CSV check and the difference from the printed edition.
The map and country histories share that note in the evidence panel. The live
database can revise earlier years without changing its structure version.

Compare final energy consumption in TJ with the [2023 UN Energy Balances](https://unstats.un.org/unsd/energystats/pubs/balance/2023/bcf.pdf).
The two editions differ by more than the printed table's rounding. Keep them separate.

| Reporting area | PDF page | Printed 2023 | December 2026 export for 2023, rounded | Difference |
| -------------- | -------: | -----------: | -------------------------------------: | ---------: |
| Canada         |        6 |    7,201,983 |                              7,205,339 |     +3,356 |
| Chile          |       11 |    1,213,144 |                              1,199,807 |    −13,337 |
| China          |       13 |   89,148,203 |                             88,762,324 |   −385,879 |
| Denmark        |       40 |      529,243 |                                530,656 |     +1,413 |

For China the entire difference at this precision matches the change in estimated
biofuels and waste, from 5,044,390 to 4,658,511 TJ. Electricity and heat agree at
31,581,889 and 7,988,234 TJ. Keep original observations and flags until the revisions can
be confirmed. Do not rescale the series to match the older book.

## Rebuild from the private archive

Restore the dated inputs under `data-pipeline/.cache/energy/`. No rebuild downloads
a replacement or overwrites a pin. For a fresh edition keep all of the following.

1. Save the [flow definition](https://data.un.org/WS/rest/dataflow/UNSD/DF_UNData_EnergyBalance/1.0?references=all)
   as `structure.xml` and the [population ZIP](https://api.worldbank.org/v2/en/indicator/SP.POP.TOTL?downloadformat=csv)
   as `population.zip`. This edition of WDI was last updated on 16 December 2026.
2. For each key in [the detail pins](../data-pipeline/src/histeclipse_pipeline/energy_detail.py)
   replace the series in [the overview URL](../data-pipeline/src/histeclipse_pipeline/energy_balances.py).
   Ask for `text/csv` and `application/vnd.sdmx.structurespecificdata+xml;version=2.1`.
   Save `final.csv` and `final.xml` at the archive root, and each other pair as
   `detail/<name>.csv` and `detail/<name>.xml`. The staged manifest records all these
   request URLs, digests and observation counts. Repeat for the [supply pins](../data-pipeline/src/histeclipse_pipeline/energy_supply.py)
   using `supply/<name>.csv` and `supply/<name>.xml`.
   Also request [all Danish transactions in TJ](https://data.un.org/WS/rest/data/UNSD,DF_UNData_EnergyBalance,1.0/208...HSO?startPeriod=1990)
   in both formats as `review/dk-audit.csv` and `review/dk-audit.xml`. Check the paired
   responses and the overlapping observations before releasing additional columns.
3. For generation save [the structure](https://data.un.org/WS/rest/dataflow/UNSD/DF_UNDATA_ENERGY/latest?references=all)
   in `generation/structure.xml` and request CSV for [output.csv](https://data.un.org/WS/rest/data/UNSD,DF_UNDATA_ENERGY,1.2/A..7000+8000.01+019?startPeriod=1990),
   [powerSources.csv](https://data.un.org/WS/rest/data/UNSD,DF_UNDATA_ENERGY,1.2/A..7000G+7000H+7000N+7000O+7000S+7000W.01?startPeriod=1990)
   and [combustion.csv](https://data.un.org/WS/rest/data/UNSD,DF_UNDATA_ENERGY,1.2/A..7000T+8000T.?startPeriod=1990)
   in the same folder. Detailed plant types and heat sources stay in the archive with
   queries and digests in `generation/README.md`.
4. Compare the old and new schema, reporting periods, geography and earlier observations.
   Review changed and new territory pairs against the [country metadata](https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf).
   Revise [the area table](../data-pipeline/src/histeclipse_pipeline/energy_territories.py) and its
   tests as needed. Keep old releases. Update the SHA-256 pins, access dates,
   status, credits and coverage tests together.
5. In `data-pipeline/` run the commands below. Check the staged manifest's coverage,
   carrier and sector residuals and all country file digests. Compare releases before
   publishing any detail separately on Earth. Keep the current overview usable on its own.

```sh
uv run histeclipse-pipeline energy-metabolism --out ../public/data/energy-metabolism.json
uv run histeclipse-pipeline energy-detail --out .cache/energy/staged
uv run pytest --no-cov tests/test_energy_{balances,detail,generation,metabolism,overview,territories}.py
```

At the repository root run `pnpm exec vitest run src/data/energyMetabolism.test.ts src/dataContracts.test.ts src/sources/dataHeaders.test.ts`.
Follow the [provider update and rollback steps](scientific-providers.md#updating-energy-balances).
Run `env -u BASE_URL pnpm exec playwright test e2e/energy.spec.ts` for both screen sizes.
The fixtures exercise an unavailable provider without fetching production files.

## Approved placement and cost

The approved split follows [the publishing guide](scientific-providers.md#choosing-where-data-lives)
and [#1996](https://github.com/serroba/histeclipse/issues/1996). No prefetch or paid capacity.
Ordinary Earth startup requests none of these files.

| Destination          |                        Measured local files | Added GB per month at 1,000 / 10,000 cold opens |
| -------------------- | ------------------------------------------: | ----------------------------------------------: |
| Private archive      |                        48,479,886 raw bytes |                              No public requests |
| histeclipse          |              174,061 bytes for the overview |                                   0.174 / 1.741 |
| histeclipse-earth    | 3,426,742 bytes including the release index |                                   0.053 / 0.529 |
| histeclipse-universe |                                No additions |                                           0 / 0 |

Count one overview per visit. Optional detail uses a 26,572-byte release index and
one country (at most 26,359 bytes for the US). Local gzip sizes were 11,029 and 11,864
bytes respectively. Playback needs no further requests. Releases 1.0.0 through 1.2.0 use
7,212,590 bytes together. Keep the overview usable without the detail service.
Check actual encoded transfers and deployed bytes before increasing traffic.

### Baseline on 30 December 2026

- [Viewer Deploy](https://github.com/serroba/histeclipse/actions/runs/52653936752)
  measured 674,221,232 bytes, leaving 125,778,768 under the cap.
  The [PR comparison](https://github.com/serroba/histeclipse/actions/runs/52652825723)
  measured 674,221,065 bytes before deployment.
  [Universe](https://github.com/serroba/histeclipse-universe/actions/runs/52182441098)
  measured 143,123,259. After [Earth PR 29](https://github.com/serroba/histeclipse-earth/pull/29),
  [Pages deployed](https://github.com/serroba/histeclipse-earth/actions/runs/52659264179)
  367,545,186 bytes across 7,782 files, leaving 382,454,814 under the cap.
  All 220 release files matched commit `835398f8` byte for byte with JSON and CORS
  headers checked from the viewer origin. The [registry](../src/data/scientificProviders.json)
  pins the 1.2.0 manifest. The 39,379-byte audit file is separate from a country request.
  The [Bandwidth check](https://github.com/serroba/histeclipse/actions/runs/52654649831)
  passed with no provider requests at startup.
- [Browser demand and edge measurements](telemetry.md#bandwidth-by-project) cover
  29 November through 28 December 2026 UTC. Honeycomb recorded 41,628,887 viewer bytes
  (77 of 683 requests had sizes), 7,070,600 Earth bytes (60 of 60) and 117,110,144 Universe
  bytes (6,637 of 6,637). All observed bytes fall in the last two weeks. Earth rose from
  270,498 to 6,800,102 bytes between those weeks. Direct provider downloads and missing
  lengths remain unknown. At the two usage levels, observed demand plus the increment
  would be about 0.216 / 1.782 GB for the viewer, 0.060 / 0.536 GB for Earth and 0.117 GB
  for Universe. These are partial observations, unsuitable for estimating billing.
- Separately, Cloudflare's sampled viewer edge estimate across all 30 days was 168.03 GB
  (143.63 GB hits, 22.66 GB misses, 1.74 GB other). This exceeds the 75 GB review point.
  The marked live tests accounted for about 155.48 GB within that total. Including automation,
  forecast 168.20 / 169.77 GB at the edge. Misses are a proxy for origin traffic, about
  22.83 / 24.40 GB if every extra download missed. Never add the edge and browser figures.
  Recheck marked traffic after 30 complete days of local regressions. Refresh the forecast
  and review actual loads before expanding traffic.
