/** Climate projections use the modern globe but have their own warming-level control. */
import { atPlanetScale, type ViewState } from '../../state/viewState';
import { lazyFeature } from '../lazyFeature';

export function showingFutures(state: ViewState): boolean {
  return (
    state.layers.has('futures') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth' &&
    state.view === 'free' &&
    state.on === null &&
    state.selection === null &&
    !atPlanetScale(state)
  );
}

export const climateFuturesFeature = lazyFeature({
  id: 'futures',
  needs: ['evenLight'],
  wanted: showingFutures,
  watches: (state) =>
    showingFutures(state) ? [state.climate, state.location ?? state.camera.target] : [],
  body: () => import('./body').then(({ mountFutures }) => mountFutures),
});
