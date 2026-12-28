/**
 * What the Galaxy's light is made of (`galaxyLight.ts`): each star of the model with its colour,
 * its light and how wide a spot it is drawn, and each point of its dust with how deep it is.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { galaxyDust } from '../../astro/galaxyDust';
import {
  armEnds,
  positionsAt,
  POPULATIONS,
  type GalaxyModel,
  type Population,
} from '../../astro/galaxyModel';
import { starColourIn } from './galaxyColours';

/** How much light a point of each group gives: the discs by their mass, the bulge and the bar
 * together a fifth of the discs' (Gerhard 2000, in Drimmel & Spergel 2001), the young stars as
 * much brighter as makes the arms plain: a choice. */
const LIGHT: Readonly<Record<Population, number>> = {
  thin: 1,
  thick: 1,
  bulge: 0.33,
  bar: 0.33,
  young: 0.5,
};
/** How wide each point's spot is, kpc: at the centre, and more per kpc out where they thin. */
const SPREAD: Readonly<Record<Population, readonly [number, number]>> = {
  thin: [0.16, 0.035],
  thick: [0.2, 0.05],
  bulge: [0.1, 0.1],
  bar: [0.14, 0],
  young: [0.07, 0.006],
};
export const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The geometry of the stars: `positions` are the layer's own, laid out by it. */
export function starGeometry(model: GalaxyModel, positions: BufferAttribute): BufferGeometry {
  const tint = new Float32Array(model.count * 3);
  const light = new Float32Array(model.count * 2);
  const spread = new Float32Array(model.count);
  model.points.forEach(({ population, radius, azimuth, height, arm }, i) => {
    tint.set(starColourIn(population, (i * 0.618_033_988_75) % 1), i * 3);
    // Young stars are born together: most of an arm's light is in a few bright knots.
    const knot = arm === null ? 1 : 0.35 + 5.2 * ((i * 0.754_877_666) % 1) ** 7;
    // The bar's light fades out at its ends rather than being cut off there.
    const bar = population === 'bar' ? 1 - smooth(3.6, 5.1, radius) : 1;
    const ends = arm === null ? bar : armEnds(arm, azimuth);
    light.set([(LIGHT[population] * knot * ends) / 1000, POPULATIONS.indexOf(population)], i * 2);
    const [least, more] = SPREAD[population];
    // Few points stand far from the plane: each spreads its light over more of it.
    spread[i] = least + more * radius + 0.35 * Math.max(0, Math.abs(height) - 0.4);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('tint', new BufferAttribute(tint, 3));
  geometry.setAttribute('light', new BufferAttribute(light, 2));
  geometry.setAttribute('spread', new BufferAttribute(spread, 1));
  return geometry;
}

/** The same points, one in every `n` of them first and then the rest: draw the first
 * `1 / n` and they are a fair sample of all. */
export function everyNthFirst(geometry: BufferGeometry, n: number): BufferGeometry {
  const every = Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i);
  const order = [...every.filter((i) => i % n === 0), ...every.filter((i) => i % n !== 0)];
  const ordered = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes))
    ordered.setAttribute(name, attribute);
  ordered.setIndex(new BufferAttribute(Uint32Array.from(order), 1));
  return ordered;
}

/** The dust's points, laid out `ma` million years ago and moved by `place`. */
export function dustGeometry(ma: number): {
  readonly geometry: BufferGeometry;
  place(ma: number): void;
} {
  const dust = galaxyDust();
  const positions = new BufferAttribute(positionsAt(dust, ma), 3);
  const light = new Float32Array(dust.count * 2);
  dust.depth.forEach((depth, i) => (light[i * 2] = depth));
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(dust.count * 3).fill(1), 3));
  geometry.setAttribute('light', new BufferAttribute(light, 2));
  const spread = Float32Array.from(dust.points, ({ arm }) => (arm === null ? 0.2 : 0.05));
  geometry.setAttribute('spread', new BufferAttribute(spread, 1));
  return {
    geometry,
    place(to: number) {
      positionsAt(dust, to, positions.array as Float32Array);
      positions.needsUpdate = true;
    },
  };
}
