/**
 * A body in space as light and dust (#2038), the form a close-up draws it in: its disc as maps
 * seen face on, each layer spread up and down by a profile, as radiative-transfer models of
 * galaxies build theirs from pictures (Nersesian et al. 2020, after De Looze et al. 2014), and its
 * rounder part, a bulge or a whole galaxy, as flattened Gaussians (`gaussians.ts`).
 *
 * Light is in its picture's own linear units, so that seen from Earth it gives the picture back.
 * Lengths are in kiloparsecs (kpc), in the body's own frame: x and y in its plane, z along its
 * axis. `trace` follows one ray through it, light given off and dimmed by dust on the way, step by
 * step as the GPU does (`features/milkyWay/volumePass.ts`), for the tests to check it by.
 *
 * Pure: no DOM.
 */

import { spaceLight, type Gaussian, type Triple, nth } from './gaussians';

/** How a layer spreads up and down from its plane: falling off as e^(−|z|/height), or even
 * through a slab `thickness` thick. Either holds the layer's whole light or dust. */
export type Profile =
  | { readonly kind: 'exponential'; readonly height: number }
  | { readonly kind: 'slab'; readonly thickness: number };

/** How much of the layer lies below height `z`, 0 to 1. */
export function below(profile: Profile, z: number): number {
  if (profile.kind === 'slab')
    return Math.min(1, Math.max(0, (z + profile.thickness / 2) / profile.thickness));
  const fall = 0.5 * Math.exp(-Math.abs(z) / profile.height);
  return z < 0 ? fall : 1 - fall;
}

/** How much of the layer there is per kpc of height at `z`. */
export function layerAt(profile: Profile, z: number): number {
  if (profile.kind === 'slab')
    return Math.abs(z) <= profile.thickness / 2 ? 1 / profile.thickness : 0;
  return Math.exp(-Math.abs(z) / profile.height) / (2 * profile.height);
}

/** How far from the plane the layer reaches: past this, under a thousandth of it is left. */
export function reach(profile: Profile): number {
  return profile.kind === 'slab' ? profile.thickness / 2 : 7 * profile.height;
}

/** How much of the layer a straight piece of ray from height `z0` to `z1`, `length` long,
 * passes through, per kpc of the layer's own face-on amount: exact for any slope, so a layer
 * thinner than a step is not missed. */
export function crossed(profile: Profile, z0: number, z1: number, length: number): number {
  const rise = z1 - z0;
  const scale = profile.kind === 'slab' ? profile.thickness : profile.height;
  if (Math.abs(rise) < 1e-4 * scale) return layerAt(profile, (z0 + z1) / 2) * length;
  return ((below(profile, z1) - below(profile, z0)) / rise) * length;
}

/** A disc seen face on: `size` texels a side over ±`extent` kpc, `channels` values a texel. */
export interface FaceMap {
  readonly size: number;
  readonly extent: number;
  readonly channels: number;
  readonly values: Float32Array;
}

/** The map's values at (x, y), between its texels' centres as the GPU's linear filter reads
 * them; nothing outside it. */
export function readMap(map: FaceMap, x: number, y: number, into: number[]): void {
  const { size, extent, channels, values } = map;
  const u = ((x + extent) / (2 * extent)) * size - 0.5;
  const v = ((y + extent) / (2 * extent)) * size - 0.5;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fu = u - i;
  const fv = v - j;
  for (let c = 0; c < channels; c++) into[c] = 0;
  const corners = [
    [i, j, (1 - fu) * (1 - fv)],
    [i + 1, j, fu * (1 - fv)],
    [i, j + 1, (1 - fu) * fv],
    [i + 1, j + 1, fu * fv],
  ] as const;
  for (const [ci, cj, weight] of corners) {
    if (ci < 0 || cj < 0 || ci >= size || cj >= size || weight === 0) continue;
    const at = (cj * size + ci) * channels;
    for (let c = 0; c < channels; c++) into[c] = nth(into, c) + weight * nth(values, at + c);
  }
}

/** Where a body is and how it is turned: its centre in millions of light-years from Earth, and
 * its own x, y and z axes as J2000 unit vectors. */
export interface Frame {
  readonly centre: Triple;
  readonly axes: readonly [Triple, Triple, Triple];
}

