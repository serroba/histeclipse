/**
 * The halo's shape (#2076): the world's fossil CO₂ each year flaring out from a circle round the
 * Earth, in the plane that faces the reader. Time runs anticlockwise round the circle and ends
 * where the screen is open: on a wide screen to the right, a little up; on a tall one at the
 * bottom, above the years bar. Coal is nearest the Earth, then oil, gas, and cement with flaring;
 * another curve (#2184) is one band.
 * With the paths ahead (#2178), the circle holds the years to 2100, and each path runs on from
 * 2015 as a line, on the record's own scale; a path below zero runs inside the circle.
 * Lengths are in Earth radii; angles in radians from the reader's right, anticlockwise.
 * What it names is in `haloMarks.ts`.
 *
 * Pure.
 */

import type { HaloDrawing } from './curve';
import { heldYear, valueAt, type Tint } from './model';
import { pathFollowed, type PathAhead, type YearAhead } from './paths';
import { PATH_TINT, type ScenarioId } from '../../data/warmingTypes';

/** The circle the halo stands on, just clear of the Earth. */
export const BASE = 1.12;
/** The most and least the year with the most CO₂ reaches beyond the circle. */
export const MOST_REACH = 0.9;
export const LEAST_REACH = 0.3;
/** The least the record's own most reaches on a wide screen with the paths ahead. */
export const LEAST_RECORD_REACH = 0.2;
/** The gap left round the circle between the last year and the first. */
const GAP = Math.PI / 3;

/** Where the first and the last year stand. */
interface HaloTurn {
  readonly first: number;
  readonly last: number;
}

/** The turn for a wide screen (the last year to the right) or a tall one (at the bottom). */
function haloTurn(tall: boolean): HaloTurn {
  const last = tall ? -Math.PI / 2 : Math.PI / 6;
  return { first: last + GAP, last: last + 2 * Math.PI };
}

/** How the halo is laid out: its turn, the years round it, and how far a year's CO₂ reaches. */
export interface HaloFrame {
  readonly turn: HaloTurn;
  /** Whether the screen is taller than wide. */
  readonly tall: boolean;
  /** The first and last years round the circle: the record's, or to the paths' end. */
  readonly first: number;
  readonly last: number;
  /** Earth radii for each Mt of CO₂ a year: one scale for the record and the paths. */
  readonly scale: number;
  /** How far the record's own most reaches beyond the circle. */
  readonly recordReach: number;
}

/**
 * The frame for a wide or a tall screen: whichever is most, a year of the record or of a path,
 * reaches `reach` beyond the circle.
 */
export function haloFrame(curve: HaloDrawing, tall: boolean, reach: number): HaloFrame {
  const most = Math.max(...curve.totals, 1);
  const ahead = curve.paths.reduce((top, path) => Math.max(top, ...path.values), 0);
  const scale = reach / Math.max(most, ahead);
  return {
    turn: haloTurn(tall),
    tall,
    first: curve.opens,
    last: curve.closes,
    scale,
    recordReach: most * scale,
  };
}

/** The angle a year stands at. */
export function angleOf(frame: HaloFrame, year: number): number {
  const part = (year - frame.first) / (frame.last - frame.first);
  return frame.turn.first + part * (frame.turn.last - frame.turn.first);
}

/** A point at `radius` and `angle` in the halo's plane. */
export function polar(radius: number, angle: number): [number, number, number] {
  return [radius * Math.cos(angle), radius * Math.sin(angle), 0];
}

/** Triangles, three corners of three numbers each, and a colour for each corner. */
export interface Triangles {
  readonly positions: readonly number[];
  readonly colours: readonly number[];
}

/** The bands, drawn from the first year to `year`, each year's outer edge a little brighter. */
export function haloBands(curve: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  const { scale } = frame;
  const positions: number[] = [];
  const colours: number[] = [];
  const years = heldYear(curve, year) - curve.first;
  for (let i = 0; i < years; i += 1) {
    const a0 = angleOf(frame, curve.first + i);
    const a1 = angleOf(frame, curve.first + i + 1);
    let low0 = BASE;
    let low1 = BASE;
    for (const { values, inner, outer } of curve.bands) {
      const value0 = valueAt(values, i);
      const value1 = valueAt(values, i + 1);
      const high0 = low0 + value0 * scale;
      const high1 = low1 + value1 * scale;
      const inner0 = polar(low0, a0);
      const inner1 = polar(low1, a1);
      const outer1 = polar(high1, a1);
      const outer0 = polar(high0, a0);
      const far0 = outer(value0);
      const far1 = outer(value1);
      // Two triangles, the outer corners at full colour and the inner darker.
      for (const [corner, colour] of [
        [inner0, inner],
        [inner1, inner],
        [outer1, far1],
        [inner0, inner],
        [outer1, far1],
        [outer0, far0],
      ] as const) {
        positions.push(...corner);
        colours.push(...colour);
      }
      low0 = high0;
      low1 = high1;
    }
  }
  return { positions, colours };
}

