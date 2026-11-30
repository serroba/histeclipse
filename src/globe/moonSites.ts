/**
 * Places on the Moon's ground to stand and watch Earth (#1465). Earth stands on the horizon only
 * near the edge of the near side, and rises and sets there as the Moon nods.
 *
 * Mare Smythii lies on the east limb. Standing near its middle (the IAU puts its centre at
 * 1.3° S, 87.5° E), Earth's centre is some 2° up on average, and the libration carries it up to
 * 8° higher and lower over a month: it rises and sets. The ground there is a flat sea of lava,
 * 3,765 m below the Moon's mean radius, as LOLA's heights give it at the place (the tile
 * `moon-relief-tiles/6/95/32`, its four nearest cells blended as the ground is drawn); low
 * ridges some 11 to 14 km to the west, toward Earth, lift the horizon there by under a degree.
 */

import type { MoonStand } from '../state/slices/display';

export interface MoonSite {
  /** Its name, as the IAU gives it. */
  readonly name: string;
  /** Selenographic latitude and east longitude, degrees. */
  readonly latitude: number;
  readonly longitude: number;
  /** The ground's height there, metres from the Moon's mean radius (1,737.4 km). */
  readonly groundMetres: number;
  /** What is said of standing there, beside the view. */
  readonly about: string;
}

export const MOON_SITES: Readonly<Record<Exclude<MoonStand, 'orbit'>, MoonSite>> = {
  smythii: {
    name: 'Mare Smythii',
    latitude: -1.5,
    longitude: 88,
    groundMetres: -3765,
    about:
      'Standing in Mare Smythii, a sea of lava on the edge of the side that faces Earth (1.5° S, 88° E). Earth hangs low in the west; as the Moon nods over the month it climbs, sinks below the horizon and rises again.',
  },
};

/** The Moon's mean radius, km (LOLA's heights are measured from it). */
export const MOON_RADIUS_KM = 1737.4;

/** How high a standing person's eyes are, metres. */
export const EYE_METRES = 1.7;
