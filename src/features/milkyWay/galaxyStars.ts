/**
 * How the Galaxy's stars are drawn (`galaxyLayer.ts` says when, and where): as light with dust in
 * it (`galaxyLight.ts`, #2342) where the browser can, seen from outside the disc and fading away
 * in among its stars; otherwise, and round the black hole at the centre, as points.
 *
 * The points are two clouds: the old stars, the discs and the bulge, always; and the patterns,
 * the young stars along the arms and the long bar, as far back as their pattern speeds hold
 * (`patternsShown`). Each point is a fixed size on screen, its colour its population's: old stars
 * warm, the bulge's and the bar's oldest orange, the young stars blue.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Group,
  type Material,
  NormalBlending,
  Points,
  PointsMaterial,
  Matrix4,
  type PerspectiveCamera,
} from 'three';
import {
  galaxyModel,
  patternsShown,
  positionsAt,
  type GalaxyModel,
  type Population,
} from '../../astro/galaxyModel';
import type { LayerHost } from '../../globe/layerHost';
import { centreGlow } from './galaxyGlow';
import { canDrawLight, galaxyLight, outside, type GalaxyLight } from './galaxyLight';
import { greyed } from './knownGrey';

/** Each population's colour, linear RGB, and how bright its points are drawn. */
const COLOURS: Readonly<Record<Population, readonly [number, number, number]>> = {
  thin: [1.0, 0.93, 0.8],
  thick: [1.0, 0.82, 0.62],
  bulge: [1.0, 0.72, 0.45],
  bar: [1.0, 0.75, 0.5],
  young: [0.62, 0.76, 1.0],
};
const BRIGHTNESS: Readonly<Record<Population, number>> = {
  // The old stars, drawn over one another: their colour as it is.
  thin: 0.75,
  thick: 0.55,
  bulge: 0.85,
  // The patterns' light adds up: the bar, many points on a small patch, dim each.
  bar: 0.1,
  young: 0.65,
};

/** Which points go in which cloud: the patterns are the young stars and the bar. */
const PATTERNS = new Set<Population>(['young', 'bar']);

/** One cloud: the indices of the model's points it holds, its geometry and its points. */
function cloud(model: GalaxyModel, holds: (kind: Population) => boolean, additive: boolean) {
  const indices: number[] = [];
  const colours: number[] = [];
  model.points.forEach(({ population }, index) => {
    if (!holds(population)) return;
    indices.push(index);
    const [r, g, b] = COLOURS[population];
    const brightness = BRIGHTNESS[population];
    colours.push(r * brightness, g * brightness, b * brightness);
  });
  const positions = new Float32Array(indices.length * 3);
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(positions, 3);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  const material = new PointsMaterial({
    size: 1.2,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    // The young stars' light adds up; the old stars, so many at the centre, are drawn over one
    // another, or the bulge would be one white blot.
    blending: additive ? AdditiveBlending : NormalBlending,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    material,
    /** Lay its points out from the whole model's positions. */
    place(all: Float32Array): void {
      indices.forEach((index, at) => {
        positions.set(all.subarray(index * 3, index * 3 + 3), at * 3);
      });
      position.needsUpdate = true;
    },
  };
}

/**
 * The points' look while colour says how we know it (#2339): grey, the patterns one grey drawn
 * over itself, for their light adds up to white; and the mark of the measured stars standing out
 * on it (`measuredMark.css`).
 */
function knownLook(host: LayerHost, old: Material, patterns: Material, glow: Material) {
  const grey = greyed([
    { material: old, kept: 0.6 },
    { material: patterns, flat: 0.55 },
    { material: glow, kept: 0.35 },
  ]);
  return (known: boolean): void => {
    grey(known);
    host.container.toggleAttribute('data-known', known);
  };
}

/** How bright the old stars and the arms are left, as the open topic asks. */
interface Brightness {
  readonly old: number;
  readonly arms: number;
}

/** What the drawing is told of the moment shown. */
interface Shown {
  readonly ma: number;
  readonly atCentre?: boolean;
  readonly followingWave?: boolean;
}

interface GalaxyStars {
  /** Lay every star out `ma` million years ago. */
  place(ma: number): void;
  /** How much shows, 0 to 1, the old stars and the arms each dimmed as the open topic asks. */
  show(share: number, dimmed: Brightness, input: Shown | null): void;
  /** Colour says how we know it: the model in grey. */
  known(known: boolean): void;
  /** Draw the light, if that is how they are drawn, over the frame. */
  draw(flare?: PerspectiveCamera | null): void;
}

/** The stars, added to `group`, which places them. */
export function galaxyStars(host: LayerHost, group: Group): GalaxyStars {
  const model = galaxyModel();
  const all = new BufferAttribute(new Float32Array(model.count * 3), 3);
  const old = cloud(model, (kind) => !PATTERNS.has(kind), false);
  const patterns = cloud(model, (kind) => PATTERNS.has(kind), true);
  const glow = centreGlow();
  group.add(old.points, patterns.points, glow);
  const look = knownLook(host, old.material, patterns.material, glow.material);
  // Made when the Galaxy first shows; null where the browser cannot, and the points stay.
  let light: GalaxyLight | null | undefined;
  let grey = false;
  let share = 0;
  let dimmed: Brightness = { old: 1, arms: 1 };
  let patternsNow = 0;
  let inside = false;
  /** How far out of the disc the camera is, 0 to 1. */
  let out = 1;

  /** The points, as much of them as show: all where there is no light; with it, inside the disc
   * on the way to the centre or with a wave, as the light fades away. */
  function asPoints(): void {
    const points = share * (!light ? 1 : inside ? 1 - out : 0);
    old.points.visible = patterns.points.visible = points > 0;
    glow.visible = !light && !inside;
    old.material.opacity = points * dimmed.old;
    glow.material.opacity = points * 0.8 * dimmed.old;
    patterns.material.opacity = points * dimmed.arms * patternsNow;
  }

  return {
    place(ma) {
      positionsAt(model, ma, all.array as Float32Array);
      all.needsUpdate = true;
      old.place(all.array as Float32Array);
      patterns.place(all.array as Float32Array);
      if (light === undefined)
        light = canDrawLight(host.container) ? galaxyLight(host, model, all, ma) : null;
      else light?.moved(ma);
    },
    show(to, brightness, input) {
      share = to;
      dimmed = brightness;
      patternsNow = input === null ? 0 : patternsShown(input.ma);
      inside = input?.atCentre === true || input?.followingWave === true;
      asPoints();
    },
    known(known) {
      grey = known;
      look(known);
    },
    draw(flare) {
      host.container.toggleAttribute('data-flare-disc', Boolean(light && group.visible && flare));
      if (!light || !group.visible) return;
      if (flare) {
        light.draw(flare, new Matrix4(), 0.78, [1, 1, 1, 1, 1], false);
        return;
      }
      const from = outside(host.camera, group.matrix);
      if (inside && from !== out) host.requestRender();
      out = from;
      asPoints();
      const arms = dimmed.arms * patternsNow;
      // In the order of `POPULATIONS`: the discs, the bulge, the bar, the young stars.
      const groups = [dimmed.old, dimmed.old, dimmed.old, Math.min(dimmed.old, arms), arms];
      if (share * out > 0) light.draw(host.camera, group.matrix, share * out, groups, grey);
    },
  };
}
