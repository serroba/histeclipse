/**
 * What the Carbon budget colours the countries by (#535): part of how things are shown
 * (`display.ts`). In a link, `carbon=warming` is the warming each has caused since 1850. Absent is
 * `emitted`, the CO₂ each emitted in the year shown.
 */

import { CARBON_MEASURES, type CarbonMeasure } from '../../data/carbonMeasures';
import { choice, type Params } from '../slice';

export interface CarbonState {
  readonly carbonBy: CarbonMeasure;
}

export const CARBON_DEFAULTS: CarbonState = { carbonBy: 'emitted' };

export const CARBON_PARAMS: Params<CarbonState> = {
  carbonBy: choice('carbon', CARBON_MEASURES, CARBON_DEFAULTS.carbonBy),
};
