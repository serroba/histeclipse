/**
 * Ocean acidity (#504), on the feature contract (#380): the front (#220) of how acid the sea's
 * surface is, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';
import { NEEDS, oceanAcidityHere } from './here';

export const oceanAcidityFeature = lazyFeature({
  id: 'oceanAcidity',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.acidity,
    state.location,
  ],
  wanted: oceanAcidityHere,
  body: () => import('./body').then(({ mountOceanAcidity }) => mountOceanAcidity),
});
