/**
 * Fertiliser (#2081, #508), on the feature contract (#380): the front (#220) of the nitrogen and
 * the phosphorus spread on the world's fields, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { fertiliserHere, NEEDS } from './here';

export const fertiliserFeature = lazyFeature({
  id: 'fertiliser',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.nutrient,
    state.location,
  ],
  wanted: fertiliserHere,
  body: () => import('./body').then(({ mountFertiliser }) => mountFertiliser),
});
