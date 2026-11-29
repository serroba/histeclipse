/**
 * What is known of each dwarf planet drawn as a body (#1329), for the bar when it is in view:
 * who found it and when, and what it is known for. Every claim comes from the public record
 * (NASA, the IAU, and the papers behind New Horizons' findings).
 */

import type { DwarfOrbit, DwarfPlanet } from '../astro/dwarfPlanets';
import { DWARF_NAMES, DWARF_RADIUS_KM } from '../globe/dwarfLook';
import type { MoonFacts } from './moonFacts';

export const DWARF_FACTS: Readonly<Record<DwarfPlanet, MoonFacts>> = {
  pluto: {
    found: 'Clyde Tombaugh, February 1930, at Lowell Observatory',
    about:
      'Counted the ninth planet until 2006, when the International Astronomical Union classed it a dwarf planet: it has not cleared its orbit of other bodies, being one of many in the Kuiper belt. Its stretched, tilted orbit brings it nearer the Sun than Neptune for twenty years of its 248 (last from 1979 to 1999), yet the two never meet: Pluto goes round twice for Neptune’s three times. New Horizons flew past on 14 July 2015 and found a world still at work: a bright heart-shaped region whose western half, Sputnik Planitia, is a plain of nitrogen ice a thousand kilometres wide, churning slowly, with no crater found on it; mountains of water ice 3 to 5 km high; and a thin, hazy blue atmosphere of nitrogen. It and Charon each keep one face to the other.',
    sources: ['nasaPluto', 'stern2015', 'moore2016', 'iau2006Planet'],
  },
};

const AU_KM = 149_597_870.7;

/**
 * The bar's line for a dwarf planet: its size, its year, how far out it goes round, and how far
 * it is: "A dwarf planet · 2,377 km across · goes round the Sun every 248 years, 39.5 AU out on
 * average · 31.90 AU from Earth".
 */
export function dwarfLine(dwarf: DwarfPlanet, orbit: DwarfOrbit, fromEarthKm: number): string {
  const across = Math.round(2 * DWARF_RADIUS_KM[dwarf]).toLocaleString('en');
  const years = Math.round(360 / orbit.longitude[1] / 365.25);
  return [
    'A dwarf planet',
    `${across} km across`,
    `goes round the Sun every ${String(years)} years, ${(orbit.axisKm / AU_KM).toFixed(1)} AU out on average`,
    `${(fromEarthKm / AU_KM).toFixed(2)} AU from Earth`,
  ].join(' · ');
}

/** What the bar says of a dwarf planet's story: "Pluto was found by …". */
export function dwarfAbout(dwarf: DwarfPlanet): string {
  const { found, about } = DWARF_FACTS[dwarf];
  return `${DWARF_NAMES[dwarf]} was found by ${found}. ${about}`;
}
