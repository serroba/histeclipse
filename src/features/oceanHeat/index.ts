/**
 * Ocean heat (#589) on the feature contract (#380): the front (#220) of the layer that paints
 * where the ocean has gained heat and charts how much, year by year (#527). Its body loads the
 * first time the layer is on over the years.
 */

import { lazyFeature } from '../lazyFeature';
import { oceanHeatHere } from './here';

export const oceanHeatFeature = lazyFeature({
  id: 'oceanHeat',
  needs: [],
  watches: (state) => [state.layers, state.mode, state.ma, state.focus],
  wanted: oceanHeatHere,
  body: () => import('./body').then(({ mountOceanHeat }) => mountOceanHeat),
});
