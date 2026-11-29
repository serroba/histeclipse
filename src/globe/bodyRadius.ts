/**
 * The radius of each body the camera can centre on, in Earth radii: the unit the scene draws
 * in, and the unit of a camera's distance once multiplied out.
 */

import type { Body } from '../state/viewState';
import { MOONS, type MoonName } from '../astro/moonOrbits';
import { DWARF_PLANETS, type DwarfPlanet } from '../astro/dwarfPlanets';
import { ALL_PLANETS, type AnyPlanet } from '../astro/planets';
import { DWARF_NAMES, dwarfRadius } from './dwarfLook';
import { moonRadius } from './moonLook';
import { PLANET_NAMES, planetRadius } from './planetLook';

const MOON_NAMES_LIST: readonly MoonName[] = Object.values(MOONS).flat();
import { MOON_RADIUS_EARTH_RADII, SUN_RADIUS_EARTH_RADII } from './spaceFrame';

export const BODY_RADIUS: Readonly<Record<Body, number>> = {
  earth: 1,
  moon: MOON_RADIUS_EARTH_RADII,
  sun: SUN_RADIUS_EARTH_RADII,
  mercury: planetRadius('mercury'),
  venus: planetRadius('venus'),
  mars: planetRadius('mars'),
  jupiter: planetRadius('jupiter'),
  saturn: planetRadius('saturn'),
  uranus: planetRadius('uranus'),
  neptune: planetRadius('neptune'),
  pluto: dwarfRadius('pluto'),
  ...(Object.fromEntries(MOON_NAMES_LIST.map((moon) => [moon, moonRadius(moon)])) as Record<
    MoonName,
    number
  >),
};

/** The far bodies marked in space by name: the planets, then the dwarf planets (#1329). */
export const FAR_MARKED: readonly {
  readonly body: AnyPlanet | DwarfPlanet;
  readonly name: string;
  readonly radius: number;
}[] = [
  ...ALL_PLANETS.map((planet) => ({
    body: planet,
    name: PLANET_NAMES[planet],
    radius: planetRadius(planet),
  })),
  ...DWARF_PLANETS.map((dwarf) => ({
    body: dwarf,
    name: DWARF_NAMES[dwarf],
    radius: dwarfRadius(dwarf),
  })),
];
