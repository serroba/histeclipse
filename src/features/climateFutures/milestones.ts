/** AR6 Table 4.5 gives the first 20-year average above each level under each emissions path. */
import type { WarmingLevels } from '../../data/warmingLevels';
import { WARMING_LEVELS, type ScenarioId, type WarmingLevel } from '../../data/warmingTypes';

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
