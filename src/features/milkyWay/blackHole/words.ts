/**
 * The close-up in words: how wide the view is, and what to look for.
 *
 * Pure: no DOM.
 */

import { horizonKm, shadowKm } from '../../../astro/blackHoleOrbits';
import { KM_PER_AU } from '../../../astro/starOrbits';
import { SUN_RADIUS_KM } from '../../../astro/stellarSize';
import { EARTH_RADIUS_KM } from '../../../sky/bodies';
import { brief } from '../blackHoleFacts';
import type { HoleSpace } from './space';

const two = (value: number): string => Number(value.toPrecision(2)).toLocaleString('en');

/** A length for anyone: km, millions of km, then against Earth's distance from the Sun. */
export function long(km: number): string {
  if (km < 1e6) return `${two(km)} km`;
  if (km < 0.3 * KM_PER_AU) return `${two(km / 1e6)} million km`;
  return `${two(km / KM_PER_AU)} Earth–Sun distances`;
}

/** The same length against the Sun or Earth, whichever is nearer its size. Past the widths of
 * suns `long` already gives something to hold it against. */
export function besideIt(km: number): string {
  const [earths, suns] = [km / (2 * EARTH_RADIUS_KM), km / (2 * SUN_RADIUS_KM)];
  if (km >= 0.3 * KM_PER_AU) return '';
  if (suns >= 0.95) return `${two(suns)} Suns side by side`;
  if (earths >= 0.95) return `${two(earths)} Earths side by side`;
  return `Earth is ${two(1 / earths)} times as wide`;
}

const UNITS = [
  ['year', 365.25 * 86_400],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
] as const;

/** A stretch of time for anyone, in the largest unit it fills one and a half times. */
export function span(seconds: number): string {
  const [unit, size] = UNITS.find(([, each]) => seconds >= 1.5 * each) ?? ['second', 1];
  const count = two(seconds / size);
  return `${count} ${unit}${count === '1' ? '' : 's'}`;
}

/** Travel time in the frame of the stream. Round the estimate more coarsely for long falls. */
export function fallTime(space: HoleSpace): string {
  const radians = space.stream?.when.at(-1) ?? 0;
  const seconds = (radians * (space.orbit?.periodDays ?? 0) * 86_400) / (2 * Math.PI);
  const step = seconds < 5400 ? 300 : 3600;
  return span(Math.round(seconds / step) * step);
}

/** How often something comes round that takes `seconds`. */
export function often(seconds: number): string {
  if (seconds < 0.95) return `${two(1 / seconds)} times a second`;
  const each = span(seconds);
  return each === '1 second' ? 'once a second' : `every ${each}`;
}

/** How fast time passes, `speed` seconds of it in one watched: by how many times, and as it
 * feels. */
export function passing(speed: number): readonly [string, string] {
  if (speed === 1) return ['Real time', 'As fast as it really goes'];
  if (speed < 1) return [`Slowed ${two(1 / speed)} times`, `${span(1 / speed)} to show 1 second`];
  const times = speed < 1e6 ? two(speed) : `${two(speed / 1e6)} million`;
  return [`Sped up ${times} times`, `${span(speed)} pass every second`];
}

/** Preserve limits from the catalogue even when the drawing needs a single size. */
export function dimensions({ hole }: HoleSpace): string {
  const mass = brief(hole.suns, String);
  const diameter = brief(hole.suns, (s) => String(Math.round(2 * horizonKm(s))));
  return `${mass} solar masses · ${diameter} km across the horizon`;
}

export function companion({ hole, star, horizonKm: km }: HoleSpace): string {
  if (hole.star === undefined) return '';
  const mass = brief(hole.star.suns, String);
  const intro = `The companion star has ${mass} solar masses.`;
  if (star === null || star.width === 'mass') return intro;
  const width = long(2 * star.radius * km);
  if (star.width === 'full')
    return `${intro} A sphere with the same volume as the model star would be about ${width} across.`;
  return `${intro} It is about ${width} across.`;
}

/** What the reader is looking at, and where to look. */
export function story(space: HoleSpace): readonly string[] {
  const { hole, star, orbit, disc } = space;
  const dark = `The model assumes no spin. Light bends around the horizon, casting a larger shadow roughly ${brief(hole.suns, (s) => two(shadowKm(s)))} km across.`;
  const bent =
    'Light passing just outside it is bent, so the stars behind are pushed aside, stretched into arcs, and seen twice.';
  if (orbit === null || star === null) {
    return [
      'It is alone: nothing goes round it, and nothing near it shines. All you can see is what it does to the light behind.',
      `${dark} ${bent}`,
    ];
  }
  const far = `Its star goes round about ${long(orbit.a * space.horizonKm)} from it. At that scale the black hole is far too small to see, so zoom in.`;
  if (disc === null) return [far, `${dark} ${bent}`];
  return [
    `${far} Gas from the star makes a disc round the black hole.`,
    `${dark} The disc seems to stand up behind it. That is the far side of the disc: its light is bent up over the black hole to you.`,
  ];
}
