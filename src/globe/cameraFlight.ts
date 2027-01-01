import { placedBlackHole } from '../astro/blackHoleNames';
import { type Focus, passesMuch } from './focus';
import { easeInOut } from './cameraPoses';
import type { Vector3 } from '../astro/matrix';
import { plus, scale, type CameraPose } from './spaceFrame';

/** A flight between viewpoints runs from a fixed pose to a live one, as the bodies keep moving. */
export interface ViewFlight {
  readonly from: CameraPose;
  readonly approaching: Focus | null;
  readonly track: boolean;
  start: number | null;
}

function trackedDestination(focus?: Focus): boolean {
  return (
    focus === 'centre' ||
    focus === 'galactic:flare' ||
    (focus?.startsWith('galactic:') === true &&
      placedBlackHole(focus.slice('galactic:'.length)) !== undefined)
  );
}

/** Start a long approach on its first rendered frame, after loading the orbits. */
export function viewFlight(from: CameraPose, to?: Focus, previous?: Focus): ViewFlight {
  const approaching = to !== undefined && trackedDestination(to) ? to : null;
  const track = approaching !== null || trackedDestination(previous);
  return { from, approaching, track, start: track ? null : performance.now() };
}

export function viewStep(
  flight: ViewFlight,
  to: CameraPose,
  now: number,
): { pose: CameraPose; landed: boolean } {
  // A galactic flight crosses the disc, then individual stars and finally the orbits.
  const { approaching } = flight;
  const deep = approaching === 'centre' || (approaching !== null && passesMuch(approaching));
  const duration = flight.track ? (deep ? 3400 : 2400) : 1600;
  flight.start ??= now;
  const progress = Number.isFinite(now)
    ? Math.min(1, Math.max(0, now - flight.start) / duration)
    : 1;
  const t = flight.track ? progress * progress * (3 - 2 * progress) : easeInOut(progress);
  return { pose: blendPose(flight.from, to, t, flight.track), landed: progress === 1 };
}

/**
 * A step `t` (0 to 1) along a flight between poses. The eye swings around Earth's centre with
 * its distance changing geometrically, so a flight from the ground to the Moon spends as long
 * on the first Earth radius as on the last fifty. The lens changes geometrically too.
 */
export function blendPose(from: CameraPose, to: CameraPose, t: number, track = false): CameraPose {
  // A flight to a distant object must ease in its own frame. Relative to Earth the
  // last few AU at Sagittarius A* would otherwise go by in a single frame.
  const origin = flightOrigin(from, to);
  const start = plus(from.eye, scale(origin, -1));
  const end = plus(to.eye, scale(origin, -1));
  const fromRadius = Math.hypot(...start);
  const toRadius = Math.hypot(...end);
  const radius = fromRadius * (toRadius / fromRadius) ** t;
  const direction = slerp(scale(start, 1 / fromRadius), scale(end, 1 / toRadius), t);
  // Bring the destination to the centre as it comes closer.
  const travel =
    origin !== EARTH_ORIGIN && Math.abs(toRadius - fromRadius) > 1
      ? (radius - fromRadius) / (toRadius - fromRadius)
      : t;
  // A constant fraction of the remaining distance leaves an off-axis object at
  // the edge of the screen right up to landing. Finish turning early on a dive,
  // and hold the same sight line until we are well clear on the way back.
  const inward = fromRadius > toRadius;
  const turn = Math.min(1, (inward ? t : 1 - t) * 3);
  const aligned = turn * turn * (3 - 2 * turn);
  const aim = track ? travel + ((inward ? 1 : 0) - travel) * aligned : travel;
  const lerp = (a: number, b: number): number => a + (b - a) * aim;
  return {
    eye: plus(origin, scale(direction, radius)),
    target: [
      lerp(from.target[0], to.target[0]),
      lerp(from.target[1], to.target[1]),
      lerp(from.target[2], to.target[2]),
    ],
    fovDegrees: from.fovDegrees * (to.fovDegrees / from.fovDegrees) ** t,
    ...((from.up ?? to.up) !== undefined && {
      up: slerp(from.up ?? SCENE_UP, to.up ?? SCENE_UP, t),
    }),
  };
}

const EARTH_ORIGIN: Vector3 = [0, 0, 0];

function flightOrigin(from: CameraPose, to: CameraPose): Vector3 {
  if (Math.max(Math.hypot(...from.eye), Math.hypot(...to.eye)) < 1e10) return EARTH_ORIGIN;
  const distance = (pose: CameraPose) => Math.hypot(...plus(pose.eye, scale(pose.target, -1)));
  return distance(from) > distance(to) ? to.target : from.target;
}

/** The scene's pole, the camera's usual way up. */
const SCENE_UP: Vector3 = [0, 1, 0];

/** Spherical interpolation between unit vectors; falls back to a straight blend when parallel. */
function slerp(a: Vector3, b: Vector3, t: number): Vector3 {
  const cosine = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const angle = Math.acos(cosine);
  const sine = Math.sin(angle);
  const [wa, wb] =
    sine < 1e-6 ? [1 - t, t] : [Math.sin((1 - t) * angle) / sine, Math.sin(t * angle) / sine];
  return [wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2]];
}
