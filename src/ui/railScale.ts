/**
 * The zoom rail's scale for the body in focus (#1156): how far it reaches, its named stops out
 * across the Solar System to the observable universe, where a distance sits by its logarithm, and the
 * distance in words. Pure: the rail itself is `zoomRail.ts`.
 */

import { DWARF_NAMES } from '../globe/dwarfLook';
import { MOON_NAMES } from '../globe/moonLook';
import { BODY_RADIUS } from '../globe/bodyRadius';
import { EARTH_RADIUS_KM } from '../globe/spaceFrame';
import {
  CAMERA_DISTANCE_RANGE,
  MILKY_WAY_DISTANCE,
  wholeGalaxy,
  type Body,
} from '../state/viewState';

/** A rail for one body: its distances in its own radii, as near and as far as the camera goes. */
export interface RailScale {
  readonly body: Body;
  /** The body's radius in kilometres. */
  readonly radiusKm: number;
  readonly near: number;
  readonly point?: string | undefined;
  /** As far as the Solar System's stops go: past it, the way out to our Galaxy. */
  readonly solar: number;
  readonly galaxy: number;
  readonly far: number;
}

// Reserve half of the track for the closely spaced stops through the Solar System. A short
// stretch covers the way out through our own Galaxy, then the rest separates nearby galaxies,
// clusters, the survey and the horizon. Each stretch is logarithmic and joins the next at the same distance.
const SOLAR_REACH = 10_000_000;
const SOLAR_SHARE = 0.5;
const GALAXY_SHARE = 0.58;

/** The rail for `body`, over the distances the camera allows round it, from `near` on this device. */
export function railScale(
  body: Body,
  near: number,
  point?: string,
  /** Earth radii at the Milky Way stop on this screen (#2331); its nearest unless said. */
  milkyWay: number = MILKY_WAY_DISTANCE,
): RailScale {
  const radius = BODY_RADIUS[body];
  return {
    body,
    point,
    radiusKm: radius * EARTH_RADIUS_KM,
    near,
    solar: Math.min(SOLAR_REACH, SOLAR_REACH / radius),
    galaxy: Math.max(milkyWay, MILKY_WAY_DISTANCE) / radius,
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

/** A stop is reached, and marked, from this share of its distance on the way out. */
export const REACHED = 0.7;

export interface ZoomStop {
  /** Distance from the body's centre, in its radii. */
  readonly distance: number;
  /** Marked from here on the way out; `REACHED` of its distance unless said. */
  readonly reached?: number;
  readonly priority?: number;
  readonly label: string;
  readonly compactLabel?: string;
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
 * From how far the view counts as at the Milky Way's stop, in the body's radii. Panels can put the
 * stop itself twice as far out as another screen's (#2331): a link from there still shows the
 * Galaxy whole, short of this screen's stop, and is at it all the same (#2429).
 */
export function galaxyReached(scale: RailScale): number {
  const whole = MILKY_WAY_DISTANCE / BODY_RADIUS[scale.body];
  // A hair under, for the camera's roundoff.
  return Math.min(scale.galaxy * REACHED, whole * (1 - 1e-9));
}
/** Kilometres in a light-year: light's speed for a Julian year. */
const LIGHT_YEAR_KM = 9_460_730_472_580.8;
/**
 * Among the stars round the Sun (#2337): 100 light-years out, where the stars measured one by one
 * fill the view, each drawn by its own light (`features/milkyWay/starsLayer.ts`).
 */
const NEARBY_STARS_KM = 100 * LIGHT_YEAR_KM;
/** Allow for camera roundoff when a glide finishes at the Milky Way stop. */
export function atMilkyWayOrBeyond(body: Body, distance: number): boolean {
  return wholeGalaxy(distance * BODY_RADIUS[body]);
}

// The virtual camera must stand well beyond the horizon to frame it. At this stop give the
// observable diameter today. A test checks it against the expansion table, loaded only in space.
const UNIVERSE_VIEW_KM = CAMERA_DISTANCE_RANGE.max * EARTH_RADIUS_KM;
const DIAMETER = 'Diameter 92.4 billion light-years';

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
      priority: 3,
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
      // Before the Solar System's other stops, after the galaxies': a phone's short rail names it
      // from the stop before it, as the next one out.
      distance: radii(NEARBY_STARS_KM),
      priority: 0.5,
      label: 'Nearby stars',
      title: 'The stars round the Sun, 100 light-years out',
    },
    {
      distance: scale.galaxy,
      reached: galaxyReached(scale),
      priority: 2,
      label: 'Milky Way',
      title: 'Out of the Milky Way, our Galaxy',
    },
    {
      distance: radii(1.6e16 * EARTH_RADIUS_KM),
      priority: 1,
      label: 'Local Group',
      title: 'The Local Group, including Andromeda',
    },
    {
      distance: radii(3.3e17 * EARTH_RADIUS_KM),
      priority: 1,
      label: 'Virgo',
      title: 'Virgo and nearby galaxies',
    },
    {
      distance: radii(3.3e19 * EARTH_RADIUS_KM),
      priority: 2,
      label: 'Cosmic web',
      title: 'The cosmic web in the DESI survey',
    },
  ];
  if (scale.radiusKm >= EARTH_RADIUS_KM) {
    all.push({
      distance: scale.far,
      label: 'Observable universe',
      compactLabel: 'Universe',
      title: 'The observable universe',
    });
  }
  // Within reach (a hair over, for rounding), and not crowding the body's own stop.
  return all.filter(
    (stop, index) => stop.distance <= scale.far * 1.01 && (index === 0 || stop.distance > 30),
  );
}

