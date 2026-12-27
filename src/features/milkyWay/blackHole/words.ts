/**
 * The close-up in words: how wide the view is, and what to look for.
 *
 * Pure: no DOM.
 */

import { horizonKm, shadowKm } from '../../../astro/blackHoleOrbits';
import { KM_PER_AU } from '../../../astro/starOrbits';
import { brief } from '../blackHoleFacts';
import type { HoleSpace } from './space';

const two = (value: number): string => Number(value.toPrecision(2)).toLocaleString('en');

/** A length for anyone: km, millions of km, then against Earth's distance from the Sun. */
export function long(km: number): string {
  if (km < 1e6) return `${two(km)} km`;
  if (km < 0.3 * KM_PER_AU) return `${two(km / 1e6)} million km`;
  return `${two(km / KM_PER_AU)} Earth–Sun distances`;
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
