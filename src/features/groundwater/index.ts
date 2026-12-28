/**
 * Groundwater (#2081), on the feature contract (#380): the front (#220) of where the water under
 * the ground drops or rises, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { groundwaterHere, NEEDS } from './here';

export const groundwaterFeature = lazyFeature({
  id: 'groundwater',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.groundwater,
    state.location,
  ],
  wanted: groundwaterHere,
  body: () => import('./body').then(({ mountGroundwater }) => mountGroundwater),
});
