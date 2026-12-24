# Comparing impacts at one pin

Over the years, the Temperature layer colours the globe too: Berkeley Earth's five-year means from
1850 to today, then the AR6 map for the highest warming level the path on the bar has reached. The
maps are by level, so each holds until the next. `src/features/temperature/yearsWarming.ts` picks the
map and `src/globe/warmingPaint.ts` paints both kinds on one scale. Climate futures takes the globe
when both layers are on.

Open [a pin in Bangladesh](https://histeclipse.limits.world/?layers=futures&cam=23,90,4&loc=23,90&climate=2:temperature:agreement:timeline:SSP1-2.6:2050:SSP5-8.5) and expand **What the impact estimates assume**.
The year selects a period. Each panel identifies its own sample or region.
A matching pathway does not guarantee data at a pin. Keep missing cells distinct from zero.

## Which estimates can be compared?

For 2020–2039, 2040–2059, 2060–2079 and 2080–2099, compare changes against
1995–2014 where supplied. The population comparison instead holds heat fixed and
changes the population. No 20-year window covers 2100.

| Impact and source notes              | Pathways                                                                   | Interpretation and limits                                                                                                                                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Heat exposure](climate-health.md)   | All five for example groups. SSP1-2.6, SSP3-7.0 and SSP5-8.5 for residents | 1° around the heat sample. Compare each path’s 2020 count with its period mean. Everyone is present every day. Repeated exposure counts repeatedly. Age, work, housing and cooling affect vulnerability.              |
| [Crop yield](climate-crops.md)       | SSP1-2.6, SSP5-8.5                                                         | 0.5° cell. One model pairing, changing CO₂ and fixed 2015 management. Each water regime has its own reference. Full irrigation requires enough water. No planted-area estimate, new varieties or calendar adaptation. |
| [Marine catch](climate-fisheries.md) | SSP1-2.6, SSP5-8.5                                                         | 1° marine cell. Two climate drivers share one fisheries model. Historical effort varies and future effort stays at 2015 levels. Catch includes discards. Quotas and fleet adaptation could change landings.           |

[Malaria and dengue](<https://doi.org/10.1016/S2542-5196(21)00132-7>) use separate
regional evidence for 2070–2099 against 1970–1999 across six scenario combinations.
The pin selects an example region where available. Changing the pathway cannot
turn these ranges into local cases. Prevention, care and exposure matter.

Use the [IPCC assessment of vulnerability and adaptation](https://www.ipcc.ch/report/ar6/wg2/)
to interpret these comparisons. The estimates use different models, units and spatial
supports. They cannot be added together into a risk score for a household or farm.

## Habitat and biodiversity

[Compare a pin in Australia](https://histeclipse.limits.world/?layers=futures&cam=-25,135,4&loc=-25,135&climate=2:temperature:agreement:timeline:SSP1-2.6:2100:SSP5-8.5).
All five paths use the [IPCC AR6 crossing periods](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-4/).
At the midpoint of each first crossing period the comparison advances to the next milestone.
It keeps the highest level reached even if warming later falls.
Before 1.5°C there is no matching assessment here.

- **Pin** — Annual air temperature and precipitation changes at the nearest 1° sample
  against 1850–1900. These are pressures on habitats. They cannot identify which species live there.
- **Region** — The Atlas provides geographic context for broad findings from
  [WGII chapters 2, 3 and 9–15](https://www.ipcc.ch/report/ar6/wg2/).
  Each example links to the chapter and names the wider area or habitat it describes.
  Atlas boundaries can include land and sea. The pin selects an example independently
  of the year and pathway. It cannot establish the presence of a habitat. Fragmentation,
  land use and the ability to reach new habitat affect outcomes.
- **World** — [Chapter 2, Figure 2.7](https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-2/) gives median shares of assessed species at very high extinction
  risk at 1.5, 2, 3 and 4°C. These are global benchmarks. Applying the percentages
  to a regional species list or dating individual extinctions would misrepresent the evidence.
