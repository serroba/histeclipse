/**
 * Ice and snow (#529) on the feature contract (#380): the front (#220) of the layer that charts
 * the ice sheets, the glaciers, the sea ice, the snow and the permafrost beside the globe. Its
 * body loads the first time the layer is on over the years.
 */

import { lazyFeature } from '../lazyFeature';
import { frozenHere } from './here';

export const frozenFeature = lazyFeature({
  id: 'frozen',
  needs: [],
  watches: (state) => [state.layers, state.mode, state.ma, state.focus],
  wanted: frozenHere,
  body: () => import('./body').then(({ mountFrozen }) => mountFrozen),
});
