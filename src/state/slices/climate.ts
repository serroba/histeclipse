import { WARMING_LEVELS, type WarmingLevel, type WarmingVariable } from '../../data/warmingTypes';
import type { Param } from '../slice';

/** A single global warming level, the field on the globe and whether to hatch its weak signals. */
export interface ClimateSelection {
  readonly level: WarmingLevel;
  readonly variable: WarmingVariable;
  readonly agreement: boolean;
}

export const DEFAULT_CLIMATE: ClimateSelection = {
  level: 2,
  variable: 'temperature',
  agreement: true,
};

/** Example link setting: climate=3:precipitation:plain. The place is the globe's usual loc. */
export const CLIMATE_PARAM: Param<ClimateSelection> = {
  key: 'climate',
  parse(raw) {
    const [degrees, variable, pattern, extra] = raw.split(':');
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
    return { level, variable, agreement: pattern === 'agreement' };
  },
  format({ level, variable, agreement }) {
    if (level === DEFAULT_CLIMATE.level && variable === DEFAULT_CLIMATE.variable && agreement)
      return null;
    return `${String(level)}:${variable}:${agreement ? 'agreement' : 'plain'}`;
  },
};
