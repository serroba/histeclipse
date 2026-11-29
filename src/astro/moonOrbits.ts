/**
 * The planets' moons going round them (#335): Phobos and Deimos, the four Galilean moons,
 * Saturn's eight largest, Uranus's five, Neptune's Triton, Proteus and Nereid, and Pluto's Charon (#1329). Each orbit is a mean orbit whose angles
 * turn at steady rates, fitted by the pipeline's `moon-orbits` command to JPL's ephemerides
 * (Horizons) from 1750 to 2200, Neptune's from 1800 (`public/data/moon-orbits.json`); a moon held in resonance
 * (Mimas with Tethys, Hyperion with Titan) also swings to and fro along its orbit, as up to two
 * sine terms on its mean longitude. Within those years every moon is within a degree of JPL's
 * place but Hyperion, within five, and Nereid, on its stretched ellipse the Sun pulls about,
 * within four (`moonOrbits.test.ts`). Outside them it is
 * carried on at the same rates, which says where a moon was only roughly: a moon's place along
 * its orbit centuries away is unknown to a turn for Phobos, which is spiralling in.
 *
 * Charon goes round Pluto (a dwarf planet, `dwarfPlanets.ts`), about Pluto's own centre, though
 * the pair really turn about a point between them, 2,100 km from Pluto's centre.
 *
 * Uranus's moons go round the way it spins, and Triton goes round backwards: each orbit's pole
 * is the one it goes anticlockwise about, so every tilt is under 90° (Triton's 23°).
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';

export const MOONS = {
  mars: ['phobos', 'deimos'],
  jupiter: ['io', 'europa', 'ganymede', 'callisto'],
  saturn: ['mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'hyperion', 'iapetus'],
  uranus: ['miranda', 'ariel', 'umbriel', 'titania', 'oberon'],
  neptune: ['proteus', 'triton', 'nereid'],
  // Pluto's, a dwarf planet (#1329, `dwarfPlanets.ts`).
  pluto: ['charon'],
} as const;

export type MoonPlanet = keyof typeof MOONS;
export type MoonName = (typeof MOONS)[MoonPlanet][number];

const Angle = v.pipe(v.number(), v.minValue(0), v.maxValue(360));

/**
 * The header the file opens with (#1318), which nothing here reads. `data/header.ts` holds its
 * shape and `sources/dataHeaders.test.ts` holds the served file to it; they are named here, not
 * taken from there, because `astro` and `data` would then import each other.
 */
export const HEADER_UNREAD = {
  sources: v.optional(v.array(v.string())),
  credit: v.optional(v.string()),
  licence: v.optional(v.string()),
  accessed: v.optional(v.string()),
  changes: v.optional(v.string()),
} as const;

