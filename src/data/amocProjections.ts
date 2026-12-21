/** Annual CMIP6 strength anomalies from the upper right panel of AR6 Figure 9.10. */
import * as v from 'valibot';
import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { SCENARIOS } from './warmingTypes';

const count = v.pipe(v.number(), v.integer(), v.minValue(1));
const sv = v.pipe(v.number(), v.finite());
const series = v.strictObject({
  id: v.string(),
  name: v.picklist(SCENARIOS),
  models: count,
  models2100: count,
  points: v.pipe(
    v.array(
      v.strictTuple([
        column('year', v.pipe(v.number(), v.integer())),
        column('mean', sv),
        column('lower', sv),
        column('upper', sv),
      ]),
    ),
    v.length(86),
  ),
});

export const AmocProjectionsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  baseline: v.literal('1860–1879'),
  units: v.literal('Sv'),
  statistic: v.string(),
  spread: v.string(),
  scenarios: v.pipe(v.array(series), v.length(SCENARIOS.length)),
});

export type AmocProjections = v.InferOutput<typeof AmocProjectionsSchema>;

export async function loadAmocProjections(
  base: string,
  fetchJson: Fetch,
): Promise<AmocProjections> {
  const index = await getJson(
    fetchJson,
    base + 'data/amoc-projections.json',
    AmocProjectionsSchema,
  );
  for (const name of SCENARIOS) {
    const path = index.scenarios.find((item) => item.name === name);
    if (
      path?.points.every(
        ([year, mean, low, high], i) => year === 2015 + i && low <= mean && high >= mean,
      ) !== true
    ) {
      throw new Error('Incomplete AMOC projections for ' + name);
    }
  }
  return index;
}
