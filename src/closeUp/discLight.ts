/**
 * A disc galaxy's light and dust from its picture (#2038), as radiative-transfer models build
 * theirs (Nersesian et al. 2020): the picture turned face on by the disc's tilt, its bulge taken
 * out as a flattened Sérsic profile, and what is left split into layers.
 *
 * - Dark, reddened lanes are dust: the starlight there is filled back in from round about, and
 *   the dust made as deep as it must be to dim it to what the picture shows, the stars mixed
 *   through it (`mixedThrough`) and a body behind dimmed by all of it.
 * - What is brighter than round about is young stars, in their thinner layer; the rest is older
 *   stars.
 *
 * So, seen from Earth, the disc gives its picture back; from elsewhere its thickness shows.
 *
 * Pure: no DOM.
 */

import { scaled, skyLight, type Gaussian, type Triple, nth } from './gaussians';
import {
  blur,
  dot,
  luminance,
  pixelOf,
  readPicture,
  toWorld,
  type Picture,
  type PicturePlace,
} from './pictureSpace';
import { mixedThrough, type FaceMap, type Frame, type Profile } from './volume';

/** How much of a disc's map, out from its middle, fades to its edge. */
const EDGE_FADE = 1 / 6;

export interface DiscRecipe {
  /** The maps' texels a side, and their half-width, kpc. */
  readonly size: number;
  readonly extent: number;
  readonly layers: { readonly old: Profile; readonly young: Profile; readonly dust: Profile };
  /** How far round about a texel is looked at to fill a dust lane, kpc. */
  readonly smoothing: number;
  /** The bulge's shape, brightness 1 at its half-light radius, the disc's own centre and axes;
   * `bulgeRadius` its half-light radius, kpc. */
  readonly bulge?: readonly Gaussian[];
  readonly bulgeRadius?: number;
  /** Take no light to be dimmed by dust: for a picture in light that dust lets through. */
  readonly clear?: boolean;
  /** The light of a body behind the disc as seen from Earth through point `world`, per unit
   * area on the sky (RGB). */
  readonly behind?: (world: Triple) => Triple;
}

export interface DiscLight {
  readonly old: FaceMap;
  readonly young: FaceMap;
  readonly dust: FaceMap;
  readonly reddening: Triple;
  readonly bulge: Gaussian[];
}

/** The deepest dust a texel is given, face on, in green light. */
const DEEPEST = 8;

/** How the disc is seen from Earth: the cosine of its tilt, and its tilt. */
function seenFrom(frame: Frame): { readonly mu: number; readonly tilt: number } {
  const out = Math.hypot(...frame.centre);
  const mu = Math.abs(dot(frame.axes[2], frame.centre) / out);
  return { mu, tilt: Math.acos(Math.min(1, mu)) };
}

/** The picture's light at each texel of the disc face on (RGB), as seen from Earth. */
function faceOn(
  picture: Picture,
  place: PicturePlace,
  frame: Frame,
  size: number,
  extent: number,
): Float32Array {
  const values = new Float32Array(size * size * 3);
  const value = [0, 0, 0];
  for (let row = 0; row < size; row++) {
    const y = ((row + 0.5) / size) * 2 * extent - extent;
    for (let column = 0; column < size; column++) {
      const x = ((column + 0.5) / size) * 2 * extent - extent;
      const [px, py] = pixelOf(place, picture, toWorld(frame, x, y, 0));
      readPicture(picture, px, py, value);
      for (let c = 0; c < 3; c++) values[(row * size + column) * 3 + c] = nth(value, c);
    }
  }
  return values;
}

/** The texel's place in the disc, kpc. */
function texelAt(index: number, size: number, extent: number): readonly [number, number] {
  const x = (((index % size) + 0.5) / size) * 2 * extent - extent;
  const y = ((Math.floor(index / size) + 0.5) / size) * 2 * extent - extent;
  return [x, y];
}

/** A low share of the values, the `share`-th of the way up. */
function quantile(values: number[], share: number): number {
  const sorted = values.slice().sort((a, b) => a - b);
  return nth(sorted, Math.min(sorted.length - 1, Math.floor(share * sorted.length)));
}

/** A texel's light, its three channels summed by brightness. */
const texelLight = (seen: Float32Array, at: number) =>
  luminance(nth(seen, at), nth(seen, at + 1), nth(seen, at + 2));

/** The bulge's light on each texel, for one unit of it; how many times the bulge would fit under
 * the picture near its centre, texel by texel; and the picture's light at its very core. */
