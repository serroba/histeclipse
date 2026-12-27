/**
 * The emissions paths on the records' strips (#2180). Past today a strip carries on as the five
 * paths: the one picked on the bar drawn strongly, a second beside it where the reader compares
 * two, the rest thin. The paths were drawn in 2015 and start there; the measured years since are
 * drawn over them, so a reader can see which the world has followed.
 */

import { pathway, type Pathways } from '../../data/emissions';
import type { SeaPaths } from '../../data/seaLevelYears';
import type { WarmingSeries } from '../../data/warmingSeries';
import { SCENARIO_LABELS, SCENARIOS, type ScenarioId } from '../../data/warmingTypes';

/** The first year the paths give. */
export const PATHS_FROM = 2015;

/** The path the years follow past today, and the one compared with it, if any. */
export interface PathsPicked {
  readonly picked: ScenarioId;
  readonly compare: ScenarioId | null;
}

type PathRole = 'picked' | 'compare' | 'other';

export interface PathLine {
  readonly id: ScenarioId;
  readonly role: PathRole;
  /** [year, value] within the years shown, oldest first. */
  readonly points: readonly (readonly [year: number, value: number])[];
}

export interface StripPaths {
  /** In the order drawn: the rest, the one compared, then the one picked, on top. */
  readonly lines: readonly PathLine[];
  /** Bands for the paths being read, behind all five lines. */
  readonly bands: readonly {
    readonly id: ScenarioId;
    readonly bounds: readonly (readonly [year: number, low: number, high: number])[];
  }[];
  /** The least and most any path reaches in the years shown, ranges included. */
  readonly low: number;
  readonly high: number;
  /** Changes when the lines do: which path is picked and which compared. */
  readonly key: string;
}

/** A path's year: its value, and the range's ends where the source gives them. */
export type PathRow = readonly [year: number, value: number, low?: number, high?: number];

const DRAWN: Readonly<Record<PathRole, number>> = { other: 0, compare: 1, picked: 2 };

/** The rows within `first` to `last`, with one either side so the line reaches their edges. */
function within(rows: readonly PathRow[], first: number, last: number): readonly PathRow[] {
  const inside = rows.findIndex(([year]) => year >= first);
  if (inside < 0) return [];
  const after = rows.findIndex(([year]) => year > last);
  return rows.slice(Math.max(0, inside - 1), after < 0 ? rows.length : after + 1);
}

function stripPaths(
  rowsOf: (id: ScenarioId) => readonly PathRow[],
  first: number,
  last: number,
  { picked, compare }: PathsPicked,
): StripPaths | null {
  const paths = SCENARIOS.map((id) => {
    const role: PathRole = id === picked ? 'picked' : id === compare ? 'compare' : 'other';
    return { id, role, rows: within(rowsOf(id), first, last) };
  })
    .filter(({ rows }) => rows.length > 1)
    .sort((a, b) => DRAWN[a.role] - DRAWN[b.role]);
  if (paths.length === 0) return null;
  const reached = paths.flatMap(({ rows }) =>
    rows.flatMap(([, value, low = value, high = value]) => [value, low, high]),
  );
  return {
    lines: paths.map(({ id, role, rows }) => ({
      id,
      role,
      points: rows.map(([year, value]) => [year, value] as const),
    })),
    bands: paths.flatMap(({ id, role, rows }) => {
      if (role === 'other') return [];
      const bounds = rows.flatMap(([year, , low, high]) =>
        low === undefined || high === undefined ? [] : [[year, low, high] as const],
      );
      // Never bridge a missing estimate or infer bounds from other scenarios.
      return bounds.length === rows.length ? [{ id, bounds }] : [];
    }),
    low: Math.min(...reached),
    high: Math.max(...reached),
    key: `${picked}:${compare ?? ''}`,
  };
}

/** Each path's warming, a 20-year mean with its very likely range, in the years shown. */
export function temperaturePaths(
  series: WarmingSeries,
  first: number,
  last: number,
  picks: PathsPicked,
): StripPaths | null {
  return stripPaths((id) => series.get(id) ?? [], first, last, picks);
}

/** Each path's CO₂ in the air, ppm, in the years shown. */
export function co2Paths(
  pathways: Pathways,
  first: number,
  last: number,
  picks: PathsPicked,
): StripPaths | null {
  return stripPaths((id) => pathway(pathways, id).co2, first, last, picks);
}

/** Each path's sea level, cm against 1995–2014, with its likely range, in the years shown. */
export function seaLevelPaths(
  paths: SeaPaths,
  first: number,
  last: number,
  picks: PathsPicked,
): StripPaths | null {
  return stripPaths((id) => paths.get(id) ?? [], first, last, picks);
}

/** What a path gives for `year`: its own year nearest it, since none runs past its last. */
export function pathRow(rows: readonly PathRow[], year: number): PathRow | null {
  const first = rows[0];
  const last = rows.at(-1);
  if (first === undefined || last === undefined) return null;
  const at = Math.min(last[0], Math.max(first[0], Math.round(year)));
  return rows.find(([each]) => each === at) ?? null;
}

/** The paths a caption speaks of: the one picked, then the one compared. */
export function pathsSaid({ picked, compare }: PathsPicked): readonly ScenarioId[] {
  return compare === null || compare === picked ? [picked] : [picked, compare];
}

/** A path as a caption names it: by its emissions, as the bar does. */
export function pathName(id: ScenarioId): string {
  return `${SCENARIO_LABELS[id]} path`;
}

/** Where a year and a value fall in a strip's 1000 × 100 box. */
export interface StripScale {
  readonly x: (year: number) => number;
  readonly y: (value: number) => number;
}

/** The paths' lines and their bands as SVG points, on a strip's scale. */
export function pathPoints(
  paths: StripPaths,
  { x, y }: StripScale,
): {
  readonly lines: readonly (PathLine & { readonly drawn: string })[];
  /** The range as a closed shape: along its top, and back along its bottom. Empty with none. */
  readonly bands: readonly { readonly id: ScenarioId; readonly points: string }[];
} {
  const spot = (year: number, value: number): string =>
    `${x(year).toFixed(1)},${y(value).toFixed(1)}`;
  return {
    lines: paths.lines.map((line) => ({
      ...line,
      drawn: line.points.map(([year, value]) => spot(year, value)).join(' '),
    })),
    bands: paths.bands.map(({ id, bounds }) => ({
      id,
      points: [
        ...bounds.map(([year, , high]) => spot(year, high)),
        ...bounds.toReversed().map(([year, low]) => spot(year, low)),
      ].join(' '),
    })),
  };
}
