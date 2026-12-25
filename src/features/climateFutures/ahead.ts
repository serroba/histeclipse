/**
 * The globe past today with Temperature on (#2181). Nothing past today is measured, so the
 * globe is coloured by the AR6 map for the highest level of global warming the path picked on
 * the years' bar has passed by the year shown, as the panel's own timeline does. The maps are
 * by warming level, not by year: between two levels the map holds, and before the first there
 * is none.
 */

import type { WarmingLevels } from '../../data/warmingLevels';
import { SCENARIO_LABELS, type ScenarioId, type WarmingLevel } from '../../data/warmingTypes';
import { milestones } from '../../data/warmingCrossings';

/** A level a path passes: the year the bar reaches it, and the 20 years AR6 gives for it. */
interface Passing {
  readonly level: WarmingLevel;
  /** The middle of the period, where the timeline puts the crossing. */
  readonly year: number;
  /** AR6 Table 4.5: the 20 years whose mean first exceeds the level, central estimate. */
  readonly period: readonly [number, number];
}

export interface Ahead {
  readonly scenario: ScenarioId;
  readonly year: number;
  /** The highest level passed by the year, whose map shows; null before the first. */
  readonly passed: Passing | null;
  /** The next level this path passes by 2100, where the map changes; null if none. */
  readonly next: Passing | null;
}

/** Where a path stands in a year past today. A level passed stays passed if warming falls. */
export function aheadAt(index: WarmingLevels, scenario: ScenarioId, year: number): Ahead {
  const passings = milestones(index, scenario).flatMap(({ level, central, year: at }) =>
    central === null || at === null ? [] : [{ level, year: at, period: central }],
  );
  return {
    scenario,
    year,
    passed: passings.findLast((passing) => passing.year <= year) ?? null,
    next: passings.find((passing) => passing.year > year) ?? null,
  };
}

function path(scenario: ScenarioId): string {
  return `the ${SCENARIO_LABELS[scenario]} path`;
}

function period({ period: [from, to] }: Passing): string {
  return `the 20 years ${String(from)}–${String(to)}, the IPCC’s central estimate`;
}

/** What the globe shows, in a few words: the key's heading. */
export function aheadTitle({ passed }: Ahead): string {
  return passed === null
    ? 'No projected map yet'
    : `Projected at ${String(passed.level)}°C of global warming`;
}

/** What the colours are, and why this level: never a year's weather. Short: it sits by the globe. */
export function aheadText({ scenario, year, passed, next }: Ahead): string {
  if (passed !== null) {
    return `How much warmer each place is than in 1850–1900 once the world is ${String(passed.level)}°C warmer, the highest level ${path(scenario)} has passed by ${String(year)}. A 20-year average of many models, not one year’s weather.`;
  }
  if (next === null) {
    return `No one has measured ${String(year)}, and ${path(scenario)} passes none of the mapped levels of warming by 2100.`;
  }
  return `No one has measured ${String(year)}. The projected maps begin once the world is ${String(next.level)}°C warmer than in 1850–1900: on ${path(scenario)}, around ${String(next.year)} (${period(next)}).`;
}

/** When the level was passed, and how long its map holds. */
export function aheadTiming({ passed, next }: Ahead): string {
  if (passed === null) return '';
  const holds =
    next === null
      ? 'No higher level by 2100: the map stays.'
      : `The map holds until ${String(next.level)}°C, around ${String(next.year)}.`;
  return `Passed around ${String(passed.year)} (${period(passed)}). ${holds}`;
}
