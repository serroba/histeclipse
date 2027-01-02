/**
 * Ice and snow (#529) on the feature contract (#380): the front (#220) of the layer that charts
 * the ice sheets, the glaciers, the sea ice, the snow and the permafrost beside the globe, and
 * marks on it where the glaciers and the frozen ground change. Its body loads the first time the
 * layer is on over the years.
 */

import { movesOverEarth } from '../../ui/told/onEarth';
import { lazyFeature } from '../lazyFeature';
import { frozenHere, NEEDS } from './here';

export const frozenFeature = lazyFeature({
  id: 'frozen',
  needs: NEEDS,
  picks: 'frozen',
  // While on, where the view is: a mark come near to is told of.
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    frozenHere(state) ? movesOverEarth(state) : null,
  ],
  wanted: frozenHere,
  body: () => import('./body').then(({ mountFrozen }) => mountFrozen),
});
