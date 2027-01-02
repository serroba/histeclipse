/**
 * Dams (#2081), on the feature contract (#380): the front (#220) of the world's dams on the globe,
 * whose body loads the first time the layer is on. The room for water behind them all is drawn
 * under the years' slider (`features/years/damsStrip.ts`).
 */

import type { ViewState } from '../../state/viewState';
import { movesOverEarth } from '../../ui/told/onEarth';
import { lazyFeature } from '../lazyFeature';

const wanted = (state: ViewState): boolean =>
  state.layers.has('dams') && state.mode === 'globe' && state.ma === null;

export const damsFeature = lazyFeature({
  id: 'dams',
  needs: ['cards', 'camera', 'timeline'],
  picks: 'dam',
  // While on, where the view is: a dam come near to is told of.
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.location,
    wanted(state) ? movesOverEarth(state) : null,
  ],
  wanted,
  body: () => import('./body').then(({ mountDams }) => mountDams),
});
