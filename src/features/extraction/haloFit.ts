/**
 * Fitting the halo to the screen (#2076, #2186): how far a year's CO₂ may reach for every year to
 * stay in view where it stands, and how far back the camera has to stand where the panels leave
 * too little room for that. Lengths are in Earth radii, but where said to be in pixels.
 *
 * Pure.
 */

import type { HaloDrawing } from './curve';
import { valueAt } from './model';
import {
  angleOf,
  BASE,
  haloFrame,
  INNERMOST,
  LEAST_REACH,
  LEAST_RECORD_REACH,
  MOST_REACH,
} from './haloShape';

/** The screen the halo is fitted to, in pixels, and how many make an Earth radius there. */
export interface Screen {
  readonly width: number;
  readonly height: number;
  readonly perRadius: number;
  /** Pixels from the Earth's centre to the panels over and under it (#2186); not said, none. */
  readonly above?: number;
  readonly below?: number;
}

/** Pixels the halo keeps clear of the panels over and under it. */
const CLEAR_OF_PANELS = 10;

/** What the halo has to fit on the screen, whatever its reach. */
export interface HaloProfile {
  /** Where each year's most stands, and what share of the most of all it is. */
  readonly points: readonly (readonly [angle: number, share: number])[];
  /** How many times the record's most the most of all is: 1 with no paths. */
  readonly times: number;
  /** How far bands run inwards from the circle (#2062), as a share of the most of all. */
  readonly depth: number;
}

/** A year that reaches less than this share of the most does not decide the fit. */
const SMALL_SHARE = 0.05;

/** The profile of the record and the paths ahead, on a wide or a tall screen. */
export function haloProfile(curve: HaloDrawing, tall: boolean): HaloProfile {
  const frame = haloFrame(curve, tall, 1);
  const { totals, paths, split, lines = [] } = curve;
  const points: (readonly [number, number])[] = [];
  for (let year = frame.first; year <= frame.last; year += 1) {
    const most = paths.reduce(
      (top, path) => Math.max(top, path.values[year - path.first] ?? 0),
      Math.max(
        valueAt(totals, year - curve.first),
        split === undefined ? 0 : valueAt(split.crest.values, year - split.crest.first),
        ...lines.map(({ first, values }) => valueAt(values, year - first)),
      ),
    );
    const share = most * frame.scale;
    if (share >= SMALL_SHARE) points.push([angleOf(frame, year), share]);
  }
  return { points, times: 1 / frame.recordReach, depth: (split?.depth ?? 0) * frame.scale };
}

/** The least the most of all may reach: on a wide screen, for the record to stay readable. */
function leastReach(tall: boolean, { times }: HaloProfile): number {
  return Math.max(LEAST_REACH, tall ? 0 : LEAST_RECORD_REACH * times);
}

/**
 * How far the most of all may reach beyond the circle for every year to stay on the screen where
 * it stands, however little that is: on a wide screen clear of the zoom buttons to the right and,
 * above them, of the names of the scales; on a tall one clear of the years bar underneath; and on
 * both clear of the panels, as far as they are known.
 */
function roomToReach(screen: Screen, profile: HaloProfile): number {
  const tall = screen.height > screen.width;
  const per = Math.max(screen.perRadius, 1);
  const right = (screen.width / 2 - (tall ? 12 : 80)) / per;
  const upperRight = (screen.width / 2 - (tall ? 12 : 190)) / per;
  const left = (screen.width / 2 - 12) / per;
  const clear = (pixels = Infinity) => pixels - CLEAR_OF_PANELS;
  const up = Math.min(screen.height / 2 - 24, clear(screen.above)) / per;
  // In portrait the centre moves with the controls. Use the measured room once available.
  const phone = tall && screen.width <= 600 && screen.below !== undefined;
  const down =
    (phone
      ? screen.below - 22
      : Math.min(screen.height / 2 - (tall ? 226 : 24), clear(screen.below))) / per;
  // A long lower arc also takes negative emissions further *inside* the circle. Keep
  // the Very low path and its name outside the globe even on the tallest phones.
  let reach = MOST_REACH * (phone ? 1 : profile.times);
  for (const [angle, share] of profile.points) {
    const across = Math.cos(angle);
    const along = Math.sin(angle);
    const room = Math.min(
      across > 0 ? (along > 0 ? upperRight : right) / across : left / Math.max(-across, 1e-9),
      along > 0 ? up / along : down / Math.max(-along, 1e-9),
    );
    // The circle stands at BASE, or as far out as the bands inside it need.
    reach = Math.min(
      reach,
      Math.max(0, room - BASE) / share,
      Math.max(0, room - INNERMOST) / (share + profile.depth),
    );
  }
  return reach;
}

/**
 * How far the most of all reaches beyond the circle on a screen: as far as there is room, the
 * record's own most no further than `MOST_REACH`, and on a wide screen no less than
 * `LEAST_RECORD_REACH`: where the Earth fills the screen the highest paths run off to the side,
 * and the measured years stay readable. On a tall one the paths end over the years bar, so they
 * are kept whole.
 */
export function reachToFit(screen: Screen, profile: HaloProfile): number {
  const tall = screen.height > screen.width;
  return Math.max(leastReach(tall, profile), roomToReach(screen, profile));
}

/** How far the most of all reaches once the camera has stepped back: room for five names. */
const ROOMY_REACH = 0.5;
/** The furthest the camera steps back, as times its distance: past it the Earth is a dot. */
const FURTHEST = 2.2;

/**
 * How many times further off the camera has to stand for the halo to fit between the panels
 * (#2186): 1 where it already does at its least reach, as on a phone and a wide screen. In a
 * mid-size window the panels leave the Earth a strip it fills, and the paths would run under them.
 */
export function stepBack(screen: Screen, profile: HaloProfile): number {
  const tall = screen.height > screen.width;
  const least = leastReach(tall, profile);
  if (roomToReach(screen, profile) >= least) return 1;
  const wanted = Math.max(least, ROOMY_REACH);
  let times = 1;
  while (
    times < FURTHEST &&
    roomToReach({ ...screen, perRadius: screen.perRadius / times }, profile) < wanted
  )
    times += 0.05;
  return Math.min(FURTHEST, Math.round(times * 100) / 100);
}
