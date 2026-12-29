/**
 * Warming levels as one scale from the past into the years ahead (#2183): those the measured
 * record has passed, how warm it is now, and those each emissions path passes. Said with care:
 * a single year first tops a level long before the record stays above it, and the IPCC's levels
 * ahead are averages of 20 years, which no single hot year reaches.
 */

import { completePoints, seriesOf, type HoloceneTemperature } from '../../data/holoceneTemperature';
import { milestones } from '../../data/warmingCrossings';
import type { WarmingLevels } from '../../data/warmingLevels';
import {
  SCENARIO_LABELS,
  SCENARIOS,
  WARMING_LEVELS,
  type ScenarioId,
  type WarmingLevel,
} from '../../data/warmingTypes';
import { layerTurned, type ViewState } from '../../state/viewState';
import { climateChanged } from '../../state/slices/climate';
import { atYearAhead, inYearsAhead } from '../../state/yearsAhead';
import { isAhead } from '../../time/present';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';

/** The levels behind us, °C above 1850–1900, with maps of the years they were measured in. */
export const LEVELS_BEHIND = [0.5, 1] as const;

export interface LevelBehind {
  readonly level: number;
  /** The first single year at or above it. */
  readonly first: number;
  /** The year from which every complete year measured has been above it. */
  readonly since: number;
}

/** How warm the latest complete year measured was. */
export interface WarmthNow {
  readonly year: number;
  readonly celsius: number;
}

export interface LevelAhead {
  readonly level: WarmingLevel;
  /** For each path, the middle of the 20 years AR6 gives for its crossing; null if not by 2100. */
  readonly years: ReadonlyMap<ScenarioId, number | null>;
}

const measured = (data: HoloceneTemperature) => completePoints(seriesOf(data, 'hadcrut5'));

/** The levels the record has passed and stayed above. */
export function levelsBehind(data: HoloceneTemperature): readonly LevelBehind[] {
  const years = measured(data);
  return LEVELS_BEHIND.flatMap((level) => {
    const first = years.find(([, celsius]) => celsius >= level);
    const lastBelow = years.findLastIndex(([, celsius]) => celsius < level);
    const since = years[lastBelow + 1];
    return first === undefined || since === undefined
      ? []
      : [{ level, first: first[0], since: since[0] }];
  });
}

export function warmthNow(data: HoloceneTemperature): WarmthNow | null {
  const latest = measured(data).at(-1);
  return latest === undefined ? null : { year: latest[0], celsius: latest[1] };
}

/** When each path passes each level the site has a map of. */
export function levelsAhead(index: WarmingLevels): readonly LevelAhead[] {
  const paths = SCENARIOS.map((id) => ({ id, passed: milestones(index, id) }));
  return WARMING_LEVELS.map((level) => ({
    level,
    years: new Map(
      paths.map(({ id, passed }) => [id, passed.find((row) => row.level === level)?.year ?? null]),
    ),
  }));
}

/** What a level behind us stands for. */
export function behindText({ level, first, since }: LevelBehind): string {
  const start =
    first === since
      ? `Every year since ${String(since)} has been above it.`
      : `A single year first reached it in ${String(first)}; every year since ${String(since)} has been above it.`;
  return `${String(level)}°C is behind us. ${start} Measured, HadCRUT5. Show ${String(since)} on the globe.`;
}

/** What a level ahead stands for, on the path picked and on the others. */
export function aheadLevelText({ level, years }: LevelAhead, picked: ScenarioId): string {
  const said = (id: ScenarioId): string => {
    const year = years.get(id) ?? null;
    return `${SCENARIO_LABELS[id]} ${year === null ? 'not by 2100' : `around ${String(year)}`}`;
  };
  const others = SCENARIOS.filter((id) => id !== picked).map(said);
  return `${String(level)}°C, as a 20-year average. Paths: ${said(picked)} (picked), ${others.join(', ')}. IPCC AR6, central estimates. See what it could mean here.`;
}

/** A measured year on the globe, with Temperature's own map and key. */
export function measuredYear(state: ViewState, year: number): ViewState {
  return {
    ...layerTurned(state, 'futures', false),
    selection: null,
    time: moveToYear(state.time, astronomicalYear(year)),
  };
}

/**
 * What a level ahead could mean at the place in view: its map, with the bar where the path picked
 * passes it. On a path that does not by 2100 the map still shows, and the bar stays ahead.
 */
export function levelAhead(state: ViewState, level: WarmingLevel, year: number | null): ViewState {
  const ahead = year !== null && isAhead(year) ? atYearAhead(state, year) : inYearsAhead(state);
  const { climate } = ahead;
  return layerTurned(
    { ...ahead, climate: climateChanged(climate, { level, variable: 'temperature', page: 'map' }) },
    'futures',
    true,
  );
}
