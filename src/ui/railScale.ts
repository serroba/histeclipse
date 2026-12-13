/**
 * The zoom rail's scale for the body in focus (#1156): how far it reaches, its named stops out
 * to the Solar System and the Milky Way, where a distance sits on it by its logarithm (in two stretches), and the
 * distance in words. Pure: the rail itself is `zoomRail.ts`.
 */

import { DWARF_NAMES } from '../globe/dwarfLook';
import { MOON_NAMES } from '../globe/moonLook';
import { BODY_RADIUS } from '../globe/bodyRadius';
import { EARTH_RADIUS_KM } from '../globe/spaceFrame';
import { CAMERA_DISTANCE_RANGE, type Body } from '../state/viewState';

/** A rail for one body: its distances in its own radii, as near and as far as the camera goes. */
export interface RailScale {
  readonly body: Body;
  /** The body's radius in kilometres. */
  readonly radiusKm: number;
  readonly near: number;
  /** As far as the Solar System's stops go: past it, the rail's last stretch, out to the Galaxy. */
  readonly solar: number;
  readonly far: number;
}

/**
 * Ten million Earth radii, some 430 AU: the heliosphere in view, as far as the rail reached before
 * the Galaxy. The rail keeps most of its length for the way out to here, where its stops are
 * close together, and gives the 14 powers of ten beyond, to the Galaxy, its last stretch.
 */
const SOLAR_REACH = 10_000_000;
/** The share of the rail out to `SOLAR_REACH`. */
const SOLAR_SHARE = 0.85;

/** The rail for `body`, over the distances the camera allows round it, from `near` on this device. */
export function railScale(body: Body, near: number): RailScale {
  const radius = BODY_RADIUS[body];
  return {
    body,
    radiusKm: radius * EARTH_RADIUS_KM,
    near,
    solar: Math.min(SOLAR_REACH, SOLAR_REACH / radius),
    // The scene caps the distance at the same number of Earth radii, whatever the body.
    far: Math.min(CAMERA_DISTANCE_RANGE.max, CAMERA_DISTANCE_RANGE.max / radius),
  };
}

const NAMES: Readonly<Record<Body, string>> = {
  earth: 'Earth',
  moon: 'Moon',
  sun: 'Sun',
  mercury: 'Mercury',
  venus: 'Venus',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  ...DWARF_NAMES,
  ...MOON_NAMES,
};

/** "from Earth", "from the Sun": how the readout says where it measures from. */
export function fromWords(body: Body): string {
  return body === 'sun' || body === 'moon' ? `from the ${NAMES[body]}` : `from ${NAMES[body]}`;
}

export interface ZoomStop {
  /** Distance from the body's centre, in its radii. */
  readonly distance: number;
  readonly label: string;
  readonly title: string;
}

/**
 * Earth and the Moon's orbit together; the inner planets round the Sun; out to Saturn, and to
 * Neptune and the Kuiper belt: round numbers of Earth radii (as Earth's own rail has them), in kilometres for any body's.
 */
const MOON_ORBIT_KM = 150 * EARTH_RADIUS_KM;
const PLANETS_KM = 60_000 * EARTH_RADIUS_KM;
const SATURN_KM = 300_000 * EARTH_RADIUS_KM;
/**
 * Far enough that the Kuiper belt out to 50 AU from the Sun, and Neptune's orbit within it, fit
 * the height of the view: 3.2 times as far as they are wide, at the camera's 35°. One stop for
 * both: a stop for Neptune too would sit a label's height from this one, and on a phone's short
 * rail crowd the others off their places.
 */
const KUIPER_BELT_KM = 3_750_000 * EARTH_RADIUS_KM;
/**
 * Far enough to see the whole Milky Way from outside it, about 240,000 light-years: the camera
 * turns about the body in focus, and the Galaxy's far edge lies some 76,000 light-years beyond
 * it, past the centre 26,600 light-years away, which the view's height must take in.
 */
const MILKY_WAY_KM = 3.6e14 * EARTH_RADIUS_KM;