/** A ruler to zoom along: its named stops, and where a distance lies from 0 (nearest) to 1. */
export interface TrackScale {
  readonly stops: readonly ZoomStop[];
  readonly position: (distance: number) => number;
  readonly distance: (position: number) => number;
}

/** A ruler even to the eye all the way: each tenth of it the same number of times nearer. */
export function evenTrack(
  nearest: number,
  farthest: number,
  stops: readonly ZoomStop[],
): TrackScale {
  const whole = Math.log(farthest / nearest);
  const within = (share: number) => Math.min(1, Math.max(0, share));
  return {
    stops,
    position: (distance) => within(Math.log(distance / nearest) / whole),
    distance: (position) => nearest * Math.exp(within(position) * whole),
  };
}

/** The ruler round one body. */
export const bodyTrack = (scale: RailScale): TrackScale => ({
  stops: stopsFor(scale),
  position: (distance) => railPosition(distance, scale),
  distance: (position) => distanceAt(position, scale),
});

function fraction(distance: number, from: number, to: number): number {
  return Math.log(distance / from) / Math.log(to / from);
}

/** Where `distance` lies on the rail, from 0 (nearest) to 1 (farthest), by its logarithm. */
export function railPosition(distance: number, { near, solar, galaxy, far }: RailScale): number {
  if (distance <= near) return 0;
  if (distance >= far) return 1;
  if (distance <= solar) return fraction(distance, near, solar) * SOLAR_SHARE;
  if (distance <= galaxy) {
    return SOLAR_SHARE + fraction(distance, solar, galaxy) * (GALAXY_SHARE - SOLAR_SHARE);
  }
  return GALAXY_SHARE + fraction(distance, galaxy, far) * (1 - GALAXY_SHARE);
}

/** The distance at `position` on the rail. Return the exact limits for links at either end. */
export function distanceAt(position: number, { near, solar, galaxy, far }: RailScale): number {
  if (position <= 0) return near;
  if (position >= 1) return far;
  if (position <= SOLAR_SHARE) return near * (solar / near) ** (position / SOLAR_SHARE);
  if (position <= GALAXY_SHARE) {
    return solar * (galaxy / solar) ** ((position - SOLAR_SHARE) / (GALAXY_SHARE - SOLAR_SHARE));
  }
  return galaxy * (far / galaxy) ** ((position - GALAXY_SHARE) / (1 - GALAXY_SHARE));
}

const AU_KM = 149_597_870.7;
/** Past this many AU the readout counts in light-years: a sixth of one. */
const LIGHT_YEARS_FROM_AU = 10_000;
/** What the readout's units mean, on a tap (#1571). */
const AU_MEANING =
  'AU, an astronomical unit: the distance from the Earth to the Sun, about 150 million km.';
const LIGHT_YEAR_MEANING =
  'A light-year: the distance light travels in a year, about 9.46 million million km, or 63,000 AU.';

/** How far from the body's centre, in words. */
export function distanceText(distance: number, scale: RailScale): string {
  const km = distance * scale.radiusKm;
  // Allow for round-off in a camera's length after turning it.
  if (km >= UNIVERSE_VIEW_KM * (1 - 1e-9)) return DIAMETER;
  return kilometresFrom(
    km,
    scale.point !== undefined ? `from ${scale.point}` : fromWords(scale.body),
  );
}

/**
 * A distance as every ruler in space says it: kilometres nearby, astronomical units across the
 * Solar System, light-years out among the stars and the Galaxy; `from` what, after it.
 */
export function kilometresFrom(km: number, from: string): string {
  if (km < 10_000_000) {
    const rounded = Number(km.toPrecision(2));
    return `${rounded.toLocaleString('en')} km ${from}`;
  }
  const au = km / AU_KM;
  if (au >= LIGHT_YEARS_FROM_AU) {
    const ly = km / LIGHT_YEAR_KM;
    if (ly >= 1e9)
      return `Camera ${String(Number((ly / 1e9).toPrecision(2)))} billion light-years ${from}`;
    if (ly >= 1e6)
      return `${String(Number((ly / 1e6).toPrecision(2)))} million light-years ${from}`;
    const shown = ly < 10 ? ly.toFixed(1) : Number(ly.toPrecision(2)).toLocaleString('en');
    return `${shown} light-years ${from}`;
  }
  const whole = au < 1000 ? Math.round(au) : Number(au.toPrecision(2));
  return `${au < 10 ? au.toFixed(1) : whole.toLocaleString('en')} AU ${from}`;
}

/** What the readout's unit means, if it is one to explain. */
export function distanceMeaning(words: string): string | null {
  if (words === DIAMETER)
    return 'Our horizon lies about 46.2 billion light-years from us in every direction today. Space can continue beyond it.';
  if (words.startsWith('Camera '))
    return 'The virtual camera looks back from this distance. A light-year is the distance light travels in one year.';
  if (words.includes(' AU ')) return AU_MEANING;
  if (words.includes(' light-years ')) return LIGHT_YEAR_MEANING;
  return null;
}

/** How near a stop, as a share of the rail, the slider settles on it. */
const SNAP = 0.03;

/** Settle on the nearest stop. Two planets can both be within reach on the shorter scale. */
export function snappedDistance(position: number, scale: TrackScale): number {
  let nearest = scale.distance(position);
  let best = SNAP;
  for (const stop of scale.stops) {
    const gap = Math.abs(scale.position(stop.distance) - position);
    if (gap < best) {
      nearest = stop.distance;
      best = gap;
    }
  }
  return nearest;
}
