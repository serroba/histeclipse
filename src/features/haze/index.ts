/**
 * Haze and dust (#507), on the feature contract (#380): the front (#220) of how hazy the air is,
 * whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { hazeHere, NEEDS } from './here';

export const hazeFeature = lazyFeature({
  id: 'haze',
  needs: NEEDS,
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.haze, state.location],
  wanted: hazeHere,
  body: () => import('./body').then(({ mountHaze }) => mountHaze),
});