/** The stops for a rail, nearest first, each within the camera's reach. */
export function stopsFor(scale: RailScale): ZoomStop[] {
  const radii = (km: number): number => km / scale.radiusKm;
  const name = NAMES[scale.body];
  const all: ZoomStop[] = [
    { distance: 3, label: name, title: `The whole ${name}` },
    ...(scale.body === 'earth'
      ? [{ distance: radii(MOON_ORBIT_KM), label: 'Moon', title: 'Earth and the Moon’s orbit' }]
      : scale.body === 'moon'
        ? [{ distance: radii(MOON_ORBIT_KM), label: 'With Earth', title: 'The Moon and Earth' }]
        : []),
    {
      distance: radii(PLANETS_KM),
      label: 'Planets',
      title: 'The inner planets, around the Sun',
    },
    { distance: radii(SATURN_KM), label: 'Saturn', title: 'Out to Saturn' },
    {
      distance: radii(KUIPER_BELT_KM),
      label: 'Kuiper belt',
      title: 'Out to Neptune and the Kuiper belt',
    },
    {
      distance: radii(MILKY_WAY_KM),
      label: 'Milky Way',
      title: 'Out of the Milky Way, our Galaxy',
    },
  ];
  // Within reach (a hair over, for rounding), and not crowding the body's own stop.
  return all.filter(
    (stop, index) => stop.distance <= scale.far * 1.01 && (index === 0 || stop.distance > 30),
  );
}

/** Where `distance` lies on the rail, from 0 (nearest) to 1 (farthest), by its logarithm. */
export function railPosition(distance: number, scale: RailScale): number {
  const [near, solar, far] = [scale.near, scale.solar, scale.far].map(Math.log) as [
    number,
    number,
    number,
  ];
  const at = Math.log(distance);
  const position =
    at <= solar
      ? ((at - near) / (solar - near)) * SOLAR_SHARE
      : SOLAR_SHARE + ((at - solar) / (far - solar)) * (1 - SOLAR_SHARE);
  return Math.min(1, Math.max(0, position));
}

/** The distance at `position` on the rail. */
export function distanceAt(position: number, scale: RailScale): number {
  const [near, solar, far] = [scale.near, scale.solar, scale.far].map(Math.log) as [
    number,
    number,
    number,
  ];
  const at = Math.min(1, Math.max(0, position));
  return Math.exp(
    at <= SOLAR_SHARE
      ? near + (at / SOLAR_SHARE) * (solar - near)
      : solar + ((at - SOLAR_SHARE) / (1 - SOLAR_SHARE)) * (far - solar),
  );
}

const AU_KM = 149_597_870.7;
/** Kilometres in a light-year: light's speed for a Julian year. */
const LIGHT_YEAR_KM = 9_460_730_472_580.8;
/** Past this many AU the readout counts in light-years: a sixth of one. */
const LIGHT_YEARS_FROM_AU = 10_000;
/** What the readout's units mean, on a tap (#1571). */
const AU_MEANING =
  'AU, an astronomical unit: the distance from the Earth to the Sun, about 150 million km.';
const LIGHT_YEAR_MEANING =
  'A light-year: the distance light travels in a year, about 9.46 million million km, or 63,000 AU.';

/**
 * How far from the body's centre, in words: kilometres nearby, astronomical units across the
 * Solar System, light-years out among the stars and the Galaxy.
 */
export function distanceText(distance: number, scale: RailScale): string {
  const km = distance * scale.radiusKm;
  const from = fromWords(scale.body);
  if (km < 10_000_000) {
    const rounded = Number(km.toPrecision(2));
    return `${rounded.toLocaleString('en')} km ${from}`;
  }
  const au = km / AU_KM;
  if (au >= LIGHT_YEARS_FROM_AU) {
    const ly = km / LIGHT_YEAR_KM;
    const shown = ly < 10 ? ly.toFixed(1) : Number(ly.toPrecision(2)).toLocaleString('en');
    return `${shown} light-years ${from}`;
  }
  return `${au < 10 ? au.toFixed(1) : String(Math.round(au))} AU ${from}`;
}

/** What the readout's unit means, if it is one to explain. */
export function distanceMeaning(words: string): string | null {
  if (words.includes(' AU ')) return AU_MEANING;
  if (words.includes(' light-years ')) return LIGHT_YEAR_MEANING;
  return null;
}

/** How near a stop, as a share of the rail, the slider settles on it. */
const SNAP = 0.06;

/** The distance at `position`, settled on a stop when it is that near one. */
export function snappedDistance(position: number, scale: RailScale): number {
  const near = stopsFor(scale).find(
    (stop) => Math.abs(railPosition(stop.distance, scale) - position) < SNAP,
  );
  return near?.distance ?? distanceAt(position, scale);
}
