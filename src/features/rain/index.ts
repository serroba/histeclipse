/**
 * Rain, drought and heat (#530) on the feature contract (#380): the front (#220) of the layer
 * that paints where rain, drought and the year's extreme days have changed, one map at a time,
 * and charts the years behind it. Its body loads the first time the layer is on over the years.
 */

import { lazyFeature } from '../lazyFeature';
import { NEEDS, rainHere } from './here';

export const rainFeature = lazyFeature({
  id: 'rain',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.rainMap,
    state.location,
  ],
  wanted: rainHere,
  body: () => import('./body').then(({ mountRain }) => mountRain),
});
