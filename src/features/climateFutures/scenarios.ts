/** IPCC AR6 WGI Box SPM.1 describes the paths. Table 4.5 supplies their crossing periods. */
import type { WarmingLevels } from '../../data/warmingLevels';
import {
  SCENARIO_LABELS,
  SCENARIOS,
  type ScenarioId,
  type WarmingLevel,
} from '../../data/warmingTypes';

export type { ScenarioId } from '../../data/warmingTypes';

interface Description {
  readonly label: string;
  readonly emissions: string;
}

/** What each path's CO₂ emissions do. */
const EMISSIONS: Record<ScenarioId, string> = {
  'SSP1-1.9':
    'The world reaches net zero CO₂ emissions around 2050, then removes more than it emits.',
  'SSP1-2.6':
    'The world reaches net zero CO₂ emissions after 2050, then removes more than it emits.',
  'SSP2-4.5': 'Annual CO₂ emissions stay near early 2020s levels until mid-century.',
  'SSP3-7.0': 'Annual CO₂ emissions roughly double from early 2020s levels by 2100.',
  'SSP5-8.5': 'Annual CO₂ emissions roughly double from early 2020s levels by 2050.',
};

const describe = (id: ScenarioId): Description => ({
  label: SCENARIO_LABELS[id],
  emissions: EMISSIONS[id],
});

/** Each estimate is the first 20-year window averaging above the level, or no crossing by 2100. */
type Period = readonly [number, number] | null;

interface Scenario extends Description {
  readonly id: ScenarioId;
  readonly central: Period;
  readonly early: Period;
  readonly late: Period;
  readonly range: string;
}

function rangeText(early: Period, late: Period): string {
  if (early === null) {
    return 'Across the very likely range (5–95%), warming stays at or below this level through 2100.';
  }
  const end = late === null ? 'no crossing by 2100' : late.join('–');
  return `The very likely range (5–95%) runs from ${early.join('–')} to ${end}.`;
}

/** Preserve emissions order even when the index lists scenarios in another order. */
export function scenariosAt(index: WarmingLevels, level: WarmingLevel): readonly Scenario[] {
  const entries = index.crossing.levels.find((row) => row.level === level)?.scenarios;
  return SCENARIOS.map((id) => {
    const entry = entries?.find((row) => row.scenario === id);
    if (entry === undefined) throw new Error(`Missing timing for ${id} at ${String(level)}°C`);
    const { central, early, late } = entry;
    return { id, ...describe(id), central, early, late, range: rangeText(early, late) };
  });
}
