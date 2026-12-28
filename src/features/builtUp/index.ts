/**
 * Built-up land (#2349), on the feature contract (#380): the front (#220) of the ground built or
 * paved over since 1985, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { builtUpHere, NEEDS } from './here';

export const builtUpFeature = lazyFeature({
  id: 'builtUp',
  needs: NEEDS,
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.location],
  wanted: builtUpHere,
  body: () => import('./body').then(({ mountBuiltUp }) => mountBuiltUp),
});
