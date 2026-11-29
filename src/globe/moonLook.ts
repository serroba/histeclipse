/**
 * The planets' moons drawn (#335, #1329): their names, sizes and planets.
 */

import {
  MOONS,
  moonPosition,
  type MeanOrbit,
  type MoonName,
  type MoonPlanet,
} from '../astro/moonOrbits';
import type { AnyPlanet } from '../astro/planets';
import { PLANET_NAMES, type PlanetView } from './planetLook';
import { EARTH_RADIUS_KM } from './spaceFrame';

/** Mean radii, km, as JPL gives them (Solar System Dynamics, planetary satellite physical parameters). */
export const MOON_RADIUS_KM: Readonly<Record<MoonName, number>> = {
  phobos: 11.08,
  deimos: 6.2,
  io: 1821.49,
  europa: 1560.8,
  ganymede: 2631.2,
  callisto: 2410.3,
  mimas: 198.2,
  enceladus: 252.1,
  tethys: 531.1,
  dione: 561.4,
  rhea: 763.5,
  titan: 2574.76,
  hyperion: 135.0,
  iapetus: 734.3,
  miranda: 235.8,
  ariel: 578.9,
  umbriel: 584.7,
  titania: 788.9,
  oberon: 761.4,
  // Not round: 424 by 390 by 396 km across.
  proteus: 210,
  triton: 1352.6,
  // Give or take 25 km: Voyager 2's best view was from 4.7 million km.
  nereid: 170,
  // New Horizons' (Nimmo et al. 2017): 1,188.3 km for Pluto, 606.0 for Charon.
  pluto: 1188.3,
  charon: 606,
};

export const MOON_NAMES: Readonly<Record<MoonName, string>> = {
  phobos: 'Phobos',
  deimos: 'Deimos',
  io: 'Io',
  europa: 'Europa',
  ganymede: 'Ganymede',
  callisto: 'Callisto',
  mimas: 'Mimas',
  enceladus: 'Enceladus',
  tethys: 'Tethys',
  dione: 'Dione',
  rhea: 'Rhea',
  titan: 'Titan',
  hyperion: 'Hyperion',
  iapetus: 'Iapetus',
  miranda: 'Miranda',
  ariel: 'Ariel',
  umbriel: 'Umbriel',
  titania: 'Titania',
  oberon: 'Oberon',
  proteus: 'Proteus',
  triton: 'Triton',
  nereid: 'Nereid',
  pluto: 'Pluto',
  charon: 'Charon',
};

const MOON_LIST: readonly string[] = Object.values(MOONS).flat();
const MOON_PLANETS = Object.keys(MOONS) as MoonPlanet[];
/** Whether a body is one of the planets' moons drawn. */
export function isMoonBody(body: string): body is MoonName {
  return MOON_LIST.includes(body);
}

/** The planet each moon goes round. */
export function moonPlanet(moon: MoonName): MoonPlanet {
  const planet = MOON_PLANETS.find((each) => (MOONS[each] as readonly string[]).includes(moon));
  // Every moon is listed under a planet.
  return planet ?? 'saturn';
}

/**
 * The body whose moons are named and their paths drawn: the one in view if it has moons (a
 * planet, the Sun for Pluto, or Pluto itself, for Charon), or else the moon's.
 */
export function moonsInView(focus: string): MoonPlanet | null {
  const primary = MOON_PLANETS.find((planet) => planet === focus);
  if (primary !== undefined) return primary;
  return isMoonBody(focus) ? moonPlanet(focus) : null;
}

type Km = readonly [number, number, number];

/**
 * Where a moon is from Earth's centre, J2000 km: what it goes round (a planet, by `planetKm`;
 * the Sun, for Pluto; or Pluto, for Charon), and its own place about that. Null until the
 * orbits and the planet are known.
 */
export function moonFromEarthKm(
  moon: MoonName,
  jdTT: number,
  orbits: Readonly<Record<MoonName, MeanOrbit>> | null,
  sunKm: Km,
  planetKm: (planet: AnyPlanet) => Km | null,
): [number, number, number] | null {
  if (orbits === null) return null;
  const primary = moonPlanet(moon);
  const centre =
    primary === 'sun'
      ? sunKm
      : isMoonBody(primary)
        ? moonFromEarthKm(primary, jdTT, orbits, sunKm, planetKm)
        : planetKm(primary);
  if (centre === null) return null;
  const [x, y, z] = moonPosition(orbits[moon], jdTT);
  return [centre[0] + x, centre[1] + y, centre[2] + z];
}

