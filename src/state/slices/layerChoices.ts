/**
 * The one thing each of these layers lets a reader pick, gathered for `display.ts`, which they are
 * part of: what Carbon budget colours by, and the map that Rain, Fertiliser and Groundwater paint.
 */

import type { Params } from '../slice';
import { CARBON_DEFAULTS, CARBON_PARAMS, type CarbonState } from './carbon';
import { FERTILISER_DEFAULTS, FERTILISER_PARAMS, type FertiliserState } from './fertiliser';
import { GROUNDWATER_DEFAULTS, GROUNDWATER_PARAMS, type GroundwaterState } from './groundwater';
import { RAIN_DEFAULTS, RAIN_PARAMS, type RainState } from './rain';

export interface LayerChoices extends CarbonState, RainState, FertiliserState, GroundwaterState {}

export const LAYER_CHOICE_DEFAULTS: LayerChoices = {
  ...CARBON_DEFAULTS,
  ...RAIN_DEFAULTS,
  ...FERTILISER_DEFAULTS,
  ...GROUNDWATER_DEFAULTS,
};

export const LAYER_CHOICE_PARAMS: Params<LayerChoices> = {
  ...CARBON_PARAMS,
  ...RAIN_PARAMS,
  ...FERTILISER_PARAMS,
  ...GROUNDWATER_PARAMS,
};
