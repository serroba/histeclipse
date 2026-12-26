/**
 * The close-up in words: how wide the view is, and what to look for.
 *
 * Pure: no DOM.
 */

import { shadowKm } from '../../../astro/blackHoleOrbits';
import { KM_PER_AU } from '../../../astro/starOrbits';
import { valueOf } from '../../../data/blackHoles';
import type { HoleSpace } from './space';

const two = (value: number): string => Number(value.toPrecision(2)).toLocaleString('en');

/** A length for anyone: km, millions of km, then against Earth's distance from the Sun. */
export function long(km: number): string {
  if (km < 1e6) return `${two(km)} km`;
  if (km < 0.3 * KM_PER_AU) return `${two(km / 1e6)} million km`;
  return `${two(km / KM_PER_AU)} Earth–Sun distances`;
}

/** What the reader is looking at, and where to look. */
export function story(space: HoleSpace): readonly string[] {
  const { hole, star, orbit, disc } = space;
  const dark = `The black disc is where light falls in and never comes back: about ${two(shadowKm(valueOf(hole.suns)))} km across.`;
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
