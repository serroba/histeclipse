/**
 * The dwarf planets drawn (#1329): their names, sizes, colours, maps, and how they turn. For now
 * Pluto, which New Horizons flew past in July 2015.
 */

import type { DwarfPlanet } from '../astro/dwarfPlanets';
import { axesFrom, LIGHT_DAYS_PER_KM } from './planetTurn';
import { EARTH_RADIUS_KM } from './spaceFrame';

export const DWARF_NAMES: Readonly<Record<DwarfPlanet, string>> = { pluto: 'Pluto' };

/** Mean radius, km: New Horizons' (Nimmo et al. 2017), 1,188.3 ± 1.6 km. */
export const DWARF_RADIUS_KM: Readonly<Record<DwarfPlanet, number>> = { pluto: 1188.3 };

/** Its colour until its map arrives: Pluto's tans and reddish browns, averaged. */
export const DWARF_COLOURS: Readonly<Record<DwarfPlanet, string>> = { pluto: '#b9a08a' };

/** A dwarf planet's radius, Earth radii: the scene's unit. */
export function dwarfRadius(dwarf: DwarfPlanet): number {
  return DWARF_RADIUS_KM[dwarf] / EARTH_RADIUS_KM;
}

/**
 * How each turns, from the IAU's report (Archinal et al. 2018): its north pole (J2000 right
 * ascension and declination) and its prime meridian's angle W at J2000 and its rate, degrees a
 * day. Pluto's north is the pole it turns anticlockwise about, 6 days 9 hours a turn, the same
 * time Charon takes to go round it: its 0° of longitude is the one under Charon.
 */
const ROTATION: Readonly<
  Record<DwarfPlanet, { ra: number; dec: number; w0: number; rate: number }>
> = {
  pluto: { ra: 132.993, dec: -6.163, w0: 302.695, rate: 56.3625225 },
};

type Unit = readonly [number, number, number];

/**
 * A dwarf planet's axes in J2000 equatorial coordinates at `jdTT`, as it was when the light now
 * seen left it from `distanceKm` away (Pluto, some 4½ hours: 10° of its turning).
 */
export function dwarfAxes(
  dwarf: DwarfPlanet,
  jdTT: number,
  distanceKm = 0,
): { readonly pole: Unit; readonly prime: Unit; readonly east: Unit } {
  const { ra, dec, w0, rate } = ROTATION[dwarf];
  const r = Math.PI / 180;
  const pole: Unit = [
    Math.cos(dec * r) * Math.cos(ra * r),
    Math.cos(dec * r) * Math.sin(ra * r),
    Math.sin(dec * r),
  ];
  const days = jdTT - 2_451_545 - distanceKm * LIGHT_DAYS_PER_KM;
  return axesFrom(pole, (((w0 + rate * days) % 360) + 360) % 360);
}

/** A dwarf planet's mission map: the size shown, sharper ones close up, and its credit. */
export interface DwarfMap {
  readonly map: string;
  /** Close up, for phones and screens whose graphics hold no larger. */
  readonly sharp: string;
  /** Close up, for screens whose graphics hold it and are not a phone's, as Earth's (#258). */
  readonly large: string;
  readonly caption: string;
}

/**
 * New Horizons' mosaic of Pluto, 24,888 pixels wide at 300 m a pixel: shown at 2048, then close
 * up 4096, or 8192 where the graphics allow, the sharpest a browser holds as one picture.
 */
export const DWARF_MAPS: Readonly<Record<DwarfPlanet, DwarfMap>> = {
  pluto: {
    map: 'textures/dwarfs/pluto-2048.jpg',
    sharp: 'textures/dwarfs/pluto-4096.jpg',
    large: 'textures/dwarfs/pluto-8192.jpg',
    caption:
      'Pictured: New Horizons’ images as it flew past (14 July 2015), mosaicked by the mission (Schenk and others, 2018), in grey. Sharp on the side it passed, down to a few hundred metres; a blur on the far side, seen days earlier from far off; black in the south, then in a winter night decades long, never seen. NASA/JHUAPL/SwRI/LPI, via USGS.',
  },
};