/** What moons go round that is placed by others: the planets and the Sun, not Pluto. */
export type PlacedPrimary = Exclude<MoonPlanet, MoonName>;

/** What a moon goes round, named as a sentence has it: "Neptune", "the Sun", "Pluto". */
export function primaryName(moon: MoonName): string {
  const primary = moonPlanet(moon);
  if (primary === 'sun') return 'the Sun';
  return isMoonBody(primary) ? MOON_NAMES[primary] : PLANET_NAMES[primary];
}

/**
 * The moments a moon's path is drawn through: `points` of them across one lap from `jdTT`, as
 * days after it. They are evenly spaced round the ellipse's centre (in eccentric anomaly), not
 * in time: a moon on a stretched orbit (Nereid's) whips past its planet, and points even in
 * time would leave that end of its path a few straight strokes. A round orbit's come out even.
 */
export function pathMoments(orbit: MeanOrbit, jdTT: number, points: number): number[] {
  const turn = 2 * Math.PI;
  const days = 360 / orbit.longitude[1];
  const t = jdTT - 2451545;
  const longitude = orbit.longitude[0] + orbit.longitude[1] * t;
  const pericentre = orbit.pericentre[0] + orbit.pericentre[1] * t;
  // How far round from its pericentre it is now, as a share of a lap.
  const now = ((((longitude - pericentre) / 360) % 1) + 1) % 1;
  return Array.from({ length: points }, (_, k) => {
    const anomaly = (turn * k) / points;
    const share = (anomaly - orbit.eccentricity * Math.sin(anomaly)) / turn;
    return days * ((share - now + 1) % 1);
  });
}

/** A moon's radius, Earth radii: the scene's unit. */
export function moonRadius(moon: MoonName): number {
  return MOON_RADIUS_KM[moon] / EARTH_RADIUS_KM;
}

/** A moon's mission map: the size shown, a sharper one for close up, and its credit. */
export interface MoonMap {
  readonly map: string;
  readonly sharp: string | null;
  readonly caption: string;
}

const GALILEO = 'Galileo’s and Voyager’s images, mosaicked by USGS Astrogeology';
const CASSINI_DLR =
  'mosaicked by DLR (Roatsch and others) via USGS Astrogeology, its brightness evened out across the globe';

const NEW_HORIZONS =
  'New Horizons’ images as it flew past (14 July 2015), mosaicked by the mission (Schenk and others, 2018), in grey. Sharp on the side it passed; a blur on the far side, seen days earlier from far off; black in the south, then in a winter night decades long, never seen.';
const VOYAGER_URANUS =
  'Voyager 2’s images as it passed (January 1986), mosaicked by USGS Astrogeology (Tammy Becker), from JPL’s Solar System Simulator. It saw only the half then in sunlight, about its south pole; the rest, never seen, is black. NASA/JPL-Caltech/USGS.';

/**
 * A moon's map: `width` pixels wide (2048, or its own size if smaller), and `sharp` wide close
 * up (none if null).
 */
function moonMap(moon: MoonName, sharp: number | null, caption: string, width = 2048): MoonMap {
  return {
    map: `textures/moons/${moon}-${String(width)}.jpg`,
    sharp: sharp === null ? null : `textures/moons/${moon}-${String(sharp)}.jpg`,
    caption: `Pictured: ${caption}`,
  };
}

/**
 * The moons with a mission's global map (`pipeline planet-maps`), all public domain. Deimos has
 * none fit to use, and Hyperion, tumbling and lumpy, none at all: they keep their colour. So do
 * Proteus, of which there is only a cartographer's drawing, and Nereid, which Voyager 2 saw only
 * as a smudge, from 4.7 million km. Uranus's moons and Triton it saw one sunlit side of, once
 * (#1376): their maps are black, or a blur, elsewhere.
 */
