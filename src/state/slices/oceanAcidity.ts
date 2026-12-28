/**
 * What the Ocean acidity layer maps (#504): part of how things are shown (`display.ts`). In a
 * link, `acidity=ph`. Absent is `change`.
 */

import { ACIDITY_MAPS, type AcidityMap } from '../../data/acidityMaps';
import { choice, type Params } from '../slice';

export interface OceanAcidityState {
  readonly acidity: AcidityMap;
}

export const OCEAN_ACIDITY_DEFAULTS: OceanAcidityState = { acidity: 'change' };

export const OCEAN_ACIDITY_PARAMS: Params<OceanAcidityState> = {
  acidity: choice('acidity', ACIDITY_MAPS, OCEAN_ACIDITY_DEFAULTS.acidity),
};