/** A body's light and dust. */
export interface BodyVolume {
  readonly id: string;
  readonly frame: Frame;
  /** Its disc's light per unit area seen face on (RGB): its older stars, and its young ones,
   * which lie in a thinner layer. */
  readonly old: FaceMap | null;
  readonly young: FaceMap | null;
  /** How much its dust dims green light, through the whole layer face on. */
  readonly dust: FaceMap | null;
  /** Local height of the thin disc in kpc. The diffuse population bends half as far. */
  readonly bumps?: FaceMap;
  /** Taper the fitted halo before its bounding box becomes visible. */
  readonly fadeRadius?: number;
  /** How much its dust dims each channel, for one in green. */
  readonly reddening: Triple;
  readonly layers: { readonly old: Profile; readonly young: Profile; readonly dust: Profile };
  /** Its rounder part, in space. */
  readonly round: readonly Gaussian[];
  /** Half its box along its own axes: nothing of it is drawn outside. */
  readonly box: Triple;
  /** How close to its centre the steps along a ray crowd together. */
  readonly focus: number;
  /** Its maps have fine detail that long, grazing steps would miss: they are read coarser there,
   * and a coarse grid of the body stands in while the view moves. Always so with `bumps`. */
  readonly filtered?: boolean;
  /** How bright it is seen edge on, for what its long paths would add up to; 1 if not given. For a
   * body whose dust is not drawn, which would dim it there, or one too bright to show. */
  readonly edgeLight?: number;
  /** A stand-in for a body really much nearer or farther, only seen here from Earth: it fades as
   * the view turns off our line of sight. */
  readonly onOurLine?: boolean;
}

/** What gets out of a body along a ray: its light, and how much of what is behind it. */
export interface Traced {
  readonly light: Triple;
  readonly through: Triple;
}

