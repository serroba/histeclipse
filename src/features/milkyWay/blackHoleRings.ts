/**
 * How the Milky Way's weighed black holes are drawn (`blackHoleDots.ts`): a ring round a dark
 * middle, its colour its kind. Most of them are near the Sun, where their rings would pile up
 * seen from outside the Galaxy, so where two would touch, one shrinks to a dot, and grows back
 * as the camera nears and they draw apart. None is taken away.
 */

import { BufferAttribute, BufferGeometry, Color, type Group, Points, ShaderMaterial } from 'three';

import { type BlackHole, valueOf } from '../../data/blackHoles';
import { BLACK_HOLE_KINDS } from './blackHoleFacts';
import { blackHoleAt } from './galaxyBlackHoles';
import { sunInModel } from './galaxyPlacement';

/** The three.js layer the camera draws alone out here (`galaxyLayer.ts`). */
export const GALAXY_ONLY = 1;
/** A ring's width on screen, and a dot's, CSS px. */
const RING = 11;
export const DOT = 4.5;
/** A dot no wider than this, CSS px, is a glint (`topicMarks.ts`). */
const GLINT_UP_TO = 3.5;
/** How far apart on screen, CSS px, two rings must be for both to be whole; nearer than the
 * first of these, one is a dot. */
const CROWDED = 12;
const APART = 24;

const VERTEX = /* glsl */ `
  attribute vec3 colour;
  attribute float grown;
  uniform float pixelRatio;
  uniform float dot;
  varying vec3 vColour;
  varying float vGrown;
  varying float vSize;
  void main() {
    vColour = colour;
    vGrown = grown;
    vSize = mix(dot, ${RING.toFixed(1)}, grown) * pixelRatio;
    gl_PointSize = vSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// A dot, opening into a ring round a dark middle as it grows. With `others` at 0 only a whole
// ring is drawn: the one picked, while another kind's topic is open (`topicMarks.ts`).
const FRAGMENT = /* glsl */ `
  uniform float opacity;
  uniform float others;
  uniform float dot;
  varying vec3 vColour;
  varying float vGrown;
  varying float vSize;
  void main() {
    float out_ = length(gl_PointCoord - 0.5) * 2.0;
    // A glint is too small for a soft edge: it is drawn crisp, and whole.
    float glint = (1.0 - vGrown) * step(dot, ${GLINT_UP_TO.toFixed(1)});
    float edge = mix(2.0, 1.0, glint) / vSize;
    float disc = 1.0 - smoothstep(1.0 - 2.0 * edge, 1.0, out_);
    float middle = 1.0 - smoothstep(0.56 - edge, 0.56 + edge, out_);
    float dark = middle * smoothstep(0.35, 0.8, vGrown);
    float kept = mix(others, 1.0, step(0.995, vGrown));
    gl_FragColor = vec4(vColour * (1.0 - dark), disc * mix(mix(0.75, 1.0, glint), mix(1.0, 0.8, dark), vGrown) * opacity * kept);
    #include <colorspace_fragment>
  }
`;

/**
 * How much of a ring each is drawn as, 1 a whole one and 0 a dot, from where they fall on screen,
 * CSS px, those first in the list first served; `null` for one out of view. Each shrinks as it
 * nears one before it that is itself a ring, so it all changes smoothly with the camera.
 */
export function ringSizes(at: readonly (readonly [number, number] | null)[]): number[] {
  const sizes: number[] = [];
  at.forEach((spot, index) => {
    let size = 1;
    for (let k = 0; spot !== null && k < index; k += 1) {
      const other = at[k];
      const ring = sizes[k] ?? 0;
      if (other === null || other === undefined || ring === 0) continue;
      const apart = Math.hypot(other[0] - spot[0], other[1] - spot[1]);
      const t = Math.min(1, Math.max(0, (apart - CROWDED) / (APART - CROWDED)));
      size = Math.min(size, 1 - ring * (1 - t * t * (3 - 2 * t)));
    }
    sizes.push(size);
  });
  return sizes;
}

/** One of them: its key, its name, and where it is in the model, kpc. */
export interface Placed {
  readonly key: string;
  readonly name: string;
  readonly at: readonly [number, number, number];
}

export interface Rings {
  readonly opacity: { value: number };
  /** A dot's width on screen, CSS px: smaller for a glint (`topicMarks.ts`). */
  readonly dot: { value: number };
  /** How much of those that are not whole rings is drawn: 0 leaves the one picked alone. */
  readonly others: { value: number };
  /** Draw each at its size, in the file's order; whether any changed. */
  grow(sizes: readonly number[]): boolean;
  place(holes: readonly BlackHole[]): Placed[];
}

/** Draws them all in `group`, each a ring until told to shrink. */
export function rings(group: Group): Rings {
  const opacity = { value: 0 };
  const dot = { value: DOT };
  const others = { value: 1 };
  const material = new ShaderMaterial({
    uniforms: {
      opacity,
      dot,
      others,
      pixelRatio: { value: Math.min(globalThis.devicePixelRatio || 1, 2) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new Points(new BufferGeometry(), material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  points.layers.enable(GALAXY_ONLY);
  group.add(points);
  return {
    opacity,
    dot,
    others,
    grow(sizes) {
      const grown = points.geometry.getAttribute('grown') as BufferAttribute;
      if (sizes.every((size, index) => Math.abs(grown.getX(index) - size) < 0.01)) return false;
      sizes.forEach((size, index) => grown.setX(index, size));
      grown.needsUpdate = true;
      return true;
    },
    place(holes) {
      const sun = sunInModel(0);
      const placed = holes.map((hole) => ({
        key: hole.key,
        name: hole.name,
        at: blackHoleAt({ ra: hole.ra, dec: hole.dec, kpc: valueOf(hole.kpc) }, sun),
      }));
      const colours = holes.flatMap(({ kind }) =>
        new Color(BLACK_HOLE_KINDS[kind].colour).toArray(),
      );
      points.geometry.setAttribute(
        'position',
        new BufferAttribute(new Float32Array(placed.flatMap(({ at }) => at)), 3),
      );
      points.geometry.setAttribute('colour', new BufferAttribute(new Float32Array(colours), 3));
      points.geometry.setAttribute(
        'grown',
        new BufferAttribute(new Float32Array(holes.length).fill(1), 1),
      );
      return placed;
    },
  };
}

/** The size of each, in their own order, where those `rankOf` puts lowest keep their rings. */
export function sizesByRank(
  placed: readonly Placed[],
  rankOf: (key: string) => number,
  spotOf: (index: number) => readonly [number, number] | null,
): number[] {
  const order = placed
    .map(({ key }, index) => ({ index, rank: rankOf(key) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index);
  const sizes = ringSizes(order.map(({ index }) => spotOf(index)));
  const back = new Array<number>(placed.length).fill(1);
  order.forEach(({ index }, at) => {
    back[index] = sizes[at] ?? 1;
  });
  return back;
}