function bulgeShape(
  seen: Float32Array,
  recipe: DiscRecipe,
  bulge: readonly Gaussian[],
  tilt: number,
) {
  const { bulgeRadius = 1, size, extent } = recipe;
  const across = Math.cos(tilt);
  const shape = new Float32Array(size * size);
  const ratios: number[] = [];
  const core = [0, 0, 0];
  for (let index = 0; index < size * size; index++) {
    const [x, y] = texelAt(index, size, extent);
    const value = skyLight(bulge, tilt, x, y * across);
    shape[index] = value;
    const radius = Math.hypot(x, y);
    if (radius < 2 * bulgeRadius && value > 0) ratios.push(texelLight(seen, index * 3) / value);
    if (radius < bulgeRadius / 2)
      for (let c = 0; c < 3; c++) core[c] = nth(core, c) + nth(seen, index * 3 + c);
  }
  return { shape, ratios, core };
}

/** Takes the bulge's light out of `seen`, as bright as fits under the picture near its centre;
 * gives the bulge with its light. */
function takeBulge(seen: Float32Array, recipe: DiscRecipe, tilt: number): Gaussian[] {
  const { bulge } = recipe;
  if (bulge === undefined) return [];
  const { shape, ratios, core } = bulgeShape(seen, recipe, bulge, tilt);
  const strength = 0.9 * quantile(ratios, 0.1);
  const brightness = Math.max(1e-12, luminance(nth(core, 0), nth(core, 1), nth(core, 2)));
  const colour = core.map((value) => (strength * value) / brightness);
  seen.forEach((value, at) => {
    seen[at] = Math.max(0, value - nth(colour, at % 3) * nth(shape, Math.floor(at / 3)));
  });
  return scaled(bulge, colour as unknown as Triple);
}

/** `seen`, softened channel by channel over `radius` texels. */
function softened(seen: Float32Array, size: number, radius: number): Float32Array {
  const out = new Float32Array(seen.length);
  for (let c = 0; c < 3; c++) {
    const channel = Float32Array.from({ length: size * size }, (_, index) =>
      nth(seen, index * 3 + c),
    );
    blur(channel, size, size, radius);
    channel.forEach((value, index) => {
      out[index * 3 + c] = value;
    });
  }
  return out;
}

/** How much redder than round about a texel is: positive in a dust lane. */
function redder(seen: Float32Array, round: Float32Array, at: number): number {
  const ratio = (c: number) =>
    Math.max(1e-6, nth(seen, at + c)) / Math.max(1e-6, nth(round, at + c));
  return Math.log(ratio(0) / ratio(2));
}

/** How much more each channel is dimmed than green in the picture's darkest reddened lanes,
 * as its dust is seen to do; even where too few are seen. */
function measuredReddening(seen: Float32Array, round: Float32Array, size: number): Triple {
  const ratios: [number[], number[]] = [[], []];
  for (let index = 0; index < size * size; index++) {
    const at = index * 3;
    const green = nth(seen, at + 1) / Math.max(1e-9, nth(round, at + 1));
    if (nth(round, at + 1) < 1e-4 || green > 0.7 || green <= 0.05 || redder(seen, round, at) < 0.1)
      continue;
    for (const [slot, c] of [
      [0, 0],
      [1, 2],
    ] as const) {
      const ratio = nth(seen, at + c) / Math.max(1e-9, nth(round, at + c));
      if (ratio > 0) ratios[slot].push(Math.log(ratio) / Math.log(green));
    }
  }
  if (ratios[0].length < 50) return [1, 1, 1];
  const clamp = (value: number) => Math.min(2.5, Math.max(0.4, value));
  return [clamp(quantile(ratios[0], 0.5)), 1, clamp(quantile(ratios[1], 0.5))];
}

/** How much starlight gets out through its own dust, by depth: a table and its reader. */
function throughTable(recipe: DiscRecipe, mu: number) {
  const count = 96;
  const depths = Array.from({ length: count }, (_, index) => DEEPEST * (index / (count - 1)) ** 2);
  const values = depths.map((tau) => mixedThrough(recipe.layers.old, recipe.layers.dust, tau, mu));
  return (tau: number): number => {
    const place = Math.sqrt(Math.min(DEEPEST, Math.max(0, tau)) / DEEPEST) * (count - 1);
    const index = Math.min(count - 2, Math.floor(place));
    const fraction = place - index;
    return nth(values, index) * (1 - fraction) + nth(values, index + 1) * fraction;
  };
}

