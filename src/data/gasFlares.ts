/**
 * Where fossil fuels come out of the ground (#2077), from Histeclipse Earth: the flares at oil and
 * gas fields, each with the gas it burned off a year ([Zhizhin et al. 2026](zhizhin2026Flares),
 * CC BY-NC 4.0). The pipeline's `gas-flares` command writes the file. Fetched only when a reader
 * asks for the places.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { loadReleaseFile } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const FIRST = 2012;
const LAST = 2025;
const YEARS = LAST - FIRST + 1;
const text = v.pipe(v.string(), v.minLength(1));
const share = v.pipe(v.number(), v.minValue(0), v.maxValue(1));
/** Millions of cubic metres of gas. */
const gas = v.pipe(v.number(), v.integer(), v.minValue(0));
const yearly = v.pipe(v.array(gas), v.length(YEARS));

/** Latitude, longitude, its kind's place in `kinds`, then each year's gas; null where not known. */
export type FlareRow = readonly [number, number, number, ...(number | null)[]];

const within = (value: unknown, least: number, most: number): boolean =>
  typeof value === 'number' && value >= least && value <= most;

/** Checked by hand: there are sixteen thousand of them, and a phone reads them too. */
export function isFlare(row: unknown): row is FlareRow {
  if (!Array.isArray(row) || row.length !== 3 + YEARS) return false;
  const [latitude, longitude, kind, ...years] = row as unknown[];
  return (
    within(latitude, -90, 90) &&
    within(longitude, -180, 180) &&
    within(kind, 0, 2) &&
    years.every((each) => each === null || within(each, 0, 1e5))
  );
}

const FlaresSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: text,
  note: text,
  first: v.literal(FIRST),
  last: v.literal(LAST),
  /** All the flares' gas each year, those left out of the list too. */
  world: yearly,
  /** The part of each year's gas the flares listed burned. */
  share: v.pipe(v.array(share), v.length(YEARS)),
  /** The part of the last year's from flares looked for in that year alone. */
  addedLast: share,
  kinds: v.tuple([v.literal('oil'), v.literal('gas'), v.literal('mixed-unknown')]),
  /** Each country's gas: the most in the last year first. */
  countries: v.pipe(
    v.array(
      v.strictObject({
        code: v.pipe(v.string(), v.regex(/^[A-Z]{3}$/)),
        name: text,
        /** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
        at: v.tuple([
          column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
          column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
        ]),
        gas: yearly,
      }),
    ),
    v.minLength(1),
  ),
  columns: v.pipe(v.array(text), v.length(3 + YEARS)),
  flares: v.pipe(v.array(v.custom<FlareRow>(isFlare, 'not a flare')), v.minLength(1)),
});

export type Flares = v.InferOutput<typeof FlaresSchema>;

export function loadFlares(fetchJson: Fetch): Promise<Flares> {
  return loadReleaseFile(fetchJson, 'flares', providers.flares, 'flares', FlaresSchema);
}
