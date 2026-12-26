# One place's plan: London and the Thames

[Climate futures](climate-impacts.md) compares paths that cut emissions. **One city's plan ·
London** shows the other half: what a place does about the change that still comes (#2060). It is
one documented case, [Thames Estuary 2100](https://www.gov.uk/guidance/managing-future-flood-risk-and-thames-barrier-thames-estuary-2100),
by the Environment Agency, under the Open Government Licence v3.0.

The facts are written by hand from the plan's own pages, in
`src/features/climateFutures/thamesModel.ts` and `thamesPlan.ts`. The 23 areas are a data file.

- **Steps** — The plan's deadlines. They follow the time bar, not the path picked. The plan says
  faster or slower rise can move them, but not by how much, so the site doesn't either.
- **Baseline** — The defences kept in repair and never raised. Each deadline is when the plan
  expects a part of them to stop giving the protection required.
- **The sea it prepares for** — 1.15 m by 2100, from 1981–2000, on the highest of the UK's 2018
  scenarios. The paths beside it are the IPCC's, from 1995–2014, at the nearest 1° sea point to
  Sheerness. The two baselines differ by some centimetres. They are not adjusted.
- **Money** — £16.2 billion for 2023–2100. The source gives neither a price year nor a discount
  rate. The homes' £401 billion is what they are worth, not damage avoided. Never divide one by
  the other.
- **Areas** — What the plan aims for in each of its 23 areas, from the
  [Environment Agency's boundaries](https://www.data.gov.uk/dataset/e3018037-5953-40a0-8162-563f0b5bc6bd/thames-estuary-2100-policy-unit-boundaries).
  Its policy P5 is less risk than today, P4 the same and P3 more. The colours are for the tide. In
  Twickenham and Richmond the river's own floods are P3. They show from under 640 km up, with the
  row open, in place of the climate's colours.
- **Left out** — Any estimate for a home, a street or a borough, and any date for flooding in the
  areas where risk is accepted: the plan has not published them.

## Updating the areas

```sh
uv run histeclipse-pipeline thames-areas
```

Run it in `data-pipeline`. It checks the source's SHA-256, turns British National Grid into
latitude and longitude, simplifies the edges to 60 m and leaves out land under 5 hectares. It
writes `public/data/thames-areas.json`: 16 KB, 5 KB compressed. The raw file is in the archive,
under `thames-areas/`. Never read a street or a home from these edges.

## When to check again

Check the pages again when the plan is next reviewed, in full by 2030. The last check was the
[15-year review](https://www.gov.uk/government/publications/thames-estuary-2100-15-year-monitoring-review-non-technical-summary/thames-estuary-2100-15-year-monitoring-review-2026)
of August 2026.
