/**
 * The dwarf planets drawn as bodies you can go to (#1329): for now Pluto, with its moon Charon
 * (whose orbit is with the other moons', `moonOrbits.ts`). The other four the IAU names (Ceres,
 * Haumea, Makemake and Eris) are dots in the Asteroids and dwarf planets layer.
 *
 * Each orbit is a mean orbit on the ecliptic of J2000, the one the asteroids' file has for it
 * (fitted to JPL Horizons about the Solar System's centre of mass, 1600 to 2500), carried over
 * by the pipeline's `moon-orbits` command into `public/data/dwarf-planets.json`, so the body
 * sits on its dot in that layer. It is drawn about the Sun, never more than a hundredth of an AU
 * from that centre: under a minute of arc from so far.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_UNREAD, MEAN_ORBIT_ENTRIES, moonPosition, type MeanOrbit } from './moonOrbits';
import { column } from '../util/column';

export const DWARF_PLANETS = ['pluto'] as const;
export type DwarfPlanet = (typeof DWARF_PLANETS)[number];

const JulianDay = v.pipe(v.number(), v.minValue(0));

const DwarfOrbitSchema = v.strictObject({
  /** Its number in the asteroids' file, whose orbit this is. */
  number: v.pipe(v.string(), v.regex(/^\d+$/)),
  /** The years its orbit is fitted to (TT Julian Days). */
  fittedJdTT: v.pipe(
    v.tuple([column('from', JulianDay), column('to', JulianDay)]),
    v.check(([from, to]) => from < to, 'the years fitted run forwards'),
  ),
  ...MEAN_ORBIT_ENTRIES,
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const DwarfPlanetsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_UNREAD,
  source: v.pipe(v.string(), v.url()),
  epochJdTT: v.literal(2451545),
  dwarfPlanets: v.pipe(
    v.record(v.picklist(DWARF_PLANETS), DwarfOrbitSchema),
    v.check((all) => DWARF_PLANETS.every((name) => name in all), 'every dwarf planet'),
  ),
});

export type DwarfOrbit = v.InferOutput<typeof DwarfOrbitSchema>;
export type DwarfOrbits = Readonly<Record<DwarfPlanet, DwarfOrbit>>;

export async function loadDwarfPlanets(url: string, fetchJson: Fetch): Promise<DwarfOrbits> {
  const { dwarfPlanets } = await getJson(fetchJson, url, DwarfPlanetsSchema);
  return dwarfPlanets as DwarfOrbits;
}

/** Whether a body is one of the dwarf planets drawn. */
export function isDwarfPlanet(body: string): body is DwarfPlanet {
  return (DWARF_PLANETS as readonly string[]).includes(body);
}

/** Where a dwarf planet is at `jdTT`: km from the Sun's centre, ICRF axes. */
export function dwarfPosition(orbit: MeanOrbit, jdTT: number): readonly [number, number, number] {
  return moonPosition(orbit, jdTT);
}
