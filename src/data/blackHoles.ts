/**
 * The black holes stars left in the Milky Way that have been weighed (`public/data/black-holes.json`),
 * kept by hand from the papers that weighed them: where each is, how far, how heavy, what goes
 * round it and which papers say so. Sagittarius A*, the giant at the centre, has its own card and
 * is not among them.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const text = v.pipe(v.string(), v.minLength(1));
const positive = v.pipe(v.number(), v.finite(), v.gtValue(0));

/**
 * A measurement: the best value with one standard deviation either side, or only a range, or
 * only the least (`low`) or the most (`high`) it can be.
 */
const MeasuredSchema = v.pipe(
  v.strictObject({
    best: v.optional(positive),
    low: v.optional(positive),
    high: v.optional(positive),
  }),
  v.check(
    ({ best, low, high }) =>
      (best ?? low ?? high) !== undefined &&
      (low ?? 0) <= (best ?? high ?? Infinity) &&
      (best ?? 0) <= (high ?? Infinity),
    'expected a best value, a low one or a high one, in order',
  ),
);

const angle = v.pipe(v.number(), v.minValue(0), v.ltValue(360));

/** The star going round it: its mass, how hot its surface is and how wide it is (Suns). */
const StarSchema = v.strictObject({
  suns: MeasuredSchema,
  kelvin: v.optional(positive),
  width: v.optional(positive),
});

/**
 * The shape of the orbit and how it lies in space, as far as each is measured: `tilt` is its
 * inclination to the plane of the sky; `node`, `periapsis` and `nearestJd`, always together,
 * place the star on it (`astro/blackHoleOrbits.ts`).
 */
const OrbitSchema = v.pipe(
  v.strictObject({
    eccentricity: v.optional(v.pipe(v.number(), v.minValue(0), v.ltValue(1))),
    tilt: v.optional(v.pipe(v.number(), v.minValue(0), v.maxValue(180))),
    node: v.optional(angle),
    periapsis: v.optional(angle),
    nearestJd: v.optional(positive),
  }),
  v.check(
    ({ eccentricity, tilt, node, periapsis, nearestJd }) =>
      [node, periapsis, nearestJd].every((each) => each === undefined) ||
      [eccentricity, tilt, node, periapsis, nearestJd].every((each) => each !== undefined),
    'expected an orbit placed in space whole, or not placed',
  ),
);

const BlackHoleSchema = v.strictObject({
  /** Its key in a link: `galactic=gaia-bh27`. */
  key: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
  name: text,
  /** Quiet, with a star going round it; feeding on its star, seen in X-rays; or alone. */
  kind: v.picklist(['quiet', 'xray', 'lone']),
  ra: v.pipe(v.number(), v.minValue(0), v.ltValue(360)),
  dec: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
  constellation: text,
  /** From the Sun, kiloparsecs. */
  kpc: MeasuredSchema,
  /** Its mass, in Suns. */
  suns: MeasuredSchema,
  /** How long the two take to go round each other; null for one alone. */
  periodDays: v.nullable(positive),
  /** What goes round it, where the papers say. */
  partner: v.optional(text),
  star: v.optional(StarSchema),
  orbit: v.optional(OrbitSchema),
  /** The year it was first seen or shown to be one. */
  found: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1960))),
  /** Its other names, with citations. */
  also: v.optional(v.pipe(v.array(text), v.minLength(1))),
  sources: v.pipe(v.array(text), v.minLength(1)),
  /** What to know of it, with citations. */
  note: v.optional(text),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const BlackHolesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.record(v.string(), text),
  holes: v.pipe(v.array(BlackHoleSchema), v.minLength(1)),
});

export type Measured = v.InferOutput<typeof MeasuredSchema>;
export type BlackHole = v.InferOutput<typeof BlackHoleSchema>;
export type BlackHoleKind = BlackHole['kind'];

/** One value to place or sort it by: the best, else the middle of the range, else its one end. */
export function valueOf({ best, low, high }: Measured): number {
  if (best !== undefined) return best;
  if (low !== undefined && high !== undefined) return (low + high) / 2;
  return low ?? high ?? 0;
}

export async function loadBlackHoles(url: string, fetchJson: Fetch): Promise<readonly BlackHole[]> {
  return (await getJson(fetchJson, url, BlackHolesSchema)).holes;
}
