/**
 * The outlines of the world's 2,610 largest mines (#2078), from Histeclipse Earth: those of 5 km²
 * or more in the data set of [Xu et al. 2026](xu2026MinedLand), simplified to 60 m. The pipeline's
 * `mine-outlines` command writes a file for each square of 20 degrees that has any, and each is
 * fetched only when a reader comes close to it (`features/extraction/metals/closeUp.ts`).
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const STEPS = 8;
const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer());

/**
 * A mine: its number in the data set, its land never seen to change, that cleared in each step and
 * that seen green again in each, in hectares, and its rings, the first its edge and the rest
 * holes. A ring is a latitude and a longitude, then the steps to each next corner, all in the
 * file's parts of a degree.
 */
export type OutlinedMine = readonly [
  number: number,
  undated: number,
  cleared: readonly number[],
  regrown: readonly number[],
  rings: readonly (readonly number[])[],
];

const whole = (value: unknown): value is number => Number.isInteger(value);
const counted = (value: unknown): boolean => whole(value) && value >= 0;
const isSteps = (steps: unknown): boolean =>
  Array.isArray(steps) && steps.length === STEPS && steps.every(counted);
const isRing = (ring: unknown): boolean =>
  Array.isArray(ring) && ring.length >= 6 && ring.length % 2 === 0 && ring.every(whole);

/** Checked by hand: a file has up to twenty thousand corners, and a phone reads them too. */
function isMine(row: unknown): row is OutlinedMine {
  if (!Array.isArray(row) || row.length !== 5) return false;
  const [number, undated, cleared, regrown, rings] = row as unknown[];
  return (
    counted(number) &&
    counted(undated) &&
    isSteps(cleared) &&
    isSteps(regrown) &&
    Array.isArray(rings) &&
    rings.length > 0 &&
    rings.every(isRing)
  );
}

const SquareSchema = v.strictObject({
  schemaVersion: v.literal(2),
  ...HEADER,
  units: v.record(v.string(), text),
  note: text,
  /** Its south-west corner, as `s40w080`. */
  square: v.pipe(v.string(), v.regex(/^[ns]\d{2}[ew]\d{3}$/)),
  perDegree: v.pipe(v.number(), v.integer(), v.minValue(1)),
  first: year,
  ends: v.pipe(v.array(year), v.length(STEPS)),
  columns: v.array(text),
  mines: v.pipe(v.array(v.custom<OutlinedMine>(isMine, 'not a mine')), v.minLength(1)),
});

export type MineSquare = v.InferOutput<typeof SquareSchema>;

export interface MineOutlines {
  /** Whether a square has any mine to draw. */
  has(square: string): boolean;
  read(square: string): Promise<MineSquare>;
}

export async function openMineOutlines(fetchJson: Fetch): Promise<MineOutlines> {
  const read = await openRelease(fetchJson, 'mine-outlines', providers.mineOutlines);
  return { has: (square) => read.has(square), read: (square) => read(square, SquareSchema) };
}
