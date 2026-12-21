import {
  SCENARIOS,
  type ScenarioId,
  WARMING_LEVELS,
  type WarmingLevel,
  type WarmingVariable,
} from '../../data/warmingTypes';
import { oneOf, type Param } from '../slice';

const PAGES = ['map', 'when', 'amoc'] as const;

/** A single global warming level, the field on the globe and whether to hatch its weak signals. */
export interface ClimateSelection {
  readonly level: WarmingLevel;
  readonly variable: WarmingVariable;
  readonly agreement: boolean;
  readonly page: (typeof PAGES)[number];
  readonly scenario: ScenarioId;
}

export const DEFAULT_CLIMATE: ClimateSelection = {
  level: 2,
  variable: 'temperature',
  agreement: true,
  page: 'map',
  scenario: 'SSP2-4.5',
};

/** Example link setting: climate=3:precipitation:plain. The place is the globe's usual loc. */
export const CLIMATE_PARAM: Param<ClimateSelection> = {
  key: 'climate',
  parse(raw) {
    const [degrees, variable, pattern, page, scenario, extra] = raw.split(':');
    const level = WARMING_LEVELS.find((value) => String(value) === degrees);
    if (
      level === undefined ||
      (variable !== 'temperature' && variable !== 'precipitation') ||
      (pattern !== 'agreement' && pattern !== 'plain') ||
      extra !== undefined
    ) {
      throw new Error(
        'expected a warming level, field and pattern, such as 2:precipitation:agreement',
      );
    }
    return {
      level,
      variable,
      agreement: pattern === 'agreement',
      page: oneOf(page ?? DEFAULT_CLIMATE.page, PAGES, 'climate view'),
      scenario: oneOf(scenario ?? DEFAULT_CLIMATE.scenario, SCENARIOS, 'emissions scenario'),
    };
  },
  format({ level, variable, agreement, page, scenario }) {
    const path =
      page === 'map' && scenario === DEFAULT_CLIMATE.scenario ? '' : `:${page}:${scenario}`;
    if (
      level === DEFAULT_CLIMATE.level &&
      variable === DEFAULT_CLIMATE.variable &&
      agreement &&
      !path
    )
      return null;
    return `${String(level)}:${variable}:${agreement ? 'agreement' : 'plain'}${path}`;
  },
};
