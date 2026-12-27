/**
 * The maps Climate futures can put on the globe, as the bar offers them in one row (#2403):
 * which one is picked, and what picking another asks of the view.
 */

import type { ClimateSelection } from '../../state/slices/climate';

/** In the row's order. */
export const MAP_PICKS = ['warming', 'rain', 'coasts', 'hours'] as const;
export type MapPick = (typeof MAP_PICKS)[number];

export const MAP_NAMES: Readonly<Record<MapPick, string>> = {
  warming: 'Warming',
  rain: 'Rain',
  coasts: 'Coasts',
  hours: 'Work hours',
};

/** Whether a string from a control names one of the maps. */
export function isMapPick(value: string): value is MapPick {
  return (MAP_PICKS as readonly string[]).includes(value);
}

type Page = ClimateSelection['page'];

/** The pages that draw the field picked: the others have a map of their own, or none. */
const FIELD_PAGES: readonly Page[] = ['timeline', 'map', 'when'];

/**
 * The map picked, from what the panel shows: the hours heat takes while they are asked for on
 * the page that tells them, else the page's own, else the field's. None on a page with no map.
 */
export function mapPicked(
  { page, variable }: Pick<ClimateSelection, 'page' | 'variable'>,
  hours: boolean,
): MapPick | null {
  if (page === 'coasts') return 'coasts';
  if (!FIELD_PAGES.includes(page)) return null;
  if (hours && page === 'timeline') return 'hours';
  return variable === 'temperature' ? 'warming' : 'rain';
}

/**
 * What picking a map asks of the panel's view. A field keeps the page it is on where that page
 * draws fields; the hours are told on the year's page, where their row is.
 */
export function picking(pick: MapPick, page: Page): Partial<ClimateSelection> {
  if (pick === 'coasts') return { page: 'coasts' };
  if (pick === 'hours') return { page: 'timeline' };
  return {
    variable: pick === 'warming' ? 'temperature' : 'precipitation',
    page: FIELD_PAGES.includes(page) ? page : 'timeline',
  };
}
