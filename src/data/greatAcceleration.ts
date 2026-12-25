/**
 * The Great Acceleration's curves (`public/data/great-acceleration.json`, #2072, #2073), written
 * by the pipeline's `great-acceleration` command. The 2015 update drew 24 curves from 1750, 12 of
 * human activity and 12 of the Earth system; the file accounts for each once: rebuilt from an open
 * source as a value for every year from its first to its last, served by another of the site's
 * files, or not rebuilt yet, with why. Each curve's years come in parts that say which sources
 * gave them and how (`ways`): reported, projected, filled, summed, carried on, or worked out here
 * from a source's records or grid (`derived`), which the curve's `note` then explains.
 */

import * as v from 'valibot';

import { HEADER } from './header';

/** The 24 curves of the 2015 update, each in its group. */
export const CURVES = {
  population: 'socio-economic',
  gdp: 'socio-economic',
  fdi: 'socio-economic',
  urban: 'socio-economic',
  energy: 'socio-economic',
  fertiliser: 'socio-economic',
  dams: 'socio-economic',
  water: 'socio-economic',
  paper: 'socio-economic',
  transport: 'socio-economic',
  telecoms: 'socio-economic',
  tourism: 'socio-economic',
  co2: 'earth-system',
  n2o: 'earth-system',
  ch4: 'earth-system',
  ozone: 'earth-system',
  temperature: 'earth-system',
  acidification: 'earth-system',
  fish: 'earth-system',
  shrimp: 'earth-system',
  nitrogen: 'earth-system',
  forest: 'earth-system',
  land: 'earth-system',
  biosphere: 'earth-system',
} as const;

type CurveId = keyof typeof CURVES;

const IDS = Object.keys(CURVES) as CurveId[];
const FIRST = 1750;
const LAST = 2025;

const year = v.pipe(v.number(), v.integer(), v.minValue(FIRST), v.maxValue(LAST));
const text = v.pipe(v.string(), v.minLength(1));
const named = {
  id: v.picklist(IDS),
  group: v.picklist(['socio-economic', 'earth-system']),
  name: text,
};

const PartSchema = v.strictObject({
  first: year,
  last: year,
  /** Registry ids (`src/sources/sources.json`) of the sources these years come from. */
  sources: v.pipe(v.array(text), v.minLength(1)),
  how: v.picklist(['reported', 'projected', 'summed', 'between', 'growth', 'shifted', 'derived']),
});

/** For a flow (a yearly amount), each year's running share of its total, and when half was. */
const FlowSchema = v.strictObject({
  halfBy: year,
  share: v.array(v.pipe(v.number(), v.minValue(0), v.maxValue(100))),
});

const CurveSchema = v.pipe(
  v.strictObject({
    ...named,
    unit: text,
    first: year,
    last: year,
    /** One value a year, from `first` to `last`. */
    values: v.array(v.pipe(v.number(), v.finite())),
    parts: v.pipe(v.array(PartSchema), v.minLength(1)),
    flow: v.optional(FlowSchema),
    /** How the curve was worked out and what it leaves out, where a reader needs to know. */
    note: v.optional(text),
  }),
  v.check(
    (curve) => curve.values.length === curve.last - curve.first + 1,
    'a curve has a value for every year from its first to its last',
  ),
  v.check(
    (curve) =>
      curve.parts.every(
        (part, i) =>
          part.first <= part.last &&
          part.first === (i === 0 ? curve.first : (curve.parts[i - 1]?.last ?? 0) + 1),
      ) && curve.parts.at(-1)?.last === curve.last,
    "a curve's parts run on from each other, from its first year to its last",
  ),
  v.check(
    (curve) =>
      curve.flow === undefined ||
      (curve.flow.share.length === curve.values.length &&
        curve.flow.share.at(-1) === 100 &&
        curve.flow.halfBy >= curve.first &&
        curve.flow.halfBy <= curve.last &&
        curve.flow.share.every((share, i) => i === 0 || share >= (curve.flow?.share[i - 1] ?? 0))),
    "a flow's share rises to 100 over the curve's years, and half is reached within them",
  ),
  v.check(
    (curve) => curve.note !== undefined || curve.parts.every((part) => part.how !== 'derived'),
    'a curve worked out here says how in its note',
  ),
);

/** A curve rebuilt as a value a year. */
export type MeasuredCurve = v.InferOutput<typeof CurveSchema>;

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const GreatAccelerationSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(2),
    ...HEADER,
    first: v.literal(FIRST),
    last: v.literal(LAST),
    /** What each way of making a year means, in words. */
    ways: v.strictObject({
      reported: text,
      projected: text,
      summed: text,
      between: text,
      growth: text,
      shifted: text,
      derived: text,
    }),
    curves: v.array(CurveSchema),
    /** Curves another of the site's files serves: its path under `public/data`. */
    elsewhere: v.array(
      v.strictObject({
        ...named,
        file: v.pipe(v.string(), v.regex(/^[a-z0-9-]+(?:\/[a-z0-9-]+)*\.json$/)),
        note: text,
      }),
    ),
    /** Curves not rebuilt yet, and why. */
    missing: v.array(v.strictObject({ ...named, why: text })),
  }),
  v.check((file) => {
    const ids = [...file.curves, ...file.elsewhere, ...file.missing].map((each) => each.id);
    return ids.length === IDS.length && new Set(ids).size === IDS.length;
  }, 'each of the 24 curves is rebuilt, served elsewhere or missing, once'),
  v.check(
    (file) =>
      [...file.curves, ...file.elsewhere, ...file.missing].every(
        (each) => CURVES[each.id] === each.group,
      ),
    'each curve is in its group',
  ),
);