/** Where a ray from `eye` along `direction` (unit) is inside the box ±`box`: from, to. */
export function inBox(
  box: Triple,
  eye: Triple,
  direction: Triple,
): readonly [number, number] | null {
  let near = 0;
  let far = Infinity;
  for (let axis = 0; axis < 3; axis++) {
    const d = nth(direction, axis);
    const e = nth(eye, axis);
    const half = nth(box, axis);
    if (Math.abs(d) < 1e-12) {
      if (Math.abs(e) > half) return null;
      continue;
    }
    const a = (-half - e) / d;
    const b = (half - e) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return far > near ? [near, far] : null;
}

/** The step boundaries along a ray from `near` to `far`: crowded round `middle`, spreading out
 * as sinh does `focus` away from it, so a body's bright centre is not stepped over. */
export function stepsAlong(
  near: number,
  far: number,
  middle: number,
  focus: number,
  steps: number,
): number[] {
  const from = Math.asinh((near - middle) / focus);
  const to = Math.asinh((far - middle) / focus);
  return Array.from({ length: steps + 1 }, (_, index) =>
    index === steps ? far : middle + focus * Math.sinh(from + ((to - from) * index) / steps),
  );
}

/** Light and dust in one piece of ray, from `t0` to `t1`, read at `at` within it. */
/** Where along a piece of ray from `t0` to `t1` its disc is read: where it crosses the disc's
 * plane, or the end nearer it, where its thin layers are; at `at` for a ray along the plane. */
export function discAt(
  eyeZ: number,
  directionZ: number,
  t0: number,
  t1: number,
  at: number,
): number {
  if (Math.abs(directionZ * (t1 - t0)) < 1e-3) return at;
  return Math.min(t1, Math.max(t0, -eyeZ / directionZ));
}

/** Light and dust in one piece of ray, from `t0` to `t1`, its rounder part read at `at`. */
function piece(
  body: BodyVolume,
  eye: Triple,
  direction: Triple,
  t0: number,
  t1: number,
  at: number,
): { light: number[]; depth: number } {
  const point = (t: number) => [0, 1, 2].map((axis) => nth(eye, axis) + nth(direction, axis) * t);
  const [x = 0, y = 0, z = 0] = point(at);
  const [dx = 0, dy = 0] = point(
    body.layers.dust.kind === 'slab' ? discAt(eye[2], direction[2], t0, t1, at) : at,
  );
  const z0 = nth(eye, 2) + nth(direction, 2) * t0;
  const z1 = nth(eye, 2) + nth(direction, 2) * t1;
  const length = t1 - t0;
  const value = [0, 0, 0];
  if (body.bumps) readMap(body.bumps, dx, dy, value);
  const shift = nth(value, 0);
  const share = (profile: Profile, bend: number) => crossed(profile, z0 - bend, z1 - bend, length);
  const light = discLight(body, dx, dy, share, shift);
  const radius = Math.hypot(x, y);
  for (let c = 0; c < 3; c++)
    light[c] = nth(light, c) + spaceLight(body.round, radius, z, c) * length;
  if (body.fadeRadius !== undefined) {
    const t = Math.min(1, Math.max(0, (body.fadeRadius - Math.hypot(radius, z)) / 3));
    for (let c = 0; c < 3; c++) light[c] = nth(light, c) * t * t * (3 - 2 * t);
  }
  let depth = 0;
  if (body.dust !== null) {
    readMap(body.dust, dx, dy, value);
    depth = nth(value, 0) * share(body.layers.dust, shift);
  }
  return { light, depth };
}

/** The disc's light at (`x`, `y`) in its plane, each layer's times the `share` of its profile a
 * piece of ray crosses. */
function discLight(
  body: BodyVolume,
  x: number,
  y: number,
  share: (profile: Profile, bend: number) => number,
  shift: number,
): number[] {
  const light = [0, 0, 0];
  const value = [0, 0, 0];
  const layers: [FaceMap | null, Profile][] = [
    [body.old, body.layers.old],
    [body.young, body.layers.young],
  ];
  for (const [map, profile] of layers) {
    if (map === null) continue;
    readMap(map, x, y, value);
    const part = share(profile, map === body.old ? shift * 0.5 : shift);
    for (let c = 0; c < 3; c++) light[c] = nth(light, c) + nth(value, c) * part;
  }
  return light;
}

/** A ray's pieces through a body, front to back: the light each gives off (RGB, three values a
 * piece) and how deep its dust is in green light. */
export interface Marched {
  readonly light: Float64Array;
  readonly depth: Float64Array;
}

/** Steps a ray from `eye` along unit `direction` (the body's frame, kpc) through `body` in
 * `steps` pieces, each read `jitter` of the way along it. */
export function march(
  body: BodyVolume,
  eye: Triple,
  direction: Triple,
  steps = 48,
  jitter = 0.5,
): Marched {
  const light = new Float64Array(steps * 3);
  const depth = new Float64Array(steps);
  const span = inBox(body.box, eye, direction);
  if (span === null) return { light, depth };
  const [near, far] = span;
  const closest = -(eye[0] * direction[0] + eye[1] * direction[1] + eye[2] * direction[2]);
  const middle = Math.min(far, Math.max(near, closest));
  const marks = stepsAlong(near, far, middle, body.focus, steps);
  for (let index = 0; index < steps; index++) {
    const t0 = nth(marks, index);
    const t1 = nth(marks, index + 1);
    const got = piece(body, eye, direction, t0, t1, t0 + jitter * (t1 - t0));
    for (let c = 0; c < 3; c++) light[index * 3 + c] = nth(got.light, c);
    depth[index] = got.depth;
  }
  return { light, depth };
}

/** What gets out of a marched ray, its dust `dustScale` times as deep: light given off, each bit
 * dimmed by the dust in front of it, and how much of what is behind gets through. */
export function gather({ light, depth }: Marched, reddening: Triple, dustScale = 1): Traced {
  const out = [0, 0, 0];
  const through = [1, 1, 1];
  for (let index = 0; index < depth.length; index++) {
    for (let c = 0; c < 3; c++) {
      const tau = nth(depth, index) * dustScale * nth(reddening, c);
      // Light given off through the piece, each bit dimmed by the dust after it in the piece.
      const escape = tau > 1e-6 ? (1 - Math.exp(-tau)) / tau : 1 - tau / 2;
      out[c] = nth(out, c) + nth(through, c) * nth(light, index * 3 + c) * escape;
      through[c] = nth(through, c) * Math.exp(-tau);
    }
  }
  return { light: out as unknown as Triple, through: through as unknown as Triple };
}

/** What gets out of `body` along a ray from `eye` along unit `direction` (its frame, kpc). */
export function trace(
  body: BodyVolume,
  eye: Triple,
  direction: Triple,
  steps = 48,
  jitter = 0.5,
): Traced {
  return gather(march(body, eye, direction, steps, jitter), body.reddening);
}

/**
 * How much of a layer of stars' light gets out through dust mixed in with it, seen `mu` (the
 * cosine of the angle) from its axis, the dust `tau` deep through its whole layer face on.
 */
export function mixedThrough(stars: Profile, dust: Profile, tau: number, mu: number): number {
  const top = Math.max(reach(stars), reach(dust));
  const count = 600;
  const dz = (2 * top) / count;
  let sum = 0;
  for (let index = 0; index < count; index++) {
    const z = -top + (index + 0.5) * dz;
    // Seen from above: the dust over this height dims it.
    sum += layerAt(stars, z) * Math.exp((-tau / mu) * (1 - below(dust, z))) * dz;
  }
  return sum;
}

/** The light of a body's rounder part in space on a grid, for the GPU to read: `size` by `size`
 * texels over radius 0 to `radius` and height 0 to `height`, each spaced as the square of its
 * place, so the centre has the most of them; the logarithm of each channel, and 1 in the fourth. */
export function roundTable(
  round: readonly Gaussian[],
  size: number,
  radius: number,
  height: number,
): Float32Array {
  const values = new Float32Array(size * size * 4);
  // Far too faint to see, whatever the brightest is: a floor set by a very narrow, very bright
  // Gaussian at the centre would light the whole box.
  const floor = 1e-30;
  for (let row = 0; row < size; row++) {
    const z = ((row + 0.5) / size) ** 2 * height;
    for (let column = 0; column < size; column++) {
      const r = ((column + 0.5) / size) ** 2 * radius;
      const at = (row * size + column) * 4;
      for (let c = 0; c < 3; c++)
        values[at + c] = Math.log(Math.max(spaceLight(round, r, z, c), floor));
      values[at + 3] = 1;
    }
  }
  return values;
}
