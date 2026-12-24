/**
 * When the change since 1850–1900 has the globe: Climate futures by the level its panel shows,
 * and the Temperature layer by the year on the bar (#2181). Kept here, as the two are features
 * of their own and only one of them paints the globe.
 */

import { MAPS_END_YEAR } from '../data/measuredWarming';
import { atPlanetScale, type ViewState } from './viewState';

/** The whole Earth over the years, seen from space, with nothing else picked to look at. */
function plainEarth(state: ViewState): boolean {
  return (
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth' &&
    state.view === 'free' &&
    state.on === null &&
    state.selection === null &&
    !atPlanetScale(state)
  );
}

export function showingFutures(state: ViewState): boolean {
  return state.layers.has('futures') && plainEarth(state);
}

/** Whether Temperature colours the globe by the year: from 1850, unless Climate futures has it. */
export function showingYearsWarming(state: ViewState): boolean {
  return (
    state.layers.has('temperature') &&
    !state.layers.has('futures') &&
    state.time.date.year >= MAPS_END_YEAR &&
    plainEarth(state)
  );
}
