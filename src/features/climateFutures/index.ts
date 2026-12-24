/** Climate projections use the modern globe but have their own warming-level control. */
import { atPlanetScale, type ViewState } from '../../state/viewState';
import { isAhead, PRESENT_YEAR } from '../../time/present';
import { lazyFeature } from '../lazyFeature';

/** The first year of the first measured map, 1851–1855: before it nothing is measured here. */
const RECORD_FROM = 1851;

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

/**
 * Whether Temperature colours the globe over the years (#2181): from the first measured map, at
 * the bar's year. Climate futures' own panel keeps the globe while it shows.
 */
export function temperatureYears(state: ViewState): boolean {
  return (
    state.layers.has('temperature') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth' &&
    state.time.date.year >= RECORD_FROM &&
    !showingFutures(state)
  );
}

/** Past today, where nothing is measured: the globe follows the bar's path. */
export function temperatureAhead(state: ViewState, present = PRESENT_YEAR): boolean {
  return temperatureYears(state) && isAhead(state.time.date.year, present);
}

export const climateFuturesFeature = lazyFeature({
  id: 'futures',
  needs: ['evenLight'],
  wanted: (state) => showingFutures(state) || temperatureYears(state),
  watches: (state) => [
    ...(showingFutures(state) ? [state.climate, state.location ?? state.camera.target] : []),
    // The path picked is no change of moment: the map follows it when another is.
    ...(temperatureYears(state) ? [state.climate.scenario] : []),
  ],
  body: () => import('./body').then(({ mountFutures }) => mountFutures),
});
