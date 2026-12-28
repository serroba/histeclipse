/**
 * How the Land water layer is shown (#506): part of how things are shown (`display.ts`). In a
 * link, `landWater=years`. Absent is `trend`.
 */

import { LAND_WATER_VIEWS, type LandWaterView } from '../../data/landWaterViews';
import { choice, type Params } from '../slice';

export interface LandWaterState {
  readonly landWater: LandWaterView;
}

export const LAND_WATER_DEFAULTS: LandWaterState = { landWater: 'trend' };

export const LAND_WATER_PARAMS: Params<LandWaterState> = {
  landWater: choice('landWater', LAND_WATER_VIEWS, LAND_WATER_DEFAULTS.landWater),
};
