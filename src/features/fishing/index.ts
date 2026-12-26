/**
 * Fishing (#2081), on the feature contract (#380): the front (#220) of the wild fish landed from
 * each part of the sea, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { fishingHere, NEEDS } from './here';

export const fishingFeature = lazyFeature({
  id: 'fishing',
  needs: NEEDS,
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.location],
  wanted: fishingHere,
  body: () => import('./body').then(({ mountFishing }) => mountFishing),
});
