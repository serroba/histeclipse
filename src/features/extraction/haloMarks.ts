/**
 * What the halo names (#2076): the year's CO₂ at the band's tip, each fuel in its band, the
 * halfway year, the paths ahead at their ends (#2178), and the years round the circle. Past
 * today the year's CO₂ is the picked path's, named with the path (#2189). Its shape is in
 * `haloShape.ts`.
 *
 * Pure.
 */

import { pathColour } from '../../data/warmingTypes';
import { cssOf, type HaloDrawing } from './curve';
import { angleOf, polar, type HaloFrame } from './haloShape';
import { heldYear, valueAt } from './model';
import { pathEnd, pathFollowed, type PathAhead, type YearAhead } from './paths';

/** A name on the halo, where it goes in the halo's plane. */
export interface HaloMark {
  readonly text: string;
  readonly at: readonly [number, number, number];
  readonly kind: string;
  /** A path's name is in its line's colour. */
  readonly colour?: string;
  /** May stand a line or two off its place, to stay clear of a name before it. */
  readonly shifts?: boolean;
  /** On a wide screen it ends clear of the names of the scales beside the zoom rail. */
  readonly clears?: boolean;
}

/** Years marked round the circle. */
const TICKS = [1750, 1800, 1850, 1900, 1950, 2000, 2050, 2100];

/** How many years' turn past the end the last year is marked, clear of the paths' names. */
const END_TICK_ASIDE = 8;

/** The last value on a path. */
const endOf = (path: PathAhead) => path.values.at(-1) ?? 0;

/** How many of the last years' lines a column of names stands beside, on a wide screen. */
const BESIDE = 30;

/**
 * Where the column of names starts on a wide screen, for paths that end close together: level
 * with the end of the highest, right of every line in the years the column stands beside.
 */
function columnAt({ paths }: HaloDrawing, frame: HaloFrame, highest: PathAhead): HaloMark['at'] {
  const point = (path: PathAhead, year: number) =>
    polar(frame.base + valueAt(path.values, year - path.first) * frame.scale, angleOf(frame, year));
  const right = Math.max(
    ...paths.flatMap((path) =>
      Array.from({ length: BESIDE }, (_, back) => point(path, pathEnd(path) - back)[0]),
    ),
  );
  return [right, point(highest, pathEnd(highest))[1], 0];
}

/**
 * Each path named at its end, in its line's colour, the highest first: two that end together,
 * as the two lowest do, stand a line apart. On a wide screen the names of paths that end close
 * together would lie over the others' lines: they stand in a column clear of them all.
 */
function pathMarks(curve: HaloDrawing, frame: HaloFrame): readonly HaloMark[] {
  const highest = [...curve.paths].reverse().sort((a, b) => endOf(b) - endOf(a));
  const [first] = highest;
  const column =
    curve.close && !frame.tall && first !== undefined ? columnAt(curve, frame, first) : null;
  return highest.map((path) => ({
    text: path.name,
    at: column ?? polar(frame.base + endOf(path) * frame.scale, angleOf(frame, pathEnd(path))),
    kind: 'is-path',
    colour: pathColour(path.id),
    shifts: true,
  }));
}

/** Where a line is named, radians: at the top, where the bands are low or have not begun. */
const LINE_NAMED_AT = Math.PI / 2;

/** Each line over the bands that has a name (#2080), named in its colour, half way in to the circle. */
function lineMarks({ lines = [] }: HaloDrawing, frame: HaloFrame): readonly HaloMark[] {
  const { first: from, last: to, turn } = frame;
  const part = (LINE_NAMED_AT - turn.first) / (turn.last - turn.first);
  const year = Math.round(from + part * (to - from));
  return lines.flatMap(({ name, first, values, tint }) =>
    name === null
      ? []
      : [
          {
            text: name,
            at: polar(
              frame.base + (valueAt(values, year - first) * frame.scale) / 2,
              angleOf(frame, year),
            ),
            kind: 'is-line',
            colour: cssOf(tint),
            shifts: true,
          },
        ],
  );
}

/** How far the bands inside the circle run at their most (#2062): the years stand clear of them. */
function depthOf({ split }: HaloDrawing, { scale }: HaloFrame): number {
  return (split?.depth ?? 0) * scale;
}

