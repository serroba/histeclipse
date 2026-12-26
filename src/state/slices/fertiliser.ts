/**
 * Which plant food the Fertiliser layer maps (#2081): part of how things are shown
 * (`display.ts`). In a link, `nutrient=phosphorus`. Absent is `nitrogen`.
 */

import { NUTRIENTS, type Nutrient } from '../../data/nutrients';
import { choice, type Params } from '../slice';

export interface FertiliserState {
  readonly nutrient: Nutrient;
}

export const FERTILISER_DEFAULTS: FertiliserState = { nutrient: 'nitrogen' };

export const FERTILISER_PARAMS: Params<FertiliserState> = {
  nutrient: choice('nutrient', NUTRIENTS, FERTILISER_DEFAULTS.nutrient),
};
