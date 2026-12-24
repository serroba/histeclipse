/**
 * The halo's shape (#2076): the world's fossil CO₂ each year flaring out from a circle round the
 * Earth, in the plane that faces the reader. Time runs anticlockwise round the circle and ends
 * where the screen is open: on a wide screen to the right, a little up; on a tall one at the
 * bottom, above the years bar. Coal is nearest the Earth, then oil, gas, and cement with flaring.
 * With the paths ahead (#2178), the circle holds the years to 2100, and each path runs on from
 * 2015 as a line, on the record's own scale; a path below zero runs inside the circle.
 * Lengths are in Earth radii; angles in radians from the reader's right, anticlockwise.
 *
 * Pure.
 */

import {
  FUELS,
  halfwayYear,
  heldYear,
  nowWords,
  valueAt,
  worldByFuel,
  worldTotals,
  type Extraction,
  type Fuel,
} from './model';
import { pathEnd, type PathAhead } from './paths';
import type { ScenarioId } from '../../data/warmingTypes';

/** Each fuel's colour, red, green and blue from 0 to 1: the lights' tint and the halo's band. */
export const FUEL_TINT: Readonly<Record<Fuel, readonly [number, number, number]>> = {
  coal: [1, 0.42, 0.18],
  oil: [1, 0.76, 0.3],
  gas: [0.45, 0.72, 1],
  rest: [0.88, 0.88, 0.85],
};

const FUEL_NAMES: Readonly<Record<Fuel, string>> = {
  coal: 'Coal',
  oil: 'Oil',
  gas: 'Gas',
  rest: 'Cement, flaring',
};

/**
 * Each path's colour, red, green and blue from 0 to 1: cool for the low paths, warm for the high,
 * and none a fuel's.
 */
export const PATH_TINT: Readonly<Record<ScenarioId, readonly [number, number, number]>> = {
  'SSP1-1.9': [0.43, 0.91, 0.78],
  'SSP1-2.6': [0.76, 0.9, 0.52],
  'SSP2-4.5': [1, 0.9, 0.55],
  'SSP3-7.0': [1, 0.64, 0.36],
  'SSP5-8.5': [1, 0.38, 0.55],
};

