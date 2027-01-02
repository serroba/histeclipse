/**
 * How the Milky Way's weighed black holes are drawn (`blackHoleDots.ts`): a dark disc in a ring of
 * light with a tilted band across it, as a black hole is pictured with gas round it. The shape says
 * black hole, apart from the thin orbit with a dot of a star with planets, and which kind: a star
 * touching the band of one that feeds on it, and no band on one alone. All are one colour. It is a
 * symbol: only a feeding one has such a band. The lists and the key have the same (`galaxyRows.css`).
 *
 * Most of them are near the Sun, where their marks would pile up seen from outside the Galaxy, so
 * where two would touch, one shrinks to a dot, and grows back as the camera nears and they draw
 * apart. None is taken away.
 */

import { BufferAttribute, BufferGeometry, Color, type Group, Points, ShaderMaterial } from 'three';

import { type BlackHole, type BlackHoleKind, valueOf } from '../../data/blackHoles';
import { blackHoleAt } from './galaxyBlackHoles';
import { sunInModel } from './galaxyPlacement';

/** The three.js layer the camera draws alone out here (`galaxyLayer.ts`). */
export const GALAXY_ONLY = 1;
/** A whole mark's width on screen, from tip to tip of its band, and a dot's, CSS px. */
const MARK = 22;
/** As wide as a dot grows before it is the mark, CSS px. */
const DOT_UP_TO = 11;
export const DOT = 4.5;
/** A dot no wider than this, CSS px, is a glint (`topicMarks.ts`). */
const GLINT_UP_TO = 3.5;
/** How far apart on screen, CSS px, two rings must be for both to be whole; nearer than the
 * first of these, one is a dot. */
const CROWDED = 12;
const APART = 24;
/** How much wider than the mark it is drawn on, for the star past the tip of its band. */
const ROOM = 1.2;
/** The colour of them all, and of the star one feeds on (`galaxyRows.css`). */
const COLOUR = '#59d8ff';
const STAR = '#fff1d6';

/** What is drawn with each kind's dark disc and ring, 1 or 0. */
export const SHAPES: Readonly<
  Record<BlackHoleKind, { readonly band: number; readonly star: number }>
> = {
  quiet: { band: 1, star: 0 },
  xray: { band: 1, star: 1 },
  lone: { band: 0, star: 0 },
};

const VERTEX = /* glsl */ `
  attribute float band;
  attribute float star;
  attribute float grown;
  uniform float pixelRatio;
  uniform float dot;
  varying float vBand;
  varying float vStar;
  varying float vGrown;
  varying float vSize;
  varying float vRoom;
  void main() {
    vBand = band;
    vStar = star;
    vGrown = grown;
    vSize = mix(dot, ${MARK.toFixed(1)}, grown) * pixelRatio;
    vRoom = mix(1.0, ${ROOM.toFixed(1)}, grown);
    gl_PointSize = vSize * vRoom;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// A dot, opening into the mark as it grows, in units of half the mark's width. With `others` at 0
// only a whole mark is drawn: the one picked, while another kind's topic is open (`topicMarks.ts`).
const FRAGMENT = /* glsl */ `
  uniform float opacity;
  uniform float others;
  uniform float dot;
  uniform vec3 colour;
  uniform vec3 starColour;
  varying float vBand;
  varying float vStar;
  varying float vGrown;
  varying float vSize;
  varying float vRoom;
  void main() {
    vec2 at = (gl_PointCoord - 0.5) * 2.0 * vRoom;
    float out_ = length(at);
    // One device pixel: every edge is softened over about that much.
    float pixel = 2.0 / vSize;
    // A glint is too small for a soft edge: it is drawn crisp, and whole.
    float glint = (1.0 - vGrown) * step(dot, ${GLINT_UP_TO.toFixed(1)});
    float edge = mix(2.0, 1.0, glint) / vSize;
    float rim = mix(dot, ${DOT_UP_TO.toFixed(1)}, vGrown) / mix(dot, ${MARK.toFixed(1)}, vGrown);
    float disc = (1.0 - smoothstep(rim - 2.0 * edge, rim, out_)) * mix(0.75, 1.0, glint);
    // The ring of light, and the band in front of it, turned by 20 degrees: level, it is a hat.
    float ring = clamp(0.5 - (abs(out_ - 0.53) - 0.085) / pixel, 0.0, 1.0);
    vec2 reach = vec2(0.98, 0.1);
    vec2 along = mat2(0.94, 0.342, -0.342, 0.94) * at;
    vec2 across = along / reach;
    float round_ = length(across);
    float band = clamp(0.5 - round_ * (round_ - 1.0) / max(length(across / reach), 1e-3) / pixel, 0.0, 1.0);
    // The star it feeds on, over the tip of the band.
    float star = vStar * clamp(0.5 - (length(along - vec2(0.91, 0.0)) - 0.255) / pixel, 0.0, 1.0);
    float light = max(max(ring, band * vBand), star);
    float dark = (1.0 - light) * 0.8 * clamp(0.5 - (out_ - 0.53) / pixel, 0.0, 1.0);
    // Colour and cover together, so that the dot turns into the mark with no seam.
    float whole = smoothstep(0.35, 0.8, vGrown);
    float lit = mix(disc, light, whole);
    float cover = lit + dark * whole;
    if (cover <= 0.0) discard;
    float kept = mix(others, 1.0, step(0.995, vGrown));
    gl_FragColor = vec4(mix(colour, starColour, star * whole) * lit / cover, cover * opacity * kept);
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

/** Where the marks are on screen, CSS px, for each globe: what else is marked among the stars keeps
 * off them (`systemMarkers.ts`), so that each can be seen and tapped. */
const marked = new WeakMap<HTMLElement, readonly (readonly [number, number])[]>();

/** Say where the marks are drawn over `container`; none while they are glints or away. */
export function keepRoom(
  container: HTMLElement,
  spots: readonly (readonly [number, number])[],
): void {
  marked.set(container, spots);
}

/** Whether a mark and its button at (x, y), CSS px, `half` across from its middle, would lie on a
 * black hole's. */
export function onBlackHole(container: HTMLElement, x: number, y: number, half: number): boolean {
  return (marked.get(container) ?? []).some(
    ([u, v]) => Math.abs(u - x) < MARK / 2 + half && Math.abs(v - y) < MARK / 3 + half,
  );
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
      colour: { value: new Color(COLOUR) },
      starColour: { value: new Color(STAR) },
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
      points.geometry.setAttribute(
        'position',
        new BufferAttribute(new Float32Array(placed.flatMap(({ at }) => at)), 3),
      );
      for (const part of ['band', 'star'] as const) {
        const drawn = new Float32Array(holes.map(({ kind }) => SHAPES[kind][part]));
        points.geometry.setAttribute(part, new BufferAttribute(drawn, 1));
      }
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
