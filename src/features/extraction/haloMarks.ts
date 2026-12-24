/**
 * What the halo names (#2076): the year's CO₂ at the band's tip, each fuel in its band, the
 * halfway year, the paths ahead at their ends (#2178), and the years round the circle. Past
 * today the year's CO₂ is the picked path's, named with the path (#2189). Its shape is in
 * `haloShape.ts`.
 *
 * Pure.
 */

import { angleOf, BASE, PATH_TINT, polar, type HaloFrame } from './haloShape';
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
import { pathEnd, pathFollowed, pathNowWords, type PathAhead, type YearAhead } from './paths';

const FUEL_NAMES: Readonly<Record<Fuel, string>> = {
  coal: 'Coal',
  oil: 'Oil',
  gas: 'Gas',
  rest: 'Cement, flaring',
};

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
 * the years. Past today (#2189) the year's CO₂ is the picked path's, named at that path's place
 * in the year, with the path's name.
 */
export function haloMarks(
  extraction: Extraction,
  frame: HaloFrame,
  year: number,
  paths: readonly PathAhead[] = [],
  ahead: YearAhead | null = null,
): readonly HaloMark[] {
  const held = heldYear(extraction, year);
  const byFuel = worldByFuel(extraction);
  const totals = worldTotals(extraction);
  const { scale } = frame;
  const i = held - extraction.first;
  const now = angleOf(frame, held);
  const followed = pathFollowed(paths, ahead);
  const marks: HaloMark[] = [
    followed === null
      ? {
          text: nowWords(extraction, held),
          at: polar(BASE + valueAt(totals, i) * scale + 0.05, now),
          kind: 'is-now',
        }
      : {
          text: pathNowWords(followed.path, followed.year),
          at: polar(
            BASE +
              valueAt(followed.path.values, followed.year - followed.path.first) * scale +
              0.05,
            angleOf(frame, followed.year),
          ),
          kind: 'is-now is-ahead',
          colour: css(PATH_TINT[followed.path.id]),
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
