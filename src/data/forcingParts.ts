/**
 * What each gas and aerosol does to the climate (`public/data/forcing-parts.json`, #2062), written
 * by the pipeline's `forcing-parts` command: forcing by cause, as assessed to 2025 and on each
 * emissions path from 2015 to 2100; the emissions behind it; and each path's warming by cause at
 * the end of the century. The years to 2025 are estimated from observed gases and emissions, not
 * measured directly. A range is its source's own, and never a sum of others: a cause without one
 * has no published range.
 */

import * as v from 'valibot';

import { HEADER } from './header';
import { SCENARIOS } from './warmingTypes';

/** The causes that add up to the total, each counted once. */
export const FORCING_CAUSES = [
  'co2',
  'ch4',
  'n2o',
  'halogenated',
  'ozone',
  'aerosols',
  'minor',
  'natural',
] as const;
/** The two ways aerosols act, both already counted in `aerosols`. */
const AEROSOL_EFFECTS = ['aerosolsRadiation', 'aerosolsClouds'] as const;
/** The substances whose emissions are given. */
export const EMITTED = ['ch4', 'n2o', 'so2', 'bc'] as const;
/** The groups Figure SPM.4 splits warming into, after its total. */
export const WARMING_CAUSES = ['total', 'co2', 'otherGases', 'aerosolsLand'] as const;

const text = v.pipe(v.string(), v.minLength(1));
const number = v.pipe(v.number(), v.finite());
const year = v.pipe(v.number(), v.integer(), v.minValue(1750), v.maxValue(2100));
const described = { name: text, note: text } as const;

/** One value a year; `low` and `high` are the ends of the 5–95% range, where there is one. */
const YearsSchema = v.pipe(
  v.strictObject({
    best: v.pipe(v.array(number), v.minLength(1)),
    low: v.optional(v.array(number)),
    high: v.optional(v.array(number)),
  }),
  v.check(
    ({ low, high }) => (low === undefined) === (high === undefined),
    'a range has both its ends',
  ),
  v.check(
    ({ best, low = best, high = best }) =>
      low.length === best.length &&
      high.length === best.length &&
      best.every((value, i) => (low[i] ?? value) <= value && value <= (high[i] ?? value)),
    'the best estimate is within its range, year by year',
  ),
);

const pathCauses = v.strictObject(
  v.entriesFromList([...FORCING_CAUSES, ...AEROSOL_EFFECTS], YearsSchema),
);
const assessedCauses = v.strictObject(
  v.entriesFromList([...FORCING_CAUSES, ...AEROSOL_EFFECTS, 'total'], YearsSchema),
);

/** Years from `first` to `last`, and the registry id of the source they come from. */
const span = { first: year, last: year, source: text } as const;

const spans = (causes: Record<string, { best: number[] }>, first: number, last: number): boolean =>
  Object.values(causes).every(({ best }) => best.length === last - first + 1);

const ForcingSchema = v.strictObject({
  unit: text,
  /** The year forcing is counted from. */
  baseline: text,
  range: text,
  causes: v.array(
    v.strictObject({
      id: v.picklist([...FORCING_CAUSES, ...AEROSOL_EFFECTS, 'total']),
      ...described,
      /** The cause that already counts it. */
      partOf: v.optional(v.literal('aerosols')),
    }),
  ),
  assessed: v.pipe(
    v.strictObject({ ...span, causes: assessedCauses }),
    v.check(({ causes, first, last }) => spans(causes, first, last), 'a value every year'),
  ),
  paths: v.pipe(
    v.strictObject({
      ...span,
      causes: v.strictObject(v.entriesFromList(SCENARIOS, pathCauses)),
    }),
    v.check(
      ({ causes, first, last }) => Object.values(causes).every((each) => spans(each, first, last)),
      'a value every year',
    ),
  ),
});

const EmissionsSchema = v.pipe(
  v.strictObject({
    source: text,
    first: year,
    /** The last year of the history every path shares. */
    historyEnd: year,
    /** The years the paths give a value for. */
    steps: v.pipe(v.array(year), v.minLength(1)),
    substances: v.pipe(
      v.array(
        v.strictObject({
          id: v.picklist(EMITTED),
          ...described,
          unit: text,
          /** One value a year, from `first` to `historyEnd`. */
          history: v.array(number),
          /** One value for each of `steps`. */
          paths: v.strictObject(v.entriesFromList(SCENARIOS, v.array(number))),
        }),
      ),
      v.length(EMITTED.length),
    ),
  }),
  v.check(
    ({ first, historyEnd, steps, substances }) =>
      substances.every(
        ({ history, paths }) =>
          history.length === historyEnd - first + 1 &&
          Object.values(paths).every((values) => values.length === steps.length),
      ),
    'a value for every year of history and every step of a path',
  ),
);

const WarmingSchema = v.strictObject({
  source: text,
  unit: text,
  /** The years warming is counted from. */
  baseline: text,
  range: text,
  /** The years averaged. */
  first: year,
  last: year,
  causes: v.array(v.strictObject({ id: v.picklist(WARMING_CAUSES), ...described })),
  paths: v.strictObject(
    v.entriesFromList(
      SCENARIOS,
      v.strictObject(
        v.entriesFromList(
          WARMING_CAUSES,
          v.pipe(
            v.strictObject({ best: number, low: number, high: number }),
            v.check(({ best, low, high }) => low <= best && best <= high, 'best is in its range'),
          ),
        ),
      ),
    ),
  ),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const ForcingPartsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  forcing: ForcingSchema,
  emissions: EmissionsSchema,
  warming: WarmingSchema,
});
