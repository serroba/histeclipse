/**
 * The paths ahead (#2176, #2178): fossil CO₂ on each of the five emissions scenarios the IPCC's
 * AR6 leads with, from 2015, when they were drawn, to 2100 (`data/emissions.ts`). The halo
 * carries them on from the measured record. None is a forecast: the measured years since 2015
 * are drawn over them.
 *
 * Pure.
 */

import { pathway, type Pathways } from '../../data/emissions';
import { SCENARIO_LABELS, SCENARIOS, type ScenarioId } from '../../data/warmingTypes';

/** One scenario's fossil CO₂, a value a year. */
export interface PathAhead {
  readonly id: ScenarioId;
  /** As Climate futures names it, by its emissions: Very low to Very high. */
  readonly name: string;
  /** Its first year. */
  readonly first: number;
  /** Mt CO₂ a year from `first`, as the record counts it. */
  readonly values: readonly number[];
  /**
   * The first year the scenario gives that is below zero, more CO₂ taken out of the air than
   * put in: a decade, not a year read off the line between two. None: null.
   */
  readonly belowZeroBy: number | null;
}

const MT_PER_GT = 1000;

/** Points of a year and Gt as a value a year in Mt, straight lines between the years given. */
function yearly(points: readonly (readonly [number, number])[]): number[] {
  const values: number[] = [];
  let before: readonly [number, number] | undefined;
  for (const point of points) {
    if (before !== undefined) {
      const [from, start] = before;
      const [to, end] = point;
      for (let year = from; year < to; year += 1)
        values.push((start + ((end - start) * (year - from)) / (to - from)) * MT_PER_GT);
    }
    before = point;
  }
  if (before !== undefined) values.push(before[1] * MT_PER_GT);
  return values;
}

/** The five paths' fossil CO₂, lowest emissions first. */
export function pathsAhead(pathways: Pathways): readonly PathAhead[] {
  return SCENARIOS.map((id) => {
    const series = pathway(pathways, id).co2Fossil;
    return {
      id,
      name: SCENARIO_LABELS[id],
      first: series[0]?.[0] ?? pathways.historyEnd + 1,
      values: yearly(series),
      belowZeroBy: series.find(([, value]) => value < 0)?.[0] ?? null,
    };
  });
}

/** The last year a path reaches. */
export function pathEnd(path: PathAhead): number {
  return path.first + path.values.length - 1;
}

/** Mt CO₂ in Gt, to one decimal place, with a true minus sign. */
function gt(mt: number): string {
  const text = Math.abs(mt / 1000).toFixed(1);
  return mt < 0 && text !== '0.0' ? `−${text}` : text;
}

/** The paths in words, for those who do not see the halo. */
export function pathsSaid(paths: readonly PathAhead[]): string {
  const [first] = paths;
  if (first === undefined) return '';
  const ends = paths.map((path) => `${gt(path.values.at(-1) ?? 0)} Gt on the ${path.name} path`);
  const below = paths.flatMap((path) =>
    path.belowZeroBy === null ? [] : [`the ${path.name} path by ${String(path.belowZeroBy)}`],
  );
  const removal =
    below.length === 0
      ? ''
      : ` Below zero, where more CO₂ is taken out of the air than put in: ${below.join(', ')}.`;
  const end = String(pathEnd(first));
  return `From ${String(first.first)} to ${end} the halo follows paths, not forecasts. Fossil CO₂ a year by ${end}: ${ends.join(', ')}.${removal}`;
}
