/**
 * The world's groundwater (#2081), from Histeclipse Earth: how fast it drops or rises in each
 * aquifer studied, and how deep it was each year where the wells are shared
 * ([Jasechko et al. 2024](jasechko2024), CC BY 4.0). The pipeline's `groundwater` command writes
 * the file. Fetched only when a reader turns the layer on.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { loadReleaseFile } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

/** Its name, metres deeper a year, the wells that is from, and its rings, packed as steps. */
type PackedAquifer = readonly [string, number, number, readonly (readonly number[])[]];
/** A square's south-west corner, its wells, and its change each year, in tenths of a metre. */
type PackedSquare = readonly [number, number, number, readonly (number | null)[]];

const whole = (value: unknown, least: number, most: number): value is number =>
  Number.isInteger(value) && Number(value) >= least && Number(value) <= most;

/** Checked by hand: they hold some fifty thousand numbers, and a phone reads them too. */
export const isAquifer = (row: unknown): row is PackedAquifer =>
  Array.isArray(row) &&
  row.length === 4 &&
  typeof row[0] === 'string' &&
  row[0] !== '' &&
  typeof row[1] === 'number' &&
  whole(row[2], 1, 1e6) &&
  Array.isArray(row[3]) &&
  row[3].length > 0 &&
  row[3].every(
    (ring: unknown) =>
      Array.isArray(ring) &&
      ring.length >= 6 &&
      ring.length % 2 === 0 &&
      ring.every((part) => whole(part, -36000, 36000)),
  );

export const isSquare = (row: unknown): row is PackedSquare =>
  Array.isArray(row) &&
  row.length === 4 &&
  whole(row[0], -90, 89) &&
  whole(row[1], -180, 179) &&
  whole(row[2], 1, 1e6) &&
  Array.isArray(row[3]) &&
  row[3].every((change) => change === null || whole(change, -1000, 1000));

const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer(), v.minValue(1900), v.maxValue(2100));

const GroundwaterSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ trend: text, years: text, outline: text }),
    first: year,
    last: year,
    /** The year the others are measured against, and the first of the trends. */
    against: year,
    /** The largest first. */
    aquifers: v.pipe(v.array(v.custom<PackedAquifer>(isAquifer, 'not an aquifer')), v.minLength(1)),
    squares: v.pipe(v.array(v.custom<PackedSquare>(isSquare, 'not a square')), v.minLength(1)),
  }),
  v.check(
    ({ first, last, against, squares }) =>
      first <= against &&
      against <= last &&
      squares.every(([, , , change]) => change.length === last - first + 1),
    'a change for each year',
  ),
);

export interface Aquifer {
  readonly name: string;
  /** Metres deeper each year; below nothing where the water rises. */
  readonly trend: number;
  readonly wells: number;
  /** Each a run of latitudes and longitudes, in degrees; the last corner joins the first. */
  readonly rings: readonly (readonly number[])[];
}

export interface WellSquare {
  /** Its south-west corner; it is a degree wide and high. */
  readonly south: number;
  readonly west: number;
  readonly wells: number;
  /** Metres deeper than in the year `against`, by the year from `first`; null where unknown. */
  readonly change: readonly (number | null)[];
}

export interface Groundwater {
  readonly first: number;
  readonly last: number;
  readonly against: number;
  readonly aquifers: readonly Aquifer[];
  readonly squares: readonly WellSquare[];
}

/** A ring's corners in degrees, from its first one and the steps on, in hundredths. */
export function corners(ring: readonly number[]): number[] {
  const at: [number, number] = [0, 0];
  return ring.map((step, i) => {
    const side = i % 2 === 0 ? 0 : 1;
    at[side] += step;
    return at[side] / 100;
  });
}

export async function loadGroundwater(fetchJson: Fetch): Promise<Groundwater> {
  const { groundwater } = providers;
  const { first, last, against, aquifers, squares } = await loadReleaseFile(
    fetchJson,
    'groundwater',
    groundwater,
    'groundwater',
    GroundwaterSchema,
  );
  return {
    first,
    last,
    against,
    aquifers: aquifers.map(([name, trend, wells, rings]) => ({
      name,
      trend,
      wells,
      rings: rings.map(corners),
    })),
    squares: squares.map(([south, west, wells, change]) => ({
      south,
      west,
      wells,
      change: change.map((tenths) => (tenths === null ? null : tenths / 10)),
    })),
  };
}
