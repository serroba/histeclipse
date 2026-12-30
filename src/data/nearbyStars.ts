/**
 * The stars round the Sun in 3D (`public/data/nearby-stars.json`), written by the pipeline's
 * `nearby-stars` command: the Hipparcos stars whose parallax is at least five times its error,
 * out to some 1,600 light-years, a row each, brightest first. Each is placed in space by its
 * direction and parallax, and given its brightness at 10 parsecs (its absolute magnitude), so it
 * can be drawn as bright as it looks from wherever the camera is.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';
import { HEADER_ADDED } from './header';

const finite = v.pipe(v.number(), v.finite());

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const NearbyStarsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  units: v.record(v.string(), v.string()),
  epoch: v.literal(2000),
  minParallaxOverError: v.pipe(finite, v.minValue(1)),
  columns: v.tuple([
    v.literal('ra'),
    v.literal('dec'),
    v.literal('parallax'),
    v.literal('vmag'),
    v.literal('bv'),
  ]),
  /** A row per star, brightest first: degrees, degrees, mas, magnitudes, magnitudes or null. */
  stars: v.array(
    v.tuple([
      column('ra', v.pipe(finite, v.minValue(0), v.maxValue(360))),
      column('dec', v.pipe(finite, v.minValue(-90), v.maxValue(90))),
      column('parallax', v.pipe(finite, v.gtValue(0))),
      column('vmag', finite),
      column('bv', v.nullable(finite)),
    ]),
  ),
});

export type NearbyStars = v.InferOutput<typeof NearbyStarsSchema>;

export async function loadNearbyStars(url: string, fetchJson: Fetch): Promise<NearbyStars> {
  return getJson(fetchJson, url, NearbyStarsSchema);
}

/** Light-years in a parsec. */
const LY_PER_PC = 3.261_563_777;

/** The stars ready to draw: positions from the Sun in light-years (J2000), as bright and coloured. */
export interface StarPoints {
  readonly count: number;
  /** x, y, z per star: light-years from the Sun, J2000 equatorial. */
  readonly positions: Float32Array;
  /** Absolute magnitude per star: its V magnitude at 10 parsecs. */
  readonly absolute: Float32Array;
  /** Linear r, g, b per star. */
  readonly colours: Float32Array;
}

/** A star's absolute magnitude from its V magnitude and its parallax in mas. */
export function absoluteMagnitude(vmag: number, parallaxMas: number): number {
  return vmag + 5 * Math.log10(parallaxMas / 100);
}

/** Linear r, g, b for a star of B−V colour index `bv` (null when not measured). */
type Colour = (bv: number | null) => readonly [number, number, number];

/** The stars ready to draw, each coloured by `colourOf` its B−V index. */
export function starPoints(stars: Pick<NearbyStars, 'stars'>, colourOf: Colour): StarPoints {
  const count = stars.stars.length;
  const positions = new Float32Array(count * 3);
  const absolute = new Float32Array(count);
  const colours = new Float32Array(count * 3);
  stars.stars.forEach(([ra, dec, parallax, vmag, bv], k) => {
    const lightYears = (1000 / parallax) * LY_PER_PC;
    const [alpha, delta] = [(ra * Math.PI) / 180, (dec * Math.PI) / 180];
    positions.set(
      [
        lightYears * Math.cos(delta) * Math.cos(alpha),
        lightYears * Math.cos(delta) * Math.sin(alpha),
        lightYears * Math.sin(delta),
      ],
      k * 3,
    );
    absolute[k] = absoluteMagnitude(vmag, parallax);
    colours.set(colourOf(bv), k * 3);
  });
  return { count, positions, absolute, colours };
}
