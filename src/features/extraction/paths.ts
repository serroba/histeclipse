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

/** One scenario's fossil CO₂, or another curve on it (`greatCurve.ts`), a value a year. */
export interface PathAhead {
  readonly id: ScenarioId;
  /** As Climate futures names it, by its emissions: Very low to Very high. */
  readonly name: string;
  /** Its first year. */
  readonly first: number;
  /** A value a year from `first`, as the record counts it: Mt CO₂, or the picked curve's. */
  readonly values: readonly number[];
  /**
   * The first year the scenario gives that is below zero, more CO₂ taken out of the air than
   * put in: a decade, not a year read off the line between two. None: null.
   */
  readonly belowZeroBy: number | null;
}

const MT_PER_GT = 1000;

/** Said of every figure past today. */
export const NOT_A_FORECAST = 'a scenario, not a forecast';

/** Points of a year and a value as a value a year, straight lines between the years given. */
export function yearly(points: readonly (readonly [number, number])[]): number[] {
  const values: number[] = [];
  let before: readonly [number, number] | undefined;
  for (const point of points) {
    if (before !== undefined) {
      const [from, start] = before;
      const [to, end] = point;
      for (let year = from; year < to; year += 1)
        values.push(start + ((end - start) * (year - from)) / (to - from));
    }
    before = point;
  }
  if (before !== undefined) values.push(before[1]);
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
      values: yearly(series.map(([year, gt]) => [year, gt * MT_PER_GT] as const)),
      belowZeroBy: series.find(([, value]) => value < 0)?.[0] ?? null,
    };
  });
}

/** The last year a path reaches. */
export function pathEnd(path: PathAhead): number {
  return path.first + path.values.length - 1;
}

/**
 * A year past today, and the path the reader picked to follow there (#2189): the halo grows
 * along that path to the year. At or before today there is none, and the record stands alone.
 */
export interface YearAhead {
  readonly year: number;
  readonly picked: ScenarioId;
}

/** The path picked, and the year followed along it, held within the path's own years. */
export function pathFollowed(
  paths: readonly PathAhead[],
  ahead: YearAhead | null,
): { readonly path: PathAhead; readonly year: number } | null {
  const path = ahead === null ? undefined : paths.find(({ id }) => id === ahead.picked);
  if (ahead === null || path === undefined) return null;
  return { path, year: Math.min(pathEnd(path), Math.max(path.first, Math.round(ahead.year))) };
}

/** A path's CO₂ in a year, Mt: its nearest year's where the year is outside it. */
function pathValue(path: PathAhead, year: number): number {
  const i = Math.min(path.values.length - 1, Math.max(0, year - path.first));
  return path.values[i] ?? 0;
}

/** Mt CO₂ in Gt, to one decimal place, with a true minus sign. */
function gt(mt: number): string {
  const text = Math.abs(mt / 1000).toFixed(1);
  return mt < 0 && text !== '0.0' ? `−${text}` : text;
}

/** A path's CO₂ in a year, for the list of curves. */
export function pathShort(path: PathAhead, year: number): string {
  return `${gt(pathValue(path, year))} Gt a year`;
}

/**
 * What the halo says at a year past today (#2189): the picked path's CO₂ that year, never
 * without the path's name, and that it is no forecast. Three short lines: the halo's names have
 * little room beside the zoom rail, and less on a phone.
 */
export function pathNowWords(path: PathAhead, year: number): string {
  return `${String(year)} · ${path.name} path\n${gt(pathValue(path, year))} Gt of CO₂ a year\n${NOT_A_FORECAST}`;
}

/**
 * What the layer's chip says past today (#2189): the lights are no projection. The paths give
 * the world's CO₂, not each country's, so the lights stay as the record's last year has them.
 */
export function lightsHeld(last: number): { readonly short: string; readonly full: string } {
  return {
    short: `lights as in ${String(last)}`,
    full: `After today the lights stay as they were in ${String(last)}, the record’s last year: the paths give the world’s CO₂, not each country’s. The halo follows the path picked on the years bar.`,
  };
}

/** The same for those who do not see the halo. */
export function pathNowSaid(path: PathAhead, year: number): string {
  return `In ${String(year)} the ${path.name} path gives ${gt(pathValue(path, year))} Gt of fossil CO₂ a year: a scenario, not a forecast.`;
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
