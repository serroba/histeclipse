import {
  SCENARIOS,
  type ScenarioId,
  WARMING_LEVELS,
  type WarmingLevel,
  type WarmingVariable,
} from '../../data/warmingTypes';
import { oneOf, type Param } from '../slice';

const PAGES = ['map', 'when', 'timeline', 'coasts', 'amoc'] as const;

/** A single global warming level, the field on the globe and whether to hatch its weak signals. */
export interface ClimateSelection {
  readonly level: WarmingLevel;
  readonly variable: WarmingVariable;
  readonly agreement: boolean;
  readonly page: (typeof PAGES)[number];
  readonly scenario: ScenarioId;
  readonly compare: ScenarioId | null;
  readonly year: number;
}

export const DEFAULT_CLIMATE: ClimateSelection = {
  level: 2,
  variable: 'temperature',
  agreement: true,
  page: 'map',
  scenario: 'SSP2-4.5',
  compare: null,
  year: 2050,
};

/** Example link setting: climate=3:precipitation:plain. The place is the globe's usual loc. */
export const CLIMATE_PARAM: Param<ClimateSelection> = {
  key: 'climate',
  parse(raw) {
    const [degrees, variable, pattern, page, scenario, time, other, extra] = raw.split(':');
    const year = Number(time ?? DEFAULT_CLIMATE.year);
    if (!Number.isInteger(year) || year < 2020 || year > 2100)
      throw new Error('expected a scenario year from 2020 to 2100');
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
    const primary = oneOf(scenario ?? DEFAULT_CLIMATE.scenario, SCENARIOS, 'emissions scenario');
    const compare = other === undefined ? null : oneOf(other, SCENARIOS, 'comparison scenario');
    if (primary === compare) throw new Error('choose two different emissions scenarios');
    return {
      level,
      year,
      variable,
      agreement: pattern === 'agreement',
      page: oneOf(page ?? DEFAULT_CLIMATE.page, PAGES, 'climate view'),
      scenario: primary,
      compare,
    };
  },
  format({ level, variable, agreement, page, scenario, year, compare }) {
    const time = compare
      ? ':' + String(year) + ':' + compare
      : year === DEFAULT_CLIMATE.year
        ? ''
        : ':' + String(year);
    const path =
      page === 'map' && scenario === DEFAULT_CLIMATE.scenario && !time
        ? ''
        : `:${page}:${scenario}`;
    if (
      level === DEFAULT_CLIMATE.level &&
      variable === DEFAULT_CLIMATE.variable &&
      agreement &&
      !path
    )
      return null;
    return `${String(level)}:${variable}:${agreement ? 'agreement' : 'plain'}${path}${time}`;
  },
};
