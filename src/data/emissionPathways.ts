/**
 * How much CO₂ four groups of the IPCC's mitigation pathways add by 2100, and how warm it gets
 * (`public/data/emission-pathways.json`, #2062), written by the pipeline's `emission-pathways`
 * command. Statistics over each group's runs, year by year: no run is in the file, and how many a
 * group has says nothing of how likely it is. They are not the site's five paths (`warmingTypes`),
 * each of which is one run; these are the many runs that end near one warming.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER, UNITS } from './header';

const GROUP_IDS = ['C1', 'C2', 'C3', 'C6'] as const;

const text = v.pipe(v.string(), v.minLength(1));
const number = v.pipe(v.number(), v.finite());
const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const year = v.pipe(v.number(), v.integer(), v.minValue(2020), v.maxValue(2100));
const list = v.array(number);

const GroupSchema = v.pipe(
  v.strictObject({
    /** The IPCC's category. */
    id: v.picklist(GROUP_IDS),
    name: text,
    /** The IPCC's rule for the category, in plain words. */
    rule: text,
    runs: count,
    /** The year half the runs have reached net zero CO₂, or null; and how many ever do. */
    netZero: v.strictObject({ year: v.nullable(year), runs: count }),
    /** All CO₂ added since the start of `first`, by the end of each year: median and range. */
    added: v.strictObject({ low: list, best: list, high: list }),
    /** The median warming each year. */
    warming: list,
  }),
  v.check(
    ({ added: { low, best, high } }) =>
      best.every((value, i) => (low[i] ?? value) <= value && value <= (high[i] ?? value)),
    'the median is within its range, year by year',
  ),
  v.check(({ netZero, runs }) => netZero.runs <= runs, 'no more runs get there than there are'),
);

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const EmissionPathwaysSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: UNITS,
    range: text,
    first: year,
    last: year,
    /** CO₂ left for an even chance of staying below each warming, from the start of a year. */
    left: v.pipe(
      v.array(
        v.strictObject({
          /** The registry id of its source. */
          source: text,
          from: year,
          unit: text,
          below: v.strictObject({ '1.5': number, '2': number }),
        }),
      ),
      v.length(2),
    ),
    groups: v.pipe(v.array(GroupSchema), v.length(GROUP_IDS.length)),
  }),
  v.check(
    ({ first, last, groups }) =>
      groups.every(({ added, warming }) =>
        [added.low, added.best, added.high, warming].every(
          ({ length }) => length === last - first + 1,
        ),
      ),
    'a value for every year',
  ),
);

export type EmissionPathways = v.InferOutput<typeof EmissionPathwaysSchema>;
export type PathwayGroup = EmissionPathways['groups'][number];

export const loadEmissionPathways = (url: string, fetchJson: Fetch): Promise<EmissionPathways> =>
  getJson(fetchJson, url, EmissionPathwaysSchema);
