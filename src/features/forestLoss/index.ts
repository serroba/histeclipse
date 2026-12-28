/**
 * Forest loss (#503), on the feature contract (#380): the front (#220) of where forest has been
 * lost since 2000, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { forestLossHere, NEEDS } from './here';

export const forestLossFeature = lazyFeature({
  id: 'forestLoss',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.forest,
    state.location,
  ],
  wanted: forestLossHere,
  body: () => import('./body').then(({ mountForestLoss }) => mountForestLoss),
});
