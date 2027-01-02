/**
 * Ancient mining (#2079), on the feature contract (#380): the front (#220) of the Roman mines on
 * the globe, whose body loads the first time the layer is on. The lead they left in Greenland's
 * ice is drawn under the years' slider (`features/years/leadStrip.ts`).
 */

import type { ViewState } from '../../state/viewState';
import { movesOverEarth } from '../../ui/told/onEarth';
import { lazyFeature } from '../lazyFeature';

const wanted = (state: ViewState): boolean =>
  state.layers.has('ancientMining') && state.mode === 'globe' && state.ma === null;

export const ancientMiningFeature = lazyFeature({
  id: 'ancientMining',
  needs: ['cards', 'camera', 'timeline'],
  picks: 'mine',
  // While on, where the view is: a mine come near to is told of.
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.location,
    wanted(state) ? movesOverEarth(state) : null,
  ],
  wanted,
  body: () => import('./body').then(({ mountAncientMining }) => mountAncientMining),
});
