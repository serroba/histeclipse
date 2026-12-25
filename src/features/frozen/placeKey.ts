/**
 * What the marks on the globe are (#529), said in the panel with the years each speaks for: a
 * record that has not started yet shows no mark, and its line is left out.
 *
 * Pure.
 */

import { boreholesIn, glacierYear, groundPeriod, type IcePlaces } from '../../data/icePlaces';
import { trendOf } from './placeCards';

export interface PlaceKey {
  /** The class of its swatch, after `ice-key-`. */
  readonly mark: string;
  readonly words: string;
}

export function placeKey(places: IcePlaces, year: number): PlaceKey[] {
  const glaciers = glacierYear(places, year);
  const period = groundPeriod(places, year);
  const years = `${String(places.boreholeYears[0])}–${String(places.boreholeYears.at(-1))}`;
  const count = (trend: string): string =>
    String(places.boreholes.filter((site) => trendOf(site) === trend).length);
  const keys = [
    glaciers !== null && {
      mark: 'disc',
      words: `Glaciers: ice lost from 2000 to ${String(glaciers)}, by region`,
    },
    boreholesIn(places, year) && {
      mark: 'dot is-warming',
      words: `Boreholes where frozen ground warmed, ${years} (${count('warming')})`,
    },
    boreholesIn(places, year) && {
      mark: 'dot is-cooling',
      words: `Boreholes where it cooled (${count('cooling')}); grey: no trend. Closer in, more show`,
    },
    period !== null && {
      mark: 'ground',
      words: `Permafrost, ${places.ground.periods[period]}: stronger where more of the ground has it`,
    },
  ].filter((each) => each !== false);
  return keys.length > 0
    ? keys
    : [{ mark: 'none', words: 'On the globe: glaciers from 2000, frozen ground from 2003.' }];
}
