/**
 * Where the close-up is seen from: the whole orbit, the black hole itself, or the way Earth sees
 * it. A view is an angle round the stage and above it, and a distance in radii of the horizon.
 *
 * Pure: numbers only.
 */

import type { HoleSpace, Triple } from './space';

export interface View {
  readonly round: number;
  readonly up: number;
  readonly away: number;
  /** Follow the gas from the star. 0 keeps the black hole centred, 1 frames the pair. */
  readonly follow?: number;
}

/** The shorter side of the screen looks this far across, radians. */
export const ACROSS = 0.82;
/** As near as the camera goes, twice as far as light itself can go round. */
const NEAREST = 5;
/** Beside the black hole: its dark disc a fifth of the way across, or its bright disc whole. */
const BESIDE = 26;
/** As far as it goes from one alone in space. */
const ALONE = 4000;
/** How high it looks over an orbit from, radians; and over a disc of gas, low, to see it bent. */
const OVER_ORBIT = 0.5;
const OVER_DISC = 0.2;
const STEEPEST = 1.5;

export interface Limits {
  readonly nearest: number;
  readonly farthest: number;
}

const farOut = ({ orbit }: HoleSpace): number | null =>
  orbit === null ? null : orbit.a * (1 + orbit.e);

export function nearestView(space: HoleSpace): Limits {
  const far = farOut(space);
  return { nearest: NEAREST, farthest: far === null ? ALONE : 4.2 * far };
}

/** Looking along `way` from the other side of the hole: the camera's angles. */
function against([x, y, z]: Triple): { round: number; up: number } {
  return { round: Math.atan2(-z, -x), up: Math.asin(Math.min(1, Math.max(-1, -y))) };
}

/** The whole orbit; none for a black hole alone. */
export function orbitView(space: HoleSpace): View | null {
  const far = farOut(space);
  if ((space.wind || space.stream || space.outburst) && far !== null)
    return { round: 1.1, up: space.outburst ? -0.46 : 0.46, away: (space.wind ? 3.5 : 3.18) * far };
  // From the side of its farthest point, a quarter round, so the long way lies across.
  return far === null ? null : { round: 1.1, up: OVER_ORBIT, away: 2.7 * far };
}

export function streamView(space: HoleSpace): View | null {
  if (space.wind && space.orbit)
    return { round: 1.54, up: 0.68, away: 2.8 * space.orbit.a, follow: 1 };
  if (!space.stream || !space.orbit) return null;
  // Allow a full separation for the disc on a phone. Pull back for a larger rim.
  const span = Math.max(1, 2 * space.stream.rim);
  return {
    round: 1.54,
    up: space.outburst ? -0.6 : 0.52,
    away: 2.14 * span * space.orbit.a,
    follow: 1,
  };
}

/** Beside the black hole, the Galaxy's bright middle behind it for its light to be bent. */
export function besideView(space: HoleSpace): View {
  const { round, up } = against(space.toCentre);
  if (space.outburst) return { round: 1.1, up: -0.17, away: 1.4 * BESIDE };
  if (space.disc !== null) return { round, up: OVER_DISC, away: 1.4 * BESIDE };
  return { round, up: Math.min(1.2, Math.max(-1.2, up + 0.12)), away: BESIDE };
}

/** The same distance, from Earth's side. */
export function earthView(space: HoleSpace, away: number): View {
  const [x, y, z] = space.toEarth;
  return {
    round: Math.atan2(z, x),
    up: Math.min(STEEPEST, Math.max(-STEEPEST, Math.asin(Math.min(1, Math.max(-1, y))))),
    away,
  };
}

/** `share` of the way from one view to another, the zoom even to the eye, the short way round. */
export function between(from: View, to: View, share: number): View {
  if (share === 0) return from;
  const whole = 2 * Math.PI;
  const turn = ((((to.round - from.round + Math.PI) % whole) + whole) % whole) - Math.PI;
  return {
    round: from.round + turn * share,
    up: from.up + (to.up - from.up) * share,
    follow: (from.follow ?? 0) * (1 - share) + (to.follow ?? 0) * share,
    away: from.away * (to.away / from.away) ** share,
  };
}

/** Keep a view within reach, never quite over the pole. */
export function held(view: View, { nearest, farthest }: Limits): View {
  return {
    ...view,
    up: Math.min(STEEPEST, Math.max(-STEEPEST, view.up)),
    away: Math.min(farthest, Math.max(nearest, view.away)),
  };
}
