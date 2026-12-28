/**
 * Land water (#506), on the feature contract (#380): the front (#220) of how much water the land
 * holds, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { landWaterHere, NEEDS } from './here';

export const landWaterFeature = lazyFeature({
  id: 'landWater',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.landWater,
    state.location,
  ],
  wanted: landWaterHere,
  body: () => import('./body').then(({ mountLandWater }) => mountLandWater),
});
