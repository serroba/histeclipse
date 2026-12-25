/** AR6 Table 4.5 gives the first 20-year average above each level under each emissions path. */
import type { WarmingLevels } from './warmingLevels';
import {
  SCENARIO_LABELS,
  SCENARIOS,
  WARMING_LEVELS,
  type ScenarioId,
  type WarmingLevel,
} from './warmingTypes';

interface Milestone {
  readonly level: WarmingLevel;
  readonly central: readonly [number, number] | null;
  /** A position on the year control. Retain the full period for the readout. */
  readonly year: number | null;
}

export function milestones(index: WarmingLevels, scenario: ScenarioId): readonly Milestone[] {
  return WARMING_LEVELS.map((level) => {
    const row = index.crossing.levels.find((item) => item.level === level);
    const central = row?.scenarios.find((item) => item.scenario === scenario)?.central;
    if (central === undefined)
      throw new Error(`Missing timing for ${scenario} at ${String(level)}°C`);
    const year = central === null ? null : Math.round((central[0] + central[1]) / 2);
    return { level, central, year };
  });
}

/** The highest level crossed so far in the central estimate, even if warming later declines. */
export function latestLevel(
  index: WarmingLevels,
  scenario: ScenarioId,
  year: number,
): WarmingLevel | null {
  const crossed = milestones(index, scenario).findLast(
    (item) => item.year !== null && item.year <= year,
  );
  return crossed?.level ?? null;
}

/** When each path first passes `level`, around the middle of the 20 years AR6 gives (#2183). */
export function crossingText(index: WarmingLevels, level: WarmingLevel): string {
  const years = SCENARIOS.map((id) => ({
    name: SCENARIO_LABELS[id],
    year: milestones(index, id).find((row) => row.level === level)?.year ?? null,
  }));
  const passed = years.filter(({ year }) => year !== null);
  const never = years.filter(({ year }) => year === null).map(({ name }) => name);
  return [
    passed.length === 0
      ? ''
      : `First passed around ${passed.map(({ name, year }) => `${String(year)} (${name})`).join(', ')}.`,
    never.length === 0 ? '' : `Not by 2100: ${never.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ');
}