/** A mean orbit's elements, as the pipeline writes them, for moons and asteroids alike. */
export const MEAN_ORBIT_ENTRIES = {
  axisKm: v.pipe(v.number(), v.minValue(1)),
  /** An ellipse's: the moons' are near 0, Sedna's 0.85. */
  eccentricity: v.pipe(v.number(), v.minValue(0), v.maxValue(0.95)),
  inclination: v.pipe(v.number(), v.minValue(0), v.maxValue(90)),
  /** Mean longitude at J2000, degrees; its motion a day; half its gain a day squared. */
  longitude: v.tuple([
    column('atJ2000', Angle),
    column('perDay', v.number()),
    column('halfPerDaySquared', v.number()),
  ]),
  /** Swings of the mean longitude: period (days), and the sine's and cosine's amplitudes. */
  swings: v.array(
    v.tuple([
      column('periodDays', v.pipe(v.number(), v.minValue(1))),
      column('sine', v.number()),
      column('cosine', v.number()),
    ]),
  ),
  /** Longitude of pericentre and of the node at J2000, and their motion a day. */
  pericentre: v.tuple([column('atJ2000', Angle), column('perDay', v.number())]),
  node: v.tuple([column('atJ2000', Angle), column('perDay', v.number())]),
  /** The Laplace plane's pole: right ascension and declination, ICRF. */
  pole: v.tuple([
    column('rightAscension', Angle),
    column('declination', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
  ]),
};

const OrbitSchema = v.strictObject({
  planet: v.picklist(['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']),
  ...MEAN_ORBIT_ENTRIES,
});

const MOON_NAMES = Object.values(MOONS).flat();

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const OrbitsSchema = v.strictObject({
  schemaVersion: v.literal(2),
  ...HEADER_UNREAD,
  source: v.pipe(v.string(), v.url()),
  epochJdTT: v.literal(2451545),
  moons: v.pipe(
    v.record(v.picklist(MOON_NAMES), OrbitSchema),
    v.check((moons) => MOON_NAMES.every((name) => name in moons), 'every moon'),
  ),
});

export type MoonOrbit = v.InferOutput<typeof OrbitSchema>;
/** A mean orbit about whatever body it goes round: a moon's, or an asteroid's about the Sun. */
export type MeanOrbit = Omit<MoonOrbit, 'planet'>;
export type MoonOrbits = Readonly<Record<MoonName, MoonOrbit>>;

export async function loadMoonOrbits(url: string, fetchJson: Fetch): Promise<MoonOrbits> {
  const { moons } = await getJson(fetchJson, url, OrbitsSchema);
  return moons as MoonOrbits;
}

const J2000 = 2451545;
const RADIANS = Math.PI / 180;

/**
 * Where a moon is at `jdTT`: km from its planet's centre, in ICRF axes. Its mean orbit's angles
 * are carried to the moment, and Kepler's equation solved for where along the ellipse it is.
 */
export function moonPosition(orbit: MeanOrbit, jdTT: number): readonly [number, number, number] {
  const t = jdTT - J2000;
  const [l0, n, half] = orbit.longitude;
  const swing = orbit.swings.reduce(
    (sum, [period, a, b]) =>
      sum + a * Math.sin((2 * Math.PI * t) / period) + b * Math.cos((2 * Math.PI * t) / period),
    0,
  );
  const lambda = (l0 + n * t + half * t * t + swing) * RADIANS;
  const peri = (orbit.pericentre[0] + orbit.pericentre[1] * t) * RADIANS;
  const node = (orbit.node[0] + orbit.node[1] * t) * RADIANS;
  const e = orbit.eccentricity;
  const anomaly = eccentricAnomaly(lambda - peri, e);
  const distance = orbit.axisKm * (1 - e * Math.cos(anomaly));
  const f =
    2 *
    Math.atan2(Math.sqrt(1 + e) * Math.sin(anomaly / 2), Math.sqrt(1 - e) * Math.cos(anomaly / 2));
  const u = peri - node + f;
  const i = orbit.inclination * RADIANS;
  // On the Laplace plane, x towards its node on the ICRF equator.
  const px = distance * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(i));
  const py = distance * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(i));
  const pz = distance * Math.sin(u) * Math.sin(i);
  const [x, y, z] = laplaceFrame(orbit.pole);
  return [
    px * x[0] + py * y[0] + pz * z[0],
    px * x[1] + py * y[1] + pz * z[1],
    px * x[2] + py * y[2] + pz * z[2],
  ];
}

/**
 * Kepler's equation E − e sin E = M solved for E, radians. M is brought within half a turn of 0
 * and Newton's steps started from M + e sin M, which settles for any ellipse drawn here, the
 * most stretched (Sedna's, e = 0.85) included; started from M itself, a stretched orbit's first
 * step near its pericentre overshoots.
 */
export function eccentricAnomaly(meanAnomaly: number, e: number): number {
  const turn = 2 * Math.PI;
  const mean = meanAnomaly - turn * Math.round(meanAnomaly / turn);
  let anomaly = mean + e * Math.sin(mean);
  for (let pass = 0; pass < 30; pass += 1) {
    const step = (anomaly - e * Math.sin(anomaly) - mean) / (1 - e * Math.cos(anomaly));
    anomaly -= step;
    if (Math.abs(step) < 1e-13) break;
  }
  return anomaly;
}

type Axis = readonly [number, number, number];

/** Axes on a Laplace plane: x to its ascending node on the ICRF equator, z to its pole. */
function laplaceFrame([ra, dec]: readonly [number, number]): readonly [Axis, Axis, Axis] {
  const a = ra * RADIANS;
  const d = dec * RADIANS;
  const pole: Axis = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  // ẑ × pole, made a unit vector: (−sin a, cos a, 0).
  const x: Axis = [-Math.sin(a), Math.cos(a), 0];
  const y: Axis = [
    pole[1] * x[2] - pole[2] * x[1],
    pole[2] * x[0] - pole[0] * x[2],
    pole[0] * x[1] - pole[1] * x[0],
  ];
  return [x, y, pole];
}