/** How far from the year's value its figure stands, Earth radii. */
const CLEAR = 0.05;

/**
 * Where the paths run close together their figure would lie over them: it stands within the
 * circle instead, over the Earth, this far from its centre.
 */
const WITHIN = { wide: 0.98, tall: 0.72 } as const;

/** The figure of the year shown: the record's, or past today the picked path's, named with it. */
function nowMark(
  curve: HaloDrawing,
  frame: HaloFrame,
  year: number,
  ahead: YearAhead | null,
): HaloMark {
  const followed = pathFollowed(curve.paths, ahead);
  if (followed === null) {
    const held = heldYear(curve, year);
    const out = valueAt(curve.totals, held - curve.first) * frame.scale;
    const within = frame.tall && curve.withinOnTall === true;
    return {
      text: curve.nowWords(year),
      at: polar(within ? WITHIN.tall : frame.base + out + CLEAR, angleOf(frame, held)),
      kind: within ? 'is-now is-within' : 'is-now',
      clears: curve.paths.length === 0,
    };
  }
  const { path } = followed;
  const angle = angleOf(frame, followed.year);
  const out = valueAt(path.values, followed.year - path.first) * frame.scale;
  return {
    text: curve.aheadWords(path, followed.year),
    at: polar(
      curve.close ? (frame.tall ? WITHIN.tall : WITHIN.wide) : frame.base + out + CLEAR,
      angle,
    ),
    kind: curve.close ? 'is-now is-ahead is-within' : 'is-now is-ahead',
    colour: pathColour(path.id),
  };
}

/** The halfway year, or the other a curve marks, once it has come. */
function halfMark(curve: HaloDrawing, frame: HaloFrame, held: number): HaloMark | null {
  const { totals, halfway: half } = curve;
  if (half === null || held < half) return null;
  const top = frame.base + valueAt(totals, half - curve.first) * frame.scale + 0.05;
  return {
    text: curve.halfWords?.(half) ?? `Half of it all since ${String(half)}`,
    at: polar(Math.max(top, frame.base + frame.recordReach * 0.6), angleOf(frame, half)),
    kind: 'is-half',
    clears: curve.paths.length === 0,
  };
}

/**
 * What the halo names at `year`, the most wanted first: the year's figure at the band's tip, each
 * fuel in its band, the halfway year once it has come, the paths ahead, and the years. Past today
 * (#2189) the year's figure is the picked path's, named at that path's place in the year, with
 * the path's name.
 */
export function haloMarks(
  curve: HaloDrawing,
  frame: HaloFrame,
  year: number,
  ahead: YearAhead | null = null,
): readonly HaloMark[] {
  const held = heldYear(curve, year);
  const { scale } = frame;
  const marks: HaloMark[] = [nowMark(curve, frame, year, ahead)];
  const half = halfMark(curve, frame, held);
  // When a curve passed what it is measured against matters more than its bands' names (#2080).
  if (half !== null && curve.lines !== undefined) marks.push({ ...half, shifts: true });
  // Each fuel named in the middle of its band, a little before the year shown.
  const back = Math.max(0, held - curve.first - 6);
  const named = angleOf(frame, curve.first + back);
  let low = frame.base;
  for (const { name, values } of curve.bands) {
    const high = low + valueAt(values, back) * scale;
    if (name !== null && high - low > 0.05)
      marks.push({ text: name, at: polar((low + high) / 2, named), kind: 'is-fuel' });
    low = high;
  }
  if (half !== null && curve.lines === undefined) marks.push(half);
  marks.push(...lineMarks(curve, frame), ...pathMarks(curve, frame));
  for (const tick of TICKS) {
    if (tick < frame.first || tick > frame.last) continue;
    // The last year stands where the paths' names do: a little past the end, and free to shift.
    const crowded = tick === frame.last && curve.paths.length > 0;
    marks.push({
      text: String(tick),
      at: polar(
        frame.base - depthOf(curve, frame) - 0.06,
        angleOf(frame, crowded ? tick + END_TICK_ASIDE : tick),
      ),
      kind: 'is-tick',
      ...(crowded ? { shifts: true } : {}),
    });
  }
  return marks;
}
