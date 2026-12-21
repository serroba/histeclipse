/**
 * The halo's shape (#2076): the world's fossil CO₂ each year flaring out from a circle round the
 * Earth, in the plane that faces the reader. Time runs anticlockwise round the circle and ends
 * where the screen is open: on a wide screen to the right, a little up; on a tall one at the
 * bottom, above the years bar. Coal is nearest the Earth, then oil, gas, and cement with flaring.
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

/** The circle the halo stands on, just clear of the Earth. */
export const BASE = 1.12;
/** The most and least the year with the most CO₂ reaches beyond the circle. */
export const MOST_REACH = 0.9;
export const LEAST_REACH = 0.3;
/** The gap left round the circle between the last year and the first. */
const GAP = Math.PI / 3;

/** Where the first and the last year stand. */
export interface HaloTurn {
  readonly first: number;
  readonly last: number;
}

/** The turn for a wide screen (the last year to the right) or a tall one (at the bottom). */
export function haloTurn(tall: boolean): HaloTurn {
  const last = tall ? -Math.PI / 2 : Math.PI / 6;
  return { first: last + GAP, last: last + 2 * Math.PI };
}

/** The angle a year stands at. */
export function angleOf(turn: HaloTurn, extraction: Extraction, year: number): number {
  const part = (year - extraction.first) / (extraction.last - extraction.first);
  return turn.first + part * (turn.last - turn.first);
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

/**
 * How far the halo may reach beyond its circle to stay on the screen where it flares: on a wide
 * screen to the right, clear of the zoom buttons; on a tall one down to the years bar.
 */
export function reachToFit(screen: Screen): number {
  const tall = screen.height > screen.width;
  const room = tall
    ? Math.min(screen.width / 2 - 12, screen.height / 2 - 210)
    : Math.min(screen.width / 2 - 80, screen.height / 2 - 24);
  const reach = room / Math.max(screen.perRadius, 1) - BASE;
  return Math.min(MOST_REACH, Math.max(LEAST_REACH, reach));
}

/** Triangles, three corners of three numbers each, and a colour for each corner. */
export interface Triangles {
  readonly positions: readonly number[];
  readonly colours: readonly number[];
}

/** The bands, drawn from the first year to `year`, each year's outer edge a little brighter. */
export function haloBands(
  extraction: Extraction,
  turn: HaloTurn,
  year: number,
  reach: number,
): Triangles {
  const byFuel = worldByFuel(extraction);
  const scale = reach / Math.max(...worldTotals(extraction), 1);
  const positions: number[] = [];
  const colours: number[] = [];
  const years = heldYear(extraction, year) - extraction.first;
  for (let i = 0; i < years; i += 1) {
    const a0 = angleOf(turn, extraction, extraction.first + i);
    const a1 = angleOf(turn, extraction, extraction.first + i + 1);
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

/** The halo's lines: the circle under it all, and the path the total takes after `year`. */
export interface HaloLines {
  readonly circle: readonly number[];
  readonly ahead: readonly number[];
  /** Across the bands at the halfway year, once it has come: two points, or none. */
  readonly halfway: readonly number[];
}

export function haloLines(
  extraction: Extraction,
  turn: HaloTurn,
  year: number,
  reach: number,
): HaloLines {
  const totals = worldTotals(extraction);
  const scale = reach / Math.max(...totals, 1);
  const held = heldYear(extraction, year);
  const ahead: number[] = [];
  const circle: number[] = [];
  for (let y = extraction.first; y <= extraction.last; y += 1) {
    const angle = angleOf(turn, extraction, y);
    circle.push(...polar(BASE, angle));
    if (y >= held)
      ahead.push(...polar(BASE + valueAt(totals, y - extraction.first) * scale, angle));
  }
  const half = halfwayYear(extraction);
  const angle = angleOf(turn, extraction, half);
  const halfway =
    held >= half ? [...polar(BASE - 0.02, angle), ...polar(BASE + reach + 0.02, angle)] : [];
  return { circle, ahead, halfway };
}

/** A name on the halo, where it goes in the halo's plane. */
export interface HaloMark {
  readonly text: string;
  readonly at: readonly [number, number, number];
  readonly kind: string;
}

/** Years marked round the circle. */
const TICKS = [1750, 1800, 1850, 1900, 1950, 2000];

/**
 * What the halo names at `year`, the most wanted first: the year's CO₂ and the share by then at
 * the band's tip, each fuel in its band, the halfway year once it has come, and the years.
 */
export function haloMarks(
  extraction: Extraction,
  turn: HaloTurn,
  year: number,
  reach: number,
): readonly HaloMark[] {
  const held = heldYear(extraction, year);
  const byFuel = worldByFuel(extraction);
  const totals = worldTotals(extraction);
  const scale = reach / Math.max(...totals, 1);
  const i = held - extraction.first;
  const now = angleOf(turn, extraction, held);
  const marks: HaloMark[] = [
    {
      text: nowWords(extraction, held),
      at: polar(BASE + valueAt(totals, i) * scale + 0.05, now),
      kind: 'is-now',
    },
  ];
  // Each fuel named in the middle of its band, a little before the year shown.
  const back = Math.max(0, i - 6);
  const named = angleOf(turn, extraction, extraction.first + back);
  let low = BASE;
  for (const fuel of FUELS) {
    const high = low + valueAt(byFuel[fuel], back) * scale;
    if (high - low > 0.05)
      marks.push({ text: FUEL_NAMES[fuel], at: polar((low + high) / 2, named), kind: 'is-fuel' });
    low = high;
  }
  const half = halfwayYear(extraction);
  if (held >= half) {
    const angle = angleOf(turn, extraction, half);
    const top = BASE + valueAt(totals, half - extraction.first) * scale + 0.05;
    marks.push({
      text: `Half of it all since ${String(half)}`,
      at: polar(Math.max(top, BASE + reach * 0.6), angle),
      kind: 'is-half',
    });
  }
  for (const tick of TICKS) {
    if (tick < extraction.first || tick > extraction.last) continue;
    marks.push({
      text: String(tick),
      at: polar(BASE - 0.06, angleOf(turn, extraction, tick)),
      kind: 'is-tick',
    });
  }
  return marks;
}
