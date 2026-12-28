/**
 * How the Groundwater layer is shown (#2081): part of how things are shown (`display.ts`). In a
 * link, `groundwater=years`. Absent is `trend`.
 */

import { GROUNDWATER_VIEWS, type GroundwaterView } from '../../data/groundwaterViews';
import { choice, type Params } from '../slice';

export interface GroundwaterState {
  readonly groundwater: GroundwaterView;
}

export const GROUNDWATER_DEFAULTS: GroundwaterState = { groundwater: 'trend' };

export const GROUNDWATER_PARAMS: Params<GroundwaterState> = {
  groundwater: choice('groundwater', GROUNDWATER_VIEWS, GROUNDWATER_DEFAULTS.groundwater),
};
