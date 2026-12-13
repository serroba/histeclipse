/**
 * How far away the constellations' stars are (`public/data/figure-depths.json`), written by the
 * pipeline's `figure-depths` command: every star the figures use, modern and every sky culture's,
 * with its Hipparcos position, magnitude, parallax and that parallax's error. On the sky a
 * figure's stars all look equally far; here each is placed at its own distance, so a figure can be
 * seen in 3D for what it is, stars at very different depths that line up only from near the Sun.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';

const finite = v.pipe(v.number(), v.finite());
const integer = v.pipe(v.number(), v.integer(), v.minValue(1));
const milliarcseconds = v.nullable(v.pipe(finite, v.gtValue(0)));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const FigureDepthsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  units: v.record(v.string(), v.string()),
  columns: v.tuple([
    v.literal('hip'),
    v.literal('hr'),
    v.literal('ra'),
    v.literal('dec'),
    v.literal('vmag'),
    v.literal('parallax'),
    v.literal('parallaxError'),
  ]),
  /** A row per star, in Hipparcos order. */
  stars: v.array(
    v.tuple([
      column('hip', integer),
      column('hr', v.nullable(integer)),
      column('ra', v.pipe(finite, v.minValue(0), v.maxValue(360))),
      column('dec', v.pipe(finite, v.minValue(-90), v.maxValue(90))),
      column('vmag', finite),
      column('parallax', milliarcseconds),
      column('parallaxError', milliarcseconds),
    ]),
  ),
});

export type FigureDepths = v.InferOutput<typeof FigureDepthsSchema>;
type Row = FigureDepths['stars'][number];

export async function loadFigureDepths(url: string, fetchJson: Fetch): Promise<FigureDepths> {
  return getJson(fetchJson, url, FigureDepthsSchema);
}

/** Light-years in a parsec. */
const LY_PER_PC = 3.261_563_777;
/** A parallax at least this many times its error is a sure distance: within a fifth. */
const SURE = 5;
/** Below this many times its error, a parallax gives only a least distance. */
const MEASURED = 2;

/** A figure's star placed in space. */
export interface DepthStar {
  readonly hip: number;
  readonly vmag: number;
  /** Light-years from the Sun, J2000 equatorial: where it is drawn. */
  readonly position: readonly [number, number, number];
  /** Its distance as drawn, light-years. */
  readonly lightYears: number;
  /** How sure: `sure` within a fifth; `rough`, a distance but a loose one; `least`, at least. */
  readonly certainty: 'sure' | 'rough' | 'least';
  /** The distance one error either side, light-years; the far end null when it is unbounded. */
  readonly range: readonly [number, number | null];
}

const lightYearsAt = (parallaxMas: number): number => (1000 / parallaxMas) * LY_PER_PC;

/** A unit vector towards J2000 right ascension and declination, degrees. */
function towards(ra: number, dec: number): [number, number, number] {
  const [alpha, delta] = [(ra * Math.PI) / 180, (dec * Math.PI) / 180];
  return [Math.cos(delta) * Math.cos(alpha), Math.cos(delta) * Math.sin(alpha), Math.sin(delta)];
}

/**
 * A star placed by its parallax: where the parallax is well above its error, at one over it;
 * where it is not, at the nearest it could be (one over the parallax plus twice its error), for
 * the measurement says no more than that. Null without a parallax.
 */
export function placeStar(row: Row): DepthStar | null {
  const [hip, , ra, dec, vmag, parallax, error] = row;
  if (parallax === null) return null;
  const sigma = error ?? parallax;
  const ratio = parallax / sigma;
  const certainty = ratio >= SURE ? 'sure' : ratio >= MEASURED ? 'rough' : 'least';
  const lightYears = lightYearsAt(certainty === 'least' ? parallax + 2 * sigma : parallax);
  const direction = towards(ra, dec);
  return {
    hip,
    vmag,
    position: [direction[0] * lightYears, direction[1] * lightYears, direction[2] * lightYears],
    lightYears,
    certainty,
    range: [
      lightYearsAt(parallax + sigma),
      parallax > sigma ? lightYearsAt(parallax - sigma) : null,
    ],
  };
}

/** The figures' stars, found by either number. */
export interface DepthTable {
  byHip(hip: number): DepthStar | null;
  byHr(hr: number): DepthStar | null;
}

export function depthTable(file: FigureDepths): DepthTable {
  const hips = new Map<number, Row>();
  const hrs = new Map<number, Row>();
  for (const row of file.stars) {
    hips.set(row[0], row);
    if (row[1] !== null) hrs.set(row[1], row);
  }
  const placed = (row: Row | undefined) => (row === undefined ? null : placeStar(row));
  return {
    byHip: (hip) => placed(hips.get(hip)),
    byHr: (hr) => placed(hrs.get(hr)),
  };
}
