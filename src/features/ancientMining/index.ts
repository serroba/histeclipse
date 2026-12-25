/**
 * Ancient mining (#2079), on the feature contract (#380): the front (#220) of the Roman mines on
 * the globe, whose body loads the first time the layer is on. The lead they left in Greenland's
 * ice is drawn under the years' slider (`features/years/leadStrip.ts`).
 */

import { lazyFeature } from '../lazyFeature';

export const ancientMiningFeature = lazyFeature({
  id: 'ancientMining',
  needs: ['cards', 'timeline'],
  picks: 'mine',
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.location],
  wanted: (state) =>
    state.layers.has('ancientMining') && state.mode === 'globe' && state.ma === null,
  body: () => import('./body').then(({ mountAncientMining }) => mountAncientMining),
});
