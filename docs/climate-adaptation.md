# Adapting: London's plan, heat and work, and what it could cost

## One place's plan: London and the Thames

[Climate futures](climate-impacts.md) compares paths that cut emissions. **One city's plan ·
London** shows the other half: what a place does about the change that still comes (#2060). It is
one documented case, [Thames Estuary 2100](https://www.gov.uk/guidance/managing-future-flood-risk-and-thames-barrier-thames-estuary-2100),
by the Environment Agency, under the Open Government Licence v3.0.

The facts are written by hand from the plan's own pages, in
`src/features/climateFutures/thamesModel.ts` and `thamesPlan.ts`. The 23 areas are a data file.

- **Steps** — The plan's deadlines. They follow the time bar, not the path picked. The plan says
  faster or slower rise can move them, but not by how much, so the site doesn't either. Played on
  the estuary (#2395), they are told one at a time, in the same words and at the same years.
  The years' bar marks those years as stops (#2397). Between two, the step told is the last one
  due: at 2045, the step of 2040. The bar's end, 2100, stands for the step of 2120.
- **Baseline** — The defences kept in repair and never raised. Each deadline is when the plan
  expects a part of them to stop giving the protection required.
- **The sea it prepares for** — 1.15 m by 2100, from 1981–2000, on the highest of the UK's 2018
  scenarios. The paths beside it are the IPCC's, from 1995–2014, at the nearest 1° sea point to
  Sheerness. The two baselines differ by some centimetres. They are not adjusted. Under a step
  of the plan followed on the estuary (#2398), the two are bars on one scale: the plan's, then
  the bar's path's with its likely range, and the compared path's when Compare is on. The line
  under them gives both baselines. The IPCC's regional maps leave out the Very low and High
  paths: there the row says "no estimate", and no other path's figure stands in.
- **Money** — £16.2 billion for 2023–2100. The source gives neither a price year nor a discount
  rate. The homes' £401 billion is what they are worth, not damage avoided. Never divide one by
  the other.
- **Areas** — What the plan aims for in each of its 23 areas, from the
  [Environment Agency's boundaries](https://www.data.gov.uk/dataset/e3018037-5953-40a0-8162-563f0b5bc6bd/thames-estuary-2100-policy-unit-boundaries).
  Its policy P5 is less risk than today, P4 the same and P3 more. The colours are for the tide. In
  Twickenham and Richmond the river's own floods are P3. They show from under 640 km up, with the
  row open, in place of the climate's colours.
- **By when, in each area** — The plan raises the defences downstream of the Thames Barrier by 2040
  and those upstream by 2050. Which areas each date is for comes from
  [each area's own page](https://www.gov.uk/guidance/list-of-policy-units-by-local-council-thames-estuary-2100),
  never from where it lies on a map: eleven say 2040 and seven 2050. Greenwich and the Royal Docks
  give both, because the barrier stands between them. East Tilbury and Mucking Marshes, Shell Haven
  and Fobbing Marshes, and Hadleigh Marshes give no date: there the defences stay as they are.
- **Where a step applies** (#2396) — Followed on the estuary, a step about walls keeps bright the
  areas whose own page gives its date, and the others go fainter: 2040 and 2070 are the stages
  downstream, 2050 and 2090 those upstream. Greenwich and the Royal Docks are bright at both. What
  happens to the walls is said beside those areas, in the step's own words. A step about the
  barrier (2030, 2040, 2070 and 2120) lights its mark. From 2070 the mark stands for the barrier
  the plan chooses by 2040: three of its seven options keep this one, and four build a new one
  downstream, in Long Reach or Gravesend Reach. The panel says so in words, and the map draws no
  new barrier. The mark is where [Wikidata](https://www.wikidata.org/wiki/Q948363) puts the
  barrier, between the two areas the plan's pages name beside it. The map shows where a step
  applies. It shows no walls, heights or flooding.
- **An area on a tap** (#2398) — While a step is followed, a tap inside an area names it beside
  the pin and says its aim under the step: the tide's, or the tide's and the river's where they
  differ, as in Twickenham and Richmond. The answer is the area's. With it go the source and the
  note that edges are simplified, so no street or home is read from it. Two of the areas where
  the plan accepts more risk set a part apart on their own pages, and the answer says so:
  [North Kent Marshes](https://www.gov.uk/guidance/north-kent-marshes-policy-unit-thames-estuary-2100)
  proposes the same risk as today for the east end of Gravesend, and
  [Shell Haven and Fobbing Marshes](https://www.gov.uk/guidance/shell-haven-and-fobbing-marshes-policy-unit-thames-estuary-2100)
  has local exceptions to protect major infrastructure, which its page does not name. If an
  area's page changes, change `APART` in `planArea.ts` with it.
- **Left out** — Any estimate for a home, a street or a borough, and any date for flooding in the
  areas where risk is accepted: the plan has not published them.

### Updating the areas

```sh
uv run histeclipse-pipeline thames-areas
```

Run it in `data-pipeline`. It checks the source's SHA-256, turns British National Grid into
latitude and longitude, simplifies the edges to 60 m and leaves out land under 5 hectares. It
writes `public/data/thames-areas.json`: 17 KB, 6 KB compressed. The raw file is in the archive,
under `thames-areas/`. Never read a street or a home from these edges.

Each area's dates are kept in the command (`RAISE_BY` in
[`thames_areas.py`](../data-pipeline/src/histeclipse_pipeline/thames_areas.py)), as its page read
on 28 December 2026. The pages are not fetched: when one changes, read it again, change the
table and the day, and run the command.

### When to check again

Check the pages again when the plan is next reviewed, in full by 2030. The last check was the
[15-year review](https://www.gov.uk/government/publications/thames-estuary-2100-15-year-monitoring-review-non-technical-summary/thames-estuary-2100-15-year-monitoring-review-2026)
of August 2026.

## Heat and work

**Heat and work** shows how many hours a year heat and humidity take from one person doing heavy
work, and how many of them an earlier start wins back. It is one study:
[Parsons et al. 2021](https://doi.org/10.1038/s41467-021-27328-y), with
[its data](https://doi.org/10.5281/zenodo.5594470), CC BY 4.0. Its words are in
`src/features/climateFutures/heatWork.ts` and `heatWorkModel.ts`. Its maps are on Histeclipse
Earth: see [Updating heat and work](scientific-providers.md#updating-heat-and-work).

- **What is counted** — Twelve hours of work on every day of the year, in the shade, without
  cooling. The hours are worked out from the weather and a rule for how much people slow down.
  They are not counted at work.
- **For one person** — The map shows the hours one person would lose there, not the total for the
  people who live there. The study's own map by population mostly shows where people live.
- **Levels** — The study counts from 2001–2020, which was 0.99°C warmer than 1850–1900. Its steps
  of 1, 2 and 3°C are shown as about 2, 3 and 4°C. Its step of 4°C, about 5°C, is left out, as no
  other map here goes that far. It has no map for 1.5°C, so 2001–2020 stays until 2°C is passed.
- **An earlier start** — Moving the three hottest hours of work to the three coolest. The study
  gives this for the world. The site works it out for each place the same way: three times the
  hottest hour, less the three coolest. On the study's totals that gives its own 30% and 22%.
- **Money** — For the world alone, in 2017 international dollars (purchasing power parity). Workers
  and earnings stay as they are today, and nothing is discounted. It is not a forecast, and never
  to be added to another study's damages.
- **Left out** — Work in the sun, the harm to those who do not slow down, and any other way to
  adapt. The study gives no range for a place, so the panel says how unsure it is in words.

## What could it cost?

**What could it cost?** explains why the site gives no single figure for the harm to the world's
economy, and what to ask of one met elsewhere (#2060). Its words are in
`src/features/climateFutures/damageCosts.ts`. It has no data file.

- **What the IPCC could say** — Paragraph B.4.6 of the
  [summary for policymakers](https://doi.org/10.1017/9781009325844.001), with its own confidence.
  The wording is the published one, not the final draft's.
- **Four questions** — Less than what, in whose prices, in what kind of world, and what is left out.
- **Discounting** — £100 of harm in the bar's year, as counted today at 1%, 3% and 5% a year. It is
  a sum, not an estimate of harm. The rate stays the same every year. The UK Treasury's
  [Green Book](https://www.gov.uk/government/publications/the-green-book-appraisal-and-evaluation-in-central-government/the-green-book-2026)
  takes 3% for 30 years, 2.5% to year 75 and 2.25% after. Check it when a new edition is out: it was
  3.5% before 2026.
- **The withdrawn study** — [Kotz et al. 2024](https://doi.org/10.1038/s41586-024-07219-0), withdrawn by its authors on
  3 December 2025. See the [retraction note](https://doi.org/10.1038/s41586-025-09726-0). If a revised version passes peer
  review, say so here and in the panel.
- **Left out** — Any figure for the world, a country or a place, and the social cost of carbon.