/** The dust depth at which `behind`, dimmed by all of it, and `own`, mixed through it, sum to
 * `seen`; and how much of `own` there must be if even the deepest dust is not enough. */
function solveDepth(
  seen: number,
  own: number,
  behind: number,
  through: (tau: number) => number,
  mu: number,
) {
  const total = (tau: number) => behind * Math.exp(-tau / mu) + own * through(tau);
  if (total(0) <= seen) return 0;
  let low = 0;
  let high = DEEPEST;
  if (total(high) >= seen) return high;
  for (let step = 0; step < 30; step++) {
    const mid = (low + high) / 2;
    if (total(mid) > seen) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** Light and dust of a texel: its own light seen from Earth, young share, dust depth. */
function texel(
  seen: Float32Array,
  round: Float32Array,
  behind: Triple,
  at: number,
  context: {
    through: (tau: number) => number;
    mu: number;
    reddening: Triple;
    clear: boolean;
  },
) {
  const { through, mu, reddening, clear } = context;
  const green = nth(seen, at + 1);
  const roundGreen = nth(round, at + 1);
  const dark = !clear && roundGreen > 1e-5 && green < roundGreen;
  // How sure it is that a darker texel is darkened by dust, by how much redder it is.
  const redness = dark ? redder(seen, round, at) : 0;
  const dusty = Math.min(1, Math.max(0, (redness - 0.02) / 0.18));
  const filled = green + dusty * Math.max(0, roundGreen - green);
  const tau =
    dusty > 0 ? solveDepth(green, Math.max(0, filled - behind[1]), behind[1], through, mu) : 0;
  const own = [0, 1, 2].map((c) => {
    const depth = tau * nth(reddening, c);
    const left = nth(seen, at + c) - nth(behind, c) * Math.exp(-depth / mu);
    // No brighter than round about, less what is behind: a lane is not a hidden light.
    const filledHere =
      nth(seen, at + c) + dusty * Math.max(0, nth(round, at + c) - nth(seen, at + c));
    const most = 1.5 * Math.max(0, filledHere - nth(behind, c)) + 1e-4;
    return Math.min(most, Math.max(0, left / Math.max(1e-6, through(depth))));
  });
  const bright = luminance(nth(seen, at), green, nth(seen, at + 2));
  const roundBright = luminance(nth(round, at), roundGreen, nth(round, at + 2));
  const young =
    tau === 0 && bright > roundBright ? Math.min(0.85, (bright - roundBright) / bright) : 0;
  return { own, young, tau };
}

/** The disc of `frame` in `picture`, made into layers by `recipe`. */
export function discFromPicture(
  picture: Picture,
  place: PicturePlace,
  frame: Frame,
  recipe: DiscRecipe,
): DiscLight {
  const { size, extent } = recipe;
  const { mu, tilt } = seenFrom(frame);
  const seen = faceOn(picture, place, frame, size, extent);
  const bulge = takeBulge(seen, recipe, tilt);
  const round = softened(
    seen,
    size,
    Math.max(1, Math.round((recipe.smoothing / (2 * extent)) * size)),
  );
  const reddening = measuredReddening(seen, round, size);
  const context = {
    through: throughTable(recipe, mu),
    mu,
    reddening,
    clear: recipe.clear ?? false,
  };
  const old = new Float32Array(size * size * 3);
  const young = new Float32Array(size * size * 3);
  const dust = new Float32Array(size * size);
  for (let index = 0; index < size * size; index++) {
    const [x, y] = texelAt(index, size, extent);
    const behind: Triple = recipe.behind?.(toWorld(frame, x, y, 0)) ?? [0, 0, 0];
    const got = texel(seen, round, behind, index * 3, context);
    // A disc is round: its map fades out over its last sixth, so its square edge never shows.
    const fade = Math.min(1, Math.max(0, (extent - Math.hypot(x, y)) / (EDGE_FADE * extent)));
    for (let c = 0; c < 3; c++) {
      // Seen from Earth through the disc's tilt; face on it is that much fainter.
      const faceLight = nth(got.own, c) * mu * fade;
      old[index * 3 + c] = faceLight * (1 - got.young);
      young[index * 3 + c] = faceLight * got.young;
    }
    dust[index] = got.tau * fade;
  }
  const map = (values: Float32Array, channels: number): FaceMap => ({
    size,
    extent,
    channels,
    values,
  });
  return { old: map(old, 3), young: map(young, 3), dust: map(dust, 1), reddening, bulge };
}
