/**
 * The one thing each of these layers lets a reader pick, gathered for `display.ts`, which they are
 * part of: what Carbon budget colours by, and the map that Rain, Fertiliser, Groundwater,
 * Ocean acidity and Land water paint.
 */

import type { Params } from '../slice';
import { ENERGY_DEFAULTS, ENERGY_PARAMS, type EnergyState } from './energy';
import { CARBON_DEFAULTS, CARBON_PARAMS, type CarbonState } from './carbon';
import { FARMLAND_DEFAULTS, FARMLAND_PARAMS, type FarmlandState } from './farmland';
import { FERTILISER_DEFAULTS, FERTILISER_PARAMS, type FertiliserState } from './fertiliser';
import { GROUNDWATER_DEFAULTS, GROUNDWATER_PARAMS, type GroundwaterState } from './groundwater';
import { FOREST_LOSS_DEFAULTS, FOREST_LOSS_PARAMS, type ForestLossState } from './forestLoss';
import { HAZE_DEFAULTS, HAZE_PARAMS, type HazeState } from './haze';
import { LAND_WATER_DEFAULTS, LAND_WATER_PARAMS, type LandWaterState } from './landWater';
import {
  OCEAN_ACIDITY_DEFAULTS,
  OCEAN_ACIDITY_PARAMS,
  type OceanAcidityState,
} from './oceanAcidity';
import { RAIN_DEFAULTS, RAIN_PARAMS, type RainState } from './rain';

export interface LayerChoices
  extends
    CarbonState,
    EnergyState,
    RainState,
    FertiliserState,
    GroundwaterState,
    OceanAcidityState,
    LandWaterState,
    HazeState,
    ForestLossState,
    FarmlandState {}

export const LAYER_CHOICE_DEFAULTS: LayerChoices = {
  ...CARBON_DEFAULTS,
  ...ENERGY_DEFAULTS,
  ...RAIN_DEFAULTS,
  ...FERTILISER_DEFAULTS,
  ...GROUNDWATER_DEFAULTS,
  ...OCEAN_ACIDITY_DEFAULTS,
  ...LAND_WATER_DEFAULTS,
  ...HAZE_DEFAULTS,
  ...FOREST_LOSS_DEFAULTS,
  ...FARMLAND_DEFAULTS,
};

export const LAYER_CHOICE_PARAMS: Params<LayerChoices> = {
  ...CARBON_PARAMS,
  ...ENERGY_PARAMS,
  ...RAIN_PARAMS,
  ...FERTILISER_PARAMS,
  ...GROUNDWATER_PARAMS,
  ...OCEAN_ACIDITY_PARAMS,
  ...LAND_WATER_PARAMS,
  ...HAZE_PARAMS,
  ...FOREST_LOSS_PARAMS,
  ...FARMLAND_PARAMS,
};
