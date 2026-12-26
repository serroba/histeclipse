/**
 * The halo's shape (#2076): the world's fossil CO₂ each year flaring out from a circle round the
 * Earth, in the plane that faces the reader. Time runs anticlockwise round the circle and ends
 * where the screen is open: on a wide screen to the right, a little up; on a tall one at the
 * bottom, above the years bar. Coal is nearest the Earth, then oil, gas, and cement with flaring;
 * another curve (#2184) is one band.
 * With the paths ahead (#2178), the circle holds the years to 2100, and each path runs on from
 * 2015 as a line, on the record's own scale; a path below zero runs inside the circle.
 * A curve with a split (#2062) has bands inside the circle too, which then stands further out;
 * what is drawn of its paths is in `haloSplit.ts`.
 * Lengths are in Earth radii; angles in radians from the reader's right, anticlockwise.
 * What it names is in `haloMarks.ts`.
 *
 * Pure.
 */

import type { HaloBand, HaloDrawing } from './curve';
import { heldYear, valueAt, type Tint } from './model';
import { pathFollowed, type PathAhead, type YearAhead } from './paths';
import { PATH_TINT, type ScenarioId } from '../../data/warmingTypes';

/** The circle the halo stands on, just clear of the Earth. */
export const BASE = 1.12;
/** How near the Earth's centre bands that run inwards may come (#2062): clear of its edge. */
export const INNERMOST = 1.1;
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
  /** How far out the circle stands: `BASE`, or further where bands run inwards from it. */
  readonly base: number;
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
  const { split, lines = [] } = curve;
  const over = lines.reduce((top, { values }) => Math.max(top, ...values), 0);
  const scale = reach / Math.max(most, ahead, over, ...(split?.crest.values ?? []));
  return {
    turn: haloTurn(tall),
    tall,
    first: curve.opens,
    last: curve.closes,
    scale,
    base: Math.max(BASE, INNERMOST + (split?.depth ?? 0) * scale),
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

/** Bands from a first year on, stacked outwards from the circle, or inwards. */
interface Stack {
  readonly first: number;
  readonly bands: readonly HaloBand[];
  readonly way: 1 | -1;
  /** How much of its colour a band keeps: less for a path's than for the record's. */
  readonly keeps: number;
}

/** The stack from one of its years to another, each year's outer edge a little brighter. */
export function stacked(stack: Stack, frame: HaloFrame, from: number, to: number): Triangles {
  const { first, bands, way, keeps } = stack;
  const { base } = frame;
  const scale = frame.scale * way;
  const positions: number[] = [];
  const colours: number[] = [];
  for (let i = from - first; i < to - first; i += 1) {
    const a0 = angleOf(frame, first + i);
    const a1 = angleOf(frame, first + i + 1);
    let low0 = base;
    let low1 = base;
    for (const { values, inner, outer } of bands) {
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
        colours.push(...colour.map((part) => part * keeps));
      }
      low0 = high0;
      low1 = high1;
    }
  }
  return { positions, colours };
}

/** Triangles of several drawings as one, the last over the others. */
export function joined(...parts: readonly Triangles[]): Triangles {
  return {
    positions: parts.flatMap(({ positions }) => positions),
    colours: parts.flatMap(({ colours }) => colours),
  };
}

/** How much of its colour a band keeps where it is no record's: a path's, or a projection's. */
export const NOT_RECORD_KEEPS = 0.6;
/** And every other year of a projection's (#2080), whose stripes tell it from a count. */
const STRIPE_KEEPS = 0.38;

/** The bands that add up, drawn from the first year to `year`: striped once they are projected. */
export function haloBands(curve: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  const { first, bands, projectedFrom = Infinity } = curve;
  const held = heldYear(curve, year);
  const counted = Math.min(held, projectedFrom - 1);
  const record = stacked({ first, bands, way: 1, keeps: 1 }, frame, first, counted);
  if (counted === held) return record;
  const projected = Array.from({ length: held - counted }, (_, i) => {
    const keeps = i % 2 === 0 ? NOT_RECORD_KEEPS : STRIPE_KEEPS;
    return stacked({ first, bands, way: 1, keeps }, frame, counted + i, counted + i + 1);
  });
  return joined(record, ...projected);
}

/** The halo's lines: the circle under it all, and the way the record's total goes after `year`. */
export interface HaloLines {
  readonly circle: readonly number[];
  readonly ahead: readonly number[];
  /** Across the bands at the halfway year, once it has come: two points, or none. */
  readonly halfway: readonly number[];
}

