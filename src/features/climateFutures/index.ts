/** Climate projections use the modern globe but have their own warming-level control. */
import { showingFutures } from '../../state/warmingShown';
import { lazyFeature } from '../lazyFeature';

export const climateFuturesFeature = lazyFeature({
  id: 'futures',
  needs: ['evenLight'],
  wanted: showingFutures,
  watches: (state) =>
    showingFutures(state) ? [state.climate, state.location ?? state.camera.target] : [],
  body: () => import('./body').then(({ mountFutures }) => mountFutures),
});