/** The halo's lines: the circle under it all, and the way the record's total goes after `year`. */
export interface HaloLines {
  readonly circle: readonly number[];
  readonly ahead: readonly number[];
  /** Across the bands at the halfway year, once it has come: two points, or none. */
  readonly halfway: readonly number[];
}

export function haloLines(curve: HaloDrawing, frame: HaloFrame, year: number): HaloLines {
  const { totals, halfway: half } = curve;
  const { scale } = frame;
  const held = heldYear(curve, year);
  const ahead: number[] = [];
  const circle: number[] = [];
  for (let y = frame.first; y <= frame.last; y += 1) {
    const angle = angleOf(frame, y);
    circle.push(...polar(BASE, angle));
    if (y >= held && y <= curve.last)
      ahead.push(...polar(BASE + valueAt(totals, y - curve.first) * scale, angle));
  }
  if (half === null || held < half) return { circle, ahead, halfway: [] };
  const angle = angleOf(frame, half);
  const out = BASE + frame.recordReach + 0.02;
  return { circle, ahead, halfway: [...polar(BASE - 0.02, angle), ...polar(out, angle)] };
}

/** Half a path's width, Earth radii. */
const PATH_HALF_WIDTH = 0.006;
/** How many times wider the picked path is, as far as the year followed along it (#2189). */
const FOLLOWED_WIDER = 2.5;
/** How much of its colour a path keeps where it is not the one followed. */
const NOT_FOLLOWED = 0.5;
/** A path is dashed: this many years drawn of every `DASH_EVERY`. */
const DASH_DRAWN = 3;
const DASH_EVERY = 5;

/**
 * A path's colour as light, for the scene: it is drawn there as the page shows it, so its line on
 * the halo is the colour of its name (the standard sRGB curve, undone).
 */
export function pathLight(id: ScenarioId): Tint {
  const [red, green, blue] = PATH_TINT[id];
  const light = (part: number): number =>
    part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  return [light(red), light(green), light(blue)];
}

/**
 * Each path from its first year to its last as a dashed ribbon in its colour, on the record's
 * scale: below zero, inside the circle. Dashed, and never filled to the circle as the record's
 * bands are, so a projection does not read as a measurement.
 *
 * Past today (#2189) the path picked is the bright one, and wider, as far as the year followed;
 * the rest of it and the other paths stay, fainter, so the spread is still in view.
 */
export function haloPaths(
  paths: readonly PathAhead[],
  frame: HaloFrame,
  ahead: YearAhead | null = null,
): Triangles {
  const positions: number[] = [];
  const colours: number[] = [];
  const followed = pathFollowed(paths, ahead);
  // The path followed is drawn last, over those it runs close to.
  const drawn = [...paths].sort(
    (a, b) => Number(followed?.path === a) - Number(followed?.path === b),
  );
  for (const path of drawn) {
    const reached = followed?.path === path ? followed.year - path.first : -1;
    const at = (i: number): [number, number, number] =>
      polar(BASE + valueAt(path.values, i) * frame.scale, angleOf(frame, path.first + i));
    for (let i = 0; i + 1 < path.values.length; i += 1) {
      if (i % DASH_EVERY >= DASH_DRAWN) continue;
      const [x0, y0] = at(i);
      const [x1, y1] = at(i + 1);
      const length = Math.hypot(x1 - x0, y1 - y0) || 1;
      const bright = i < reached;
      const half = PATH_HALF_WIDTH * (bright ? FOLLOWED_WIDER : 1);
      const keeps = followed === null || bright ? 1 : NOT_FOLLOWED;
      // Across the way it runs, half a width to each side.
      const dx = (-(y1 - y0) / length) * half;
      const dy = ((x1 - x0) / length) * half;
      positions.push(
        ...[x0 - dx, y0 - dy, 0],
        ...[x1 - dx, y1 - dy, 0],
        ...[x1 + dx, y1 + dy, 0],
        ...[x0 - dx, y0 - dy, 0],
        ...[x1 + dx, y1 + dy, 0],
        ...[x0 + dx, y0 + dy, 0],
      );
      const [red, green, blue] = pathLight(path.id);
      for (let corner = 0; corner < 6; corner += 1)
        colours.push(red * keeps, green * keeps, blue * keeps);
    }
  }
  return { positions, colours };
}