export const MOON_MAPS: Readonly<Partial<Record<MoonName, MoonMap>>> = {
  phobos: moonMap(
    'phobos',
    null,
    'the Viking orbiters’ images (1976–80), mosaicked by Phil Stooke and controlled by DLR. Phobos is not round: wrapped on a sphere, its map is stretched. NASA/USGS.',
  ),
  io: moonMap(
    'io',
    4096,
    `${GALILEO}, in colour; nothing was seen within some 5° of the poles. NASA/JPL/USGS.`,
  ),
  europa: moonMap(
    'europa',
    4096,
    `${GALILEO}; black near the south pole, which they did not see. NASA/JPL/USGS.`,
  ),
  ganymede: moonMap(
    'ganymede',
    4096,
    `${GALILEO}; black at the poles, which they did not see. NASA/JPL/USGS.`,
  ),
  callisto: moonMap(
    'callisto',
    4096,
    `${GALILEO}; black near the south pole, which they did not see. NASA/JPL/USGS.`,
  ),
  mimas: moonMap(
    'mimas',
    4096,
    'Cassini’s map of Mimas (June 2012), Voyager’s images filling its gaps. NASA/JPL-Caltech/Space Science Institute.',
  ),
  enceladus: moonMap(
    'enceladus',
    4096,
    'Cassini’s images, mosaicked by USGS Astrogeology (Bland, Becker and others). NASA/JPL-Caltech/SSI/USGS.',
  ),
  tethys: moonMap('tethys', 4096, `Cassini’s images, ${CASSINI_DLR}. NASA/JPL-Caltech/SSI/DLR.`),
  dione: moonMap(
    'dione',
    4096,
    `Cassini’s and Voyager’s images, ${CASSINI_DLR}. NASA/JPL-Caltech/SSI/DLR.`,
  ),
  rhea: moonMap(
    'rhea',
    4096,
    `Cassini’s and Voyager’s images, ${CASSINI_DLR}. NASA/JPL-Caltech/SSI/DLR.`,
  ),
  titan: moonMap(
    'titan',
    4040,
    'Cassini’s view of the ground in near infrared, through the haze that hides it from the eye (2015); grey where it saw too little. NASA/JPL-Caltech/Space Science Institute, via USGS.',
  ),
  iapetus: moonMap(
    'iapetus',
    4096,
    `Cassini’s and Voyager’s images, ${CASSINI_DLR}, which hides most of the contrast between its dark and bright sides. NASA/JPL-Caltech/SSI/DLR.`,
  ),
  miranda: moonMap('miranda', null, VOYAGER_URANUS, 1440),
  ariel: moonMap('ariel', null, VOYAGER_URANUS, 1440),
  umbriel: moonMap('umbriel', null, VOYAGER_URANUS, 1440),
  titania: moonMap('titania', null, VOYAGER_URANUS, 1440),
  oberon: moonMap('oberon', null, VOYAGER_URANUS, 1440),
  triton: moonMap(
    'triton',
    4096,
    'Voyager 2’s images as it passed (August 1989), mosaicked in colour by Paul Schenk (Lunar and Planetary Institute, 2014): orange, violet and ultraviolet light shown as red, green and blue, so near what the eye would see, not exactly it. It saw sharply only the sunlit part of the side Triton keeps to Neptune; the map is a blur where it saw little, and black where it saw nothing. NASA/JPL/USGS.',
  ),
  pluto: moonMap('pluto', 4096, `${NEW_HORIZONS} NASA/JHUAPL/SwRI/LPI, via USGS.`),
  charon: moonMap('charon', 4096, `${NEW_HORIZONS} NASA/JHUAPL/SwRI/LPI, via USGS.`),
};

/**
 * The ways of looking at a moon close up, in the Light switch, for those a mission saw by more
 * than one light: Titan, whose ground no eye has seen through its haze. Its first, as with the
 * planets, is shown unless another is picked: here the ground in near infrared, its usual map.
 */
export const MOON_VIEWS: Readonly<Partial<Record<MoonName, readonly PlanetView[]>>> = {
  titan: [
    {
      key: 'infrared',
      label: 'Ground, near infrared',
      detail: 'Cassini, through the haze',
      map: MOON_MAPS.titan?.map ?? null,
      sharp: MOON_MAPS.titan?.sharp ?? null,
      caption: MOON_MAPS.titan?.caption ?? '',
    },
    {
      key: 'radar',
      label: 'Ground, by radar',
      detail: 'Cassini’s radar images',
      map: 'textures/moons/titan-radar-2048.jpg',
      sharp: 'textures/moons/titan-radar-4096.jpg',
      caption:
        'Pictured: the ground as Cassini’s radar imaged it, through haze and cloud, from 2004 to its flyby T104 (2014), mosaicked by the Cassini SAR Team and USGS Astrogeology (2015), a preliminary map. The radar saw about three-fifths of Titan; black where it never looked. Rough or tilted ground is bright; smooth ground dark: the seas and lakes of liquid methane and ethane near the north pole, and the long dunes near the equator. NASA/JPL-Caltech/ASI/USGS.',
    },
    {
      key: 'haze',
      label: 'As it looks',
      detail: 'visible light',
      map: null,
      sharp: null,
      caption:
        'Pictured: Titan as the eye would see it, an orange haze hundreds of kilometres deep, of nitrogen, methane and the organic smog sunlight makes of them, hiding the ground entirely. Painted one colour, roughly its own.',
    },
  ],
};
