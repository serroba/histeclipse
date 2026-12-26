/**
 * Ocean oxygen (#531) on the feature contract (#380): the front (#220) of the layer that paints
 * where the sea has lost oxygen since 2004. A trend over its whole period, so it does not change
 * with the year shown. Its body loads the first time the layer is on over the years.
 */

import { lazyFeature } from '../lazyFeature';
import { NEEDS, oceanOxygenHere } from './here';

export const oceanOxygenFeature = lazyFeature({
  id: 'oceanOxygen',
  needs: NEEDS,
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.location],
  wanted: oceanOxygenHere,
  body: () => import('./body').then(({ mountOceanOxygen }) => mountOceanOxygen),
});
