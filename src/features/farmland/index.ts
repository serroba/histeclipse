/**
 * Farmland (#503), on the feature contract (#380): the front (#220) of how much of the land was
 * cropped and grazed since 10,000 BCE, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { farmlandHere, NEEDS } from './here';

export const farmlandFeature = lazyFeature({
  id: 'farmland',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.farmland,
    state.location,
  ],
  wanted: farmlandHere,
  body: () => import('./body').then(({ mountFarmland }) => mountFarmland),
});