export function haloLines(curve: HaloDrawing, frame: HaloFrame, year: number): HaloLines {
  const { halfway: half } = curve;
  // Of a split curve, what is left: the paths carry that on.
  const totals = curve.split?.net ?? curve.totals;
  const { scale, base } = frame;
  const held = heldYear(curve, year);
  const ahead: number[] = [];
  const circle: number[] = [];
  for (let y = frame.first; y <= frame.last; y += 1) {
    const angle = angleOf(frame, y);
    circle.push(...polar(base, angle));
    if (y >= held && y <= curve.last)
      ahead.push(...polar(base + valueAt(totals, y - curve.first) * scale, angle));
  }
  if (half === null || held < half) return { circle, ahead, halfway: [] };
  const angle = angleOf(frame, half);
  const out = base + frame.recordReach + 0.02;
  return { circle, ahead, halfway: [...polar(base - 0.02, angle), ...polar(out, angle)] };
}

/** How much nearer the reader than the bands a line over them stands: too little to see. */
export const OVER_BANDS = 0.002;
const WHITE: Tint = [1, 1, 1];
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
  return asLight(PATH_TINT[id]);
}

/** A colour of the page, as light for the scene. */
export function asLight([red, green, blue]: Tint): Tint {
  const light = (part: number): number =>
    part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  return [light(red), light(green), light(blue)];
}

/** How wide a stretch of a path is, by half, and its colour, which is dimmed off the one followed. */
function pathLook(id: ScenarioId, bright: boolean, following: boolean, overBands: boolean) {
  const [red, green, blue] = bright && overBands ? WHITE : pathLight(id);
  const keeps = following && !bright ? NOT_FOLLOWED : 1;
  return {
    half: PATH_HALF_WIDTH * (bright && !overBands ? FOLLOWED_WIDER : 1),
    light: [red * keeps, green * keeps, blue * keeps],
  };
}

/**
 * Each path from its first year to its last as a dashed ribbon in its colour, on the record's
 * scale: below zero, inside the circle. Dashed, and never filled to the circle as the record's
 * bands are, so a projection does not read as a measurement.
 *
 * Past today (#2189) the path picked is the bright one, and wider, as far as the year followed;
 * the rest of it and the other paths stay, fainter, so the spread is still in view.
 *
 * Over a split curve's bands (#2062) they start at `over`, the record's last year, and stand a
 * hair nearer the reader; the one followed is white and no wider, as the record's line is.
 */
export function haloPaths(
  paths: readonly PathAhead[],
  frame: HaloFrame,
  ahead: YearAhead | null = null,
  over: number | null = null,
): Triangles {
  const positions: number[] = [];
  const colours: number[] = [];
  const followed = pathFollowed(paths, ahead);
  const z = over === null ? 0 : OVER_BANDS;
  const from = over ?? -Infinity;
  // The path followed is drawn last, over those it runs close to.
  const drawn = [...paths].sort(
    (a, b) => Number(followed?.path === a) - Number(followed?.path === b),
  );
  for (const path of drawn) {
    const reached = followed?.path === path ? followed.year - path.first : -1;
    const at = (i: number): [number, number, number] =>
      polar(frame.base + valueAt(path.values, i) * frame.scale, angleOf(frame, path.first + i));
    for (let i = 0; i + 1 < path.values.length; i += 1) {
      if (i % DASH_EVERY >= DASH_DRAWN || path.first + i < from) continue;
      const [x0, y0] = at(i);
      const [x1, y1] = at(i + 1);
      const length = Math.hypot(x1 - x0, y1 - y0) || 1;
      const bright = i < reached;
      const { half, light } = pathLook(path.id, bright, followed !== null, over !== null);
      // Across the way it runs, half a width to each side.
      const dx = (-(y1 - y0) / length) * half;
      const dy = ((x1 - x0) / length) * half;
      positions.push(
        ...[x0 - dx, y0 - dy, z],
        ...[x1 - dx, y1 - dy, z],
        ...[x1 + dx, y1 + dy, z],
        ...[x0 - dx, y0 - dy, z],
        ...[x1 + dx, y1 + dy, z],
        ...[x0 + dx, y0 + dy, z],
      );
      for (let corner = 0; corner < 6; corner += 1) colours.push(...light);
    }
  }
  return { positions, colours };
}
