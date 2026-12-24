/**
 * The O stars of NGC 6611 that light the Pillars of Creation (#1927), as the site serves them
 * (`data/nebulae/ngc6611-stars.json`, written by the pipeline's `nebula-ngc6611`): their types
 * from Evans et al. (2005), the ionising light of each type from Martins et al. (2005), and their
 * places on Webb's picture from Gaia DR3. The view lights the Pillars from one star standing in
 * for them all.
 *
 * Pure, but for `loadClusterLight`.
 */

import * as v from 'valibot';

import { HEADER, UNITS } from '../../data/header';
import { getJson, retryingFetch, type Fetch } from '../../util/fetchJson';
import { position } from './fieldStars';

type Triple = [number, number, number];

const text = v.pipe(v.string(), v.minLength(1));

const StarSchema = v.strictObject({
  /** Its name, as the survey that typed it gives it. */
  name: text,
  /** Its spectral type, as published. */
  type: text,
  /** The type and class its ionising light is read for: "O6.5 V". */
  row: v.pipe(v.string(), v.regex(/^O\d(?:\.5)? (?:V|III)$/)),
  /** Its Gaia DR3 source id, as text: it is too long for a JavaScript number. */
  gaia: v.pipe(v.string(), v.regex(/^\d{10,20}$/)),
  /** Right ascension, degrees, ICRS at epoch 2016.0. */
  ra: v.pipe(v.number(), v.minValue(0), v.maxValue(360)),
  /** Declination, degrees, ICRS at epoch 2016.0. */
  dec: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
  /** Hydrogen-ionising photons a second, as their log10. */
  logQ: v.pipe(v.number(), v.minValue(45), v.maxValue(51)),
  /** Across Webb's picture from its left edge, as a fraction of its width; beyond it outside 0 to 1. */
  u: v.number(),
  /** Up Webb's picture from its bottom edge, as a fraction of its height. */
  v: v.number(),
});

export const ClusterSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: UNITS,
  stars: v.pipe(v.array(StarSchema), v.minLength(1)),
});

export type ClusterStar = v.InferOutput<typeof StarSchema>;

/**
 * How deep the stars lie, in the model's units, towards the viewer: modelled, not measured.
 * McLeod et al. (2015), after Pound (1998), place the upper part of pillar 1 behind the cluster
 * and its lower part and pillars 2 and 3 in front of it; the stars go halfway between the two
 * tips of pillar 1 in the STScI model (1A at −0.75, 1B at −0.43, in `cloud.ts`).
 */
export const DEPTH = -0.59;

/**
 * Whether a star stands on the picture itself. Two do, W401 and W367: in front of the Pillars or
 * behind them, at a depth nothing measures, so their distance from them, and with it their
 * light there, is unknown. They are left out: at their small distances across the sky, a guess
 * would outweigh the rest of the cluster.
 */
function onPicture(star: ClusterStar): boolean {
  return star.u >= 0 && star.u <= 1 && star.v >= 0 && star.v <= 1;
}

/**
 * One star in the cluster's stead, in the model's units. It lies towards the stars as their
 * light at the Pillars weighs them: each star's photons over its distance squared, its distance
 * across the sky, as McLeod et al. (2016) weigh them. It stands as far away as a star with all
 * their photons would stand to give the Pillars as much light. Each star is placed where the
 * view would draw it at `DEPTH`.
 */
export function clusterLight(stars: readonly ClusterStar[]): Triple {
  let x = 0,
    y = 0,
    flux = 0,
    photons = 0;
  for (const star of stars) {
    if (onPicture(star)) continue;
    const [px, py] = position('pillars', star.u, star.v, DEPTH);
    const across = Math.hypot(px, py);
    // In units of 10⁴⁹ photons a second, to keep the sums small.
    const q = 10 ** (star.logQ - 49);
    const light = q / (across * across);
    x += (light * px) / across;
    y += (light * py) / across;
    flux += light;
    photons += q;
  }
  if (flux === 0) throw new Error('No star of NGC 6611 lies beyond the picture');
  const far = Math.sqrt(photons / flux),
    along = Math.hypot(x, y);
  return [(x / along) * far, (y / along) * far, DEPTH];
}

/** The site's copy of the cluster's stars. */
export const CLUSTER_FILE = 'data/nebulae/ngc6611-stars.json';

/** Where the cluster's light comes from, from the site's data, fetched as the Pillars open. */
export async function loadClusterLight(
  fetchJson: Fetch = retryingFetch((url, init) => fetch(url, init)),
): Promise<Triple> {
  const cluster = await getJson(fetchJson, import.meta.env.BASE_URL + CLUSTER_FILE, ClusterSchema);
  return clusterLight(cluster.stars);
}
