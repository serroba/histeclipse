/** Climate futures (#2182): the evidence for the place, at the bar's year on the path picked. */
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

/** Whether Climate futures has the globe: its panel open, on a year past today (#2182). */
export function projecting(state: ViewState, present = PRESENT_YEAR): boolean {
  return showingFutures(state) && isAhead(state.time.date.year, present);
}

/**
 * Whether the globe shows temperature by the bar's year (#2181): from the first measured map,
 * with Temperature on, or with Climate futures in a measured year, where it has no path to show.
 */
export function temperatureYears(state: ViewState): boolean {
  return (
    (state.layers.has('temperature') || showingFutures(state)) &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth' &&
    state.time.date.year >= RECORD_FROM &&
    !projecting(state)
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