/** The circle the halo stands on, just clear of the Earth. */
export const BASE = 1.12;
/** The most and least the year with the most CO₂ reaches beyond the circle. */
export const MOST_REACH = 0.9;
export const LEAST_REACH = 0.3;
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
export function haloFrame(
  extraction: Extraction,
  paths: readonly PathAhead[],
  tall: boolean,
  reach: number,
): HaloFrame {
  const most = Math.max(...worldTotals(extraction), 1);
  const ahead = paths.reduce((top, path) => Math.max(top, ...path.values), 0);
  const scale = reach / Math.max(most, ahead);
  return {
    turn: haloTurn(tall),
    first: extraction.first,
    last: paths.reduce((end, path) => Math.max(end, pathEnd(path)), extraction.last),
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

/** The screen the halo is fitted to, in pixels, and how many make an Earth radius there. */
export interface Screen {
  readonly width: number;
  readonly height: number;
  readonly perRadius: number;
}

/** The least the record's own most reaches on a wide screen with the paths ahead. */
export const LEAST_RECORD_REACH = 0.2;

/** What the halo has to fit on the screen, whatever its reach. */
export interface HaloProfile {
  /** Where each year's most stands, and what share of the most of all it is. */
  readonly points: readonly (readonly [angle: number, share: number])[];
  /** How many times the record's most the most of all is: 1 with no paths. */
  readonly times: number;
}

/** A year that reaches less than this share of the most does not decide the fit. */
const SMALL_SHARE = 0.05;

/** The profile of the record and the paths ahead, on a wide or a tall screen. */
export function haloProfile(
  extraction: Extraction,
  paths: readonly PathAhead[],
  tall: boolean,
): HaloProfile {
  const frame = haloFrame(extraction, paths, tall, 1);
  const totals = worldTotals(extraction);
  const points: (readonly [number, number])[] = [];
  for (let year = frame.first; year <= frame.last; year += 1) {
    const most = paths.reduce(
      (top, path) => Math.max(top, path.values[year - path.first] ?? 0),
      valueAt(totals, year - extraction.first),
    );
    const share = most * frame.scale;
    if (share >= SMALL_SHARE) points.push([angleOf(frame, year), share]);
  }
  return { points, times: 1 / frame.recordReach };
}

/**
 * How far the most of all may reach beyond the circle for every year to stay on the screen where
 * it stands: on a wide screen clear of the zoom buttons to the right and, above them, of the
 * names of the scales; on a tall one clear of the years bar underneath. The record's own most
 * reaches no further than `MOST_REACH`, and on a wide screen no less than `LEAST_RECORD_REACH`:
 * where the Earth fills the screen the highest paths run off to the side, and the measured years
 * stay readable. On a tall one the paths end over the years bar, so they are kept whole.
 */
export function reachToFit(screen: Screen, profile: HaloProfile): number {
  const tall = screen.height > screen.width;
  const per = Math.max(screen.perRadius, 1);
  const right = (screen.width / 2 - (tall ? 12 : 80)) / per;
  const upperRight = (screen.width / 2 - (tall ? 12 : 190)) / per;
  const left = (screen.width / 2 - 12) / per;
  const up = (screen.height / 2 - 24) / per;
  const down = (screen.height / 2 - (tall ? 226 : 24)) / per;
  let reach = MOST_REACH * profile.times;
  for (const [angle, share] of profile.points) {
    const across = Math.cos(angle);
    const along = Math.sin(angle);
    const room = Math.min(
      across > 0 ? (along > 0 ? upperRight : right) / across : left / Math.max(-across, 1e-9),
      along > 0 ? up / along : down / Math.max(-along, 1e-9),
    );
    reach = Math.min(reach, Math.max(0, room - BASE) / share);
  }
  return Math.max(LEAST_REACH, tall ? 0 : LEAST_RECORD_REACH * profile.times, reach);
}

/** Triangles, three corners of three numbers each, and a colour for each corner. */
export interface Triangles {
  readonly positions: readonly number[];
  readonly colours: readonly number[];
}

/** The bands, drawn from the first year to `year`, each year's outer edge a little brighter. */
export function haloBands(extraction: Extraction, frame: HaloFrame, year: number): Triangles {
  const byFuel = worldByFuel(extraction);
  const { scale } = frame;
  const positions: number[] = [];
  const colours: number[] = [];
  const years = heldYear(extraction, year) - extraction.first;
  for (let i = 0; i < years; i += 1) {
    const a0 = angleOf(frame, extraction.first + i);
    const a1 = angleOf(frame, extraction.first + i + 1);
    let low0 = BASE;
    let low1 = BASE;
    for (const fuel of FUELS) {
      const high0 = low0 + valueAt(byFuel[fuel], i) * scale;
      const high1 = low1 + valueAt(byFuel[fuel], i + 1) * scale;
      const inner0 = polar(low0, a0);
      const inner1 = polar(low1, a1);
      const outer1 = polar(high1, a1);
      const outer0 = polar(high0, a0);
      const [r, g, b] = FUEL_TINT[fuel];
      // Two triangles, the outer corners at full colour and the inner a little darker.
      for (const [corner, lift] of [
        [inner0, 0.75],
        [inner1, 0.75],
        [outer1, 1],
        [inner0, 0.75],
        [outer1, 1],
        [outer0, 1],
      ] as const) {
        positions.push(...corner);
        colours.push(r * lift, g * lift, b * lift);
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

export function haloLines(extraction: Extraction, frame: HaloFrame, year: number): HaloLines {
  const totals = worldTotals(extraction);
  const { scale } = frame;
  const held = heldYear(extraction, year);
  const ahead: number[] = [];
  const circle: number[] = [];
  for (let y = frame.first; y <= frame.last; y += 1) {
    const angle = angleOf(frame, y);
    circle.push(...polar(BASE, angle));
    if (y >= held && y <= extraction.last)
      ahead.push(...polar(BASE + valueAt(totals, y - extraction.first) * scale, angle));
  }
  const half = halfwayYear(extraction);
  const angle = angleOf(frame, half);
  const halfway =
    held >= half
      ? [...polar(BASE - 0.02, angle), ...polar(BASE + frame.recordReach + 0.02, angle)]
      : [];
  return { circle, ahead, halfway };
}

/** Half a path's width, Earth radii. */
const PATH_HALF_WIDTH = 0.006;
/** A path is dashed: this many years drawn of every `DASH_EVERY`. */
const DASH_DRAWN = 3;
const DASH_EVERY = 5;

/**
 * Each path from its first year to its last as a dashed ribbon in its colour, on the record's
 * scale: below zero, inside the circle. Dashed, and never filled to the circle as the record's
 * bands are, so a projection does not read as a measurement.
 */
export function haloPaths(paths: readonly PathAhead[], frame: HaloFrame): Triangles {
  const positions: number[] = [];
  const colours: number[] = [];
  for (const path of paths) {
    const at = (i: number): [number, number, number] =>
      polar(BASE + valueAt(path.values, i) * frame.scale, angleOf(frame, path.first + i));
    for (let i = 0; i + 1 < path.values.length; i += 1) {
      if (i % DASH_EVERY >= DASH_DRAWN) continue;
      const [x0, y0] = at(i);
      const [x1, y1] = at(i + 1);
      const length = Math.hypot(x1 - x0, y1 - y0) || 1;
      // Across the way it runs, half a width to each side.
      const dx = (-(y1 - y0) / length) * PATH_HALF_WIDTH;
      const dy = ((x1 - x0) / length) * PATH_HALF_WIDTH;
      positions.push(
        ...[x0 - dx, y0 - dy, 0],
        ...[x1 - dx, y1 - dy, 0],
        ...[x1 + dx, y1 + dy, 0],
        ...[x0 - dx, y0 - dy, 0],
        ...[x1 + dx, y1 + dy, 0],
        ...[x0 + dx, y0 + dy, 0],
      );
      for (let corner = 0; corner < 6; corner += 1) colours.push(...PATH_TINT[path.id]);
    }
  }
  return { positions, colours };
}

/** A name on the halo, where it goes in the halo's plane. */
export interface HaloMark {
  readonly text: string;
  readonly at: readonly [number, number, number];
  readonly kind: string;
  /** A path's name is in its line's colour. */
  readonly colour?: string;
  /** May stand a line or two off its place, to stay clear of a name before it. */
  readonly shifts?: boolean;
}

/** Years marked round the circle. */
const TICKS = [1750, 1800, 1850, 1900, 1950, 2000, 2050, 2100];

/** A colour from 0 to 1 as CSS reads it. */
function css([red, green, blue]: readonly [number, number, number]): string {
  const part = (value: number): string => String(Math.round(value * 255));
  return `rgb(${part(red)} ${part(green)} ${part(blue)})`;
}

/** How many years' turn past the end the last year is marked, clear of the paths' names. */
const END_TICK_ASIDE = 8;

/**
 * Each path named at its end, in its line's colour, the highest first: two that end together,
 * as the two lowest do, stand a line apart.
 */
function pathMarks(paths: readonly PathAhead[], frame: HaloFrame): readonly HaloMark[] {
  return paths.toReversed().map((path) => ({
    text: path.name,
    at: polar(BASE + (path.values.at(-1) ?? 0) * frame.scale, angleOf(frame, pathEnd(path))),
    kind: 'is-path',
    colour: css(PATH_TINT[path.id]),
    shifts: true,
  }));
}

/**
 * What the halo names at `year`, the most wanted first: the year's CO₂ and the share by then at
 * the band's tip, each fuel in its band, the halfway year once it has come, the paths ahead, and
 * the years.
 */
export function haloMarks(
  extraction: Extraction,
  frame: HaloFrame,
  year: number,
  paths: readonly PathAhead[] = [],
): readonly HaloMark[] {
  const held = heldYear(extraction, year);
  const byFuel = worldByFuel(extraction);
  const totals = worldTotals(extraction);
  const { scale } = frame;
  const i = held - extraction.first;
  const now = angleOf(frame, held);
  const marks: HaloMark[] = [
    {
      text: nowWords(extraction, held),
      at: polar(BASE + valueAt(totals, i) * scale + 0.05, now),
      kind: 'is-now',
    },
  ];
  // Each fuel named in the middle of its band, a little before the year shown.
  const back = Math.max(0, i - 6);
  const named = angleOf(frame, extraction.first + back);
  let low = BASE;
  for (const fuel of FUELS) {
    const high = low + valueAt(byFuel[fuel], back) * scale;
    if (high - low > 0.05)
      marks.push({ text: FUEL_NAMES[fuel], at: polar((low + high) / 2, named), kind: 'is-fuel' });
    low = high;
  }
  const half = halfwayYear(extraction);
  if (held >= half) {
    const angle = angleOf(frame, half);
    const top = BASE + valueAt(totals, half - extraction.first) * scale + 0.05;
    marks.push({
      text: `Half of it all since ${String(half)}`,
      at: polar(Math.max(top, BASE + frame.recordReach * 0.6), angle),
      kind: 'is-half',
    });
  }
  marks.push(...pathMarks(paths, frame));
  for (const tick of TICKS) {
    if (tick < frame.first || tick > frame.last) continue;
    // The last year stands where the paths' names do: a little past the end, and free to shift.
    const crowded = tick === frame.last && paths.length > 0;
    marks.push({
      text: String(tick),
      at: polar(BASE - 0.06, angleOf(frame, crowded ? tick + END_TICK_ASIDE : tick)),
      kind: 'is-tick',
      ...(crowded ? { shifts: true } : {}),
    });
  }
  return marks;
}
