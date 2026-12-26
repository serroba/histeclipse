/**
 * The years ahead (#2182): Climate futures has no clock of its own, so opening it in a
 * measured year takes the bar on to 2050, on the industrial era's bar, which runs to 2100. The
 * bar offers both steps by name (#2286): on to 2050, and then what the year could bring.
 */

import { isAhead, LAST_YEAR, onPaths, PRESENT_YEAR } from '../time/present';
import { astronomicalYear } from '../time/year';
import { moveToYear } from '../time/yearInput';
import { presetWindow } from './timeAxis';
import { layerTurned, type ViewState } from './viewState';

/** Where the years ahead are met first: mid-century, by when the paths have come apart. */
export const FIRST_AHEAD = 2050;

/** The view moved to `year` on the bar, which shows the industrial era where it had no window. */
export function atYearAhead(state: ViewState, year = FIRST_AHEAD): ViewState {
  const { yearsWindow } = state;
  const held = yearsWindow !== null && year >= yearsWindow.first && year <= yearsWindow.last;
  return {
    ...state,
    ma: null,
    selection: null,
    time: moveToYear(state.time, astronomicalYear(year)),
    yearsWindow: held ? yearsWindow : presetWindow('industrial', LAST_YEAR),
  };
}

/** The view as it is in the years ahead, or moved to them from the past or from deep time. */
export function inYearsAhead(state: ViewState): ViewState {
  return state.ma === null && isAhead(state.time.date.year) ? state : atYearAhead(state);
}

/**
 * Climate futures open beside the globe (#2286), at a year the paths cover: the bar's, or 2050.
 * It has the globe to itself, so an eclipse picked or a craft followed is let go.
 */
export function futuresOpened(state: ViewState): ViewState {
  const ahead = state.ma === null && onPaths(state.time.date.year) ? state : atYearAhead(state);
  return layerTurned({ ...ahead, selection: null, on: null, view: 'free' }, 'futures', true);
}

/**
 * A link's moment dropped where it lies past `last`, so that it opens today: a destination that
 * has nothing in the years ahead, followed from Climate futures.
 */
export function backFromAhead(params: URLSearchParams, last = PRESENT_YEAR): void {
  if (Number.parseInt(params.get('t') ?? '', 10) > last)
    for (const key of ['t', 'cal', 'yw']) params.delete(key);
}
