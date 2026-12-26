/**
 * Dams (#2081), on the feature contract (#380): the front (#220) of the world's dams on the globe,
 * whose body loads the first time the layer is on. The room for water behind them all is drawn
 * under the years' slider (`features/years/damsStrip.ts`).
 */

import { lazyFeature } from '../lazyFeature';

export const damsFeature = lazyFeature({
  id: 'dams',
  needs: ['cards', 'timeline'],
  picks: 'dam',
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.location],
  wanted: (state) => state.layers.has('dams') && state.mode === 'globe' && state.ma === null,
  body: () => import('./body').then(({ mountDams }) => mountDams),
});
