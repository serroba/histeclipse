/**
 * The Milky Way's dust as Drimmel & Spergel (2001) fitted it to the far-infrared sky (their
 * Tables 1 and 2), as points to draw: a disc, exponential in radius, with a hole inside half the
 * Sun's radius, thickening outwards; and a lane along each arm. Each point carries its share of
 * how much green light the dust stops, looking straight through the plane.
 *
 * The lanes lie on the inside of the arms, 150 pc nearer the centre than the masers the arms are
 * fitted to: hot dust is found on each arm's inner edge, the masers about 150 pc further out
 * (Vallée 2022). They run only where this model draws the arms (`galaxyModel.ts`), not along
 * Drimmel & Spergel's own four spirals.
 *
 * In time the disc's dust goes round with the stars and the lanes with the arms' pattern, as
 * `positionsAt` turns the two populations they borrow.
 *
 * Pure: numbers only, seeded.
 */

import { armEnds, armsAlong, seeded, type GalaxyModel, type GalaxyPoint } from './galaxyModel';
import { R0_KPC } from './milkyWay';

/** Their Sun, 8 kpc out: the lengths given as shares of it. */
const THEIR_SUN = 8;
/** κV ρ0: green light stopped per kpc in the plane, extrapolated to the centre. */
const DISC_DEPTH = 0.018 * 1098;
const DISC = { length: 2.26, height: 0.1344, flare: 0.0148, flareFrom: 4.4 } as const;
/** The hole: inside this radius the density falls as a Gaussian this wide. */
const HOLE = { within: 0.5 * THEIR_SUN, width: 0.25 * THEIR_SUN } as const;
/** κV ρa: the same along the middle of a lane, and the lane's half-width per kpc out. */
const LANE = { depth: 0.018 * 162, width: 0.0641, height: 0.08, cutFrom: 6.71, cutLength: 2.07 };
/** A lane is drawn this much narrower than their fit, and as much deeper, its dust the same: a
 * choice, for at their width it is wider than the arm beside it and does not read as a lane. */
const NARROWED = 2.5;
/** And its dust drawn this many times as deep: a choice too, for the eye to find the lanes. */
const DEEPENED = 2.5;
/** How far inside the masers' line the dust lies, kpc (Vallée 2022). */
export const LANE_INSIDE = 0.15;
/** Where the disc's dust is drawn to, kpc. */
const EDGE = 15;

/** Points in the disc and in the lanes: enough that neither shows its points. */
const DISC_POINTS = 9000;
const LANE_POINTS = 9000;

const discHeight = (r: number): number =>
  DISC.height + DISC.flare * Math.max(0, r - DISC.flareFrom);

/** How much of the green light the disc's dust stops straight through it at `r` kpc: its optical
 * depth. A sech² layer of height h holds 2h of its middle's density. */
export function discDepth(r: number): number {
  const at = Math.max(r, HOLE.within);
  const hole = r < HOLE.within ? Math.exp(-(((r - HOLE.within) / HOLE.width) ** 2)) : 1;
  return DISC_DEPTH * Math.exp(-at / DISC.length) * hole * 2 * discHeight(r);
}

/** The same through the middle of a lane at `r` kpc. */
export function laneDepth(r: number): number {
  return (
    DEEPENED *
    NARROWED *
    LANE.depth *
    2 *
    LANE.height *
    Math.exp(-Math.max(0, r - LANE.cutFrom) / LANE.cutLength)
  );
}

/** The dust's points, as `positionsAt` turns them, and each one's optical depth × area, kpc². */
export interface GalaxyDust extends GalaxyModel {
  readonly depth: Float32Array;
}

/** A height in a sech² layer. */
const sech2 = (random: () => number, h: number): number =>
  h * Math.atanh(Math.min(0.9999, 2 * random() - 1));

/** The dust as drawn: the same points every time. */
export function galaxyDust(seed = 20_260_613): GalaxyDust {
  const random = seeded(seed);
  const points: GalaxyPoint[] = [];
  const depth: number[] = [];
  // Spread evenly over the disc's area, each point as deep as the dust there.
  for (let i = 0; i < DISC_POINTS; i++) {
    const radius = EDGE * Math.sqrt((i + random()) / DISC_POINTS);
    const azimuth = 2 * Math.PI * ((i * 0.618_033_988_75) % 1);
    const height = sech2(random, discHeight(radius));
    points.push({ population: 'thin', radius, azimuth, height, arm: null });
    depth.push((discDepth(radius) * Math.PI * EDGE ** 2) / DISC_POINTS);
  }
  armsAlong(random, LANE_POINTS, (r, azimuth, arm, share) => {
    const radius = Math.max(0.1, r - LANE_INSIDE);
    const width = (LANE.width / NARROWED) * Math.min(radius, R0_KPC * 1.5);
    const across = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    const height = sech2(random, LANE.height);
    points.push({ population: 'young', radius: radius + across * width, azimuth, height, arm });
    depth.push(laneDepth(radius) * Math.sqrt(2 * Math.PI) * width * share * armEnds(arm, azimuth));
  });
  return { count: points.length, points, depth: Float32Array.from(depth) };
}
