/**
 * A galaxy's rounder part from its picture (#2038): its light fitted as flattened Gaussians
 * round its nucleus (Cappellari 2002), each of which, taken to be round about the galaxy's axis
 * and seen at its tilt, gives its depth; and, for a dust ring modelled from its dark band (as De
 * Looze et al. 2012 model the Sombrero's), how deep the dust must be for the picture's band.
 *
 * Pure: no DOM.
 */

import { fitGaussians, skyLight, type Gaussian, type Sample, type Triple, nth } from './gaussians';
import {
  MLY_PER_KPC,
  directionIn,
  dot,
  luminance,
  pixelOf,
  readPicture,
  toFrame,
  toWorld,
  unit,
  worldOf,
  type Picture,
  type PicturePlace,
} from './pictureSpace';
import { gather, march, readMap, type BodyVolume, type FaceMap, type Frame } from './volume';

/** How a body is seen on the sky: its tilt from face on, and its axes there. */
export function skyView(frame: Frame): {
  readonly tilt: number;
  readonly offset: (world: Triple) => readonly [number, number];
} {
  const out = unit(frame.centre);
  const [x, y, z] = frame.axes;
  const tilt = Math.acos(Math.min(1, Math.abs(dot(z, out))));
  const lift = dot(y, out);
  const across = unit([y[0] - out[0] * lift, y[1] - out[1] * lift, y[2] - out[2] * lift]);
  const distance = Math.hypot(...frame.centre);
  /** Where `world` is seen, kpc along the body's long axis and across it. */
  const offset = (world: Triple): readonly [number, number] => {
    const onSphere = unit(world).map((value) => value * distance);
    const shift = onSphere.map(
      (value, axis) => (value - nth(frame.centre, axis)) / MLY_PER_KPC,
    ) as unknown as Triple;
    return [dot(shift, x), dot(shift, across)];
  };
  return { tilt, offset };
}

export interface RoundRecipe {
  /** How far round its nucleus the picture is fitted, kpc on the sky. */
  readonly radius: number;
  /** Pixels between samples. */
  readonly stride: number;
  readonly sigmas: readonly number[];
  readonly qs: readonly number[];
  /** Whether to leave out the sample seen at `world`, `along` and `across` its axes. */
  readonly leaveOut?: (along: number, across: number, world: Triple) => boolean;
  /** How many times to fit again without the samples furthest off. */
  readonly passes?: number;
}

/** The picture's last few percent, which fade: not fitted. */
const EDGE = 0.05;

/** Whether a sample is a star in front: much brighter than those round it. */
function isStar(picture: Picture, x: number, y: number, stride: number, bright: number): boolean {
  const value = [0, 0, 0];
  let sum = 0;
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const) {
    readPicture(picture, x + dx * stride, y + dy * stride, value);
    sum += luminance(nth(value, 0), nth(value, 1), nth(value, 2));
  }
  return bright > 2 * (sum / 4) + 0.002;
}

/** The picture's samples round the body's nucleus, stars in front left out. */
function samplesOf(
  picture: Picture,
  place: PicturePlace,
  frame: Frame,
  recipe: RoundRecipe,
): Sample[] {
  const { offset } = skyView(frame);
  const [cx, cy] = pixelOf(place, picture, frame.centre);
  const [ex, ey] = pixelOf(place, picture, toWorld(frame, recipe.radius, 0, 0));
  const reachPx = 1.2 * Math.hypot(ex - cx, ey - cy) + 1;
  const samples: Sample[] = [];
  const value = [0, 0, 0];
  const { width, height } = picture;
  for (
    let y = Math.max(EDGE * height, cy - reachPx);
    y < Math.min((1 - EDGE) * height, cy + reachPx);
    y += recipe.stride
  )
    for (
      let x = Math.max(EDGE * width, cx - reachPx);
      x < Math.min((1 - EDGE) * width, cx + reachPx);
      x += recipe.stride
    ) {
      const world = worldOf(place, picture, x, y);
      const [along, across] = offset(world);
      if (
        Math.hypot(along, across) > recipe.radius ||
        recipe.leaveOut?.(along, across, world) === true
      )
        continue;
      readPicture(picture, x, y, value);
      const bright = luminance(nth(value, 0), nth(value, 1), nth(value, 2));
      if (Math.hypot(along, across) > 0.3 && isStar(picture, x, y, recipe.stride, bright)) continue;
      samples.push({
        along,
        across,
        light: [nth(value, 0), nth(value, 1), nth(value, 2)],
        weight: 1 / (bright + 0.003),
      });
    }
  return samples;
}

/** The body's rounder part in `picture`, its nucleus and axes `frame`'s, fitted by `recipe`. */
export function roundFromPicture(
  picture: Picture,
  place: PicturePlace,
  frame: Frame,
  recipe: RoundRecipe,
): Gaussian[] {
  const { tilt } = skyView(frame);
  let samples = samplesOf(picture, place, frame, recipe);
  let fitted = fitGaussians(samples, recipe.sigmas, recipe.qs, tilt);
  for (let pass = 0; pass < (recipe.passes ?? 0); pass++) {
    // Light that is not this body's (an arm in front, a lane of dust) is left out of the next fit.
    samples = samples.filter(({ along, across, light }) => {
      const model = skyLight(fitted, tilt, along, across);
      return Math.abs(model - light[1]) <= 0.35 * Math.max(model, light[1]);
    });
    fitted = fitGaussians(samples, recipe.sigmas, recipe.qs, tilt);
  }
  return fitted;
}

/** A ring of dust: its radius and width (kpc), and its share of the ring's dust. */
export interface DustRing {
  readonly radius: number;
  readonly width: number;
  readonly share: number;
}

/**
 * How dense a disc's dust is face on, its largest 1: rings, each a Gaussian in radius holding
 * its share of `ringMass`, and an inner disc falling off over `inner.length` kpc holding
 * `inner.mass`, as De Looze et al. (2012) model the Sombrero's.
 */
export function ringDust(
  rings: readonly DustRing[],
  ringMass: number,
  inner: { readonly length: number; readonly mass: number },
  size: number,
  extent: number,
): FaceMap {
  // Each ring's dust spread over its annulus: the Gaussian's area, integrated outward.
  const areas = rings.map((ring) => {
    let area = 0;
    for (let r = 0.005; r < ring.radius + 6 * ring.width; r += 0.01)
      area += 2 * Math.PI * r * Math.exp(-((r - ring.radius) ** 2) / (2 * ring.width ** 2)) * 0.01;
    return area;
  });
  const profile = (radius: number) => {
    let sum = (inner.mass / (2 * Math.PI * inner.length ** 2)) * Math.exp(-radius / inner.length);
    rings.forEach((ring, index) => {
      const density = (ring.share * ringMass) / nth(areas, index);
      sum += density * Math.exp(-((radius - ring.radius) ** 2) / (2 * ring.width ** 2));
    });
    return sum;
  };
  const values = new Float32Array(size * size);
  let peak = 0;
  for (let index = 0; index < size * size; index++) {
    const x = (((index % size) + 0.5) / size) * 2 * extent - extent;
    const y = ((Math.floor(index / size) + 0.5) / size) * 2 * extent - extent;
    values[index] = profile(Math.hypot(x, y));
    peak = Math.max(peak, nth(values, index));
  }
  for (let index = 0; index < values.length; index++)
    values[index] = nth(values, index) / (peak || 1);
  return { size, extent, channels: 1, values };
}

/** Where a ray from Earth through `world` crosses the plane of `frame` (kpc), and how slanted
 * it is there: how much longer a path through a thin layer is than straight through. */
export function planeCrossing(
  frame: Frame,
  world: Triple,
): { x: number; y: number; slant: number } | null {
  const eye = toFrame(frame, [0, 0, 0]);
  const direction = directionIn(frame, unit(world));
  if (Math.abs(direction[2]) < 1e-6) return null;
  const t = -eye[2] / direction[2];
  return {
    x: eye[0] + direction[0] * t,
    y: eye[1] + direction[1] * t,
    slant: 1 / Math.abs(direction[2]),
  };
}

/** How much of `body`'s dust map a ray from Earth through `world` crosses. */
export function dustCrossed(body: BodyVolume, world: Triple): number {
  const crossing = planeCrossing(body.frame, world);
  if (body.dust === null || crossing === null) return 0;
  const value = [0];
  readMap(body.dust, crossing.x, crossing.y, value);
  return nth(value, 0) * crossing.slant;
}

/** The middle of a list. */
function median(values: number[]): number {
  const sorted = values.slice().sort((a, b) => a - b);
  return nth(sorted, Math.floor(sorted.length / 2));
}

/**
 * How many times deeper `body`'s dust must be, channel by channel, for its band seen from
 * Earth to be as dark as in `picture`: over the pixels `stride` apart within `reach` kpc of its
 * nucleus along its long axis, where its dust lies thickest across the line of sight.
 */
export function dustDepthFor(
  body: BodyVolume,
  picture: Picture,
  place: PicturePlace,
  stride: number,
  reach: number,
): Triple {
  const { offset } = skyView(body.frame);
  const eye = toFrame(body.frame, [0, 0, 0]);
  const found: { world: Triple; column: number }[] = [];
  for (let y = EDGE * picture.height; y < (1 - EDGE) * picture.height; y += stride)
    for (let x = EDGE * picture.width; x < (1 - EDGE) * picture.width; x += stride) {
      const world = worldOf(place, picture, x, y);
      const [along] = offset(world);
      // Only where its dust is in front of its stars: on its nearer side, y < 0.
      const crossing = planeCrossing(body.frame, world);
      if (Math.abs(along) < reach && crossing !== null && crossing.y < 0)
        found.push({ world, column: dustCrossed(body, world) });
    }
  const thickest = Math.max(0, ...found.map(({ column }) => column));
  const value = [0, 0, 0];
  const rays = found
    .filter(({ column }) => column >= 0.3 * thickest && thickest > 0)
    .map(({ world }) => {
      const [px, py] = pixelOf(place, picture, world);
      readPicture(picture, px, py, value);
      return {
        marched: march(body, eye, directionIn(body.frame, unit(world))),
        seen: value.slice(),
      };
    });
  const scales = [0, 1, 2].map((c) => {
    // As deep as makes the band's light, for half its pixels, at most what the picture shows.
    let low = -9;
    let high = 9;
    for (let step = 0; step < 30; step++) {
      const mid = (low + high) / 2;
      const ratio = median(
        rays.map(
          ({ marched, seen }) =>
            nth(gather(marched, [1, 1, 1], Math.exp(mid)).light, c) / Math.max(1e-6, nth(seen, c)),
        ),
      );
      if (ratio > 1) low = mid;
      else high = mid;
    }
    return Math.exp((low + high) / 2);
  });
  const green = nth(scales, 1);
  // Dust dims blue more than red, within what dust is seen to do.
  const relative = (c: number) => Math.min(2.5, Math.max(0.4, nth(scales, c) / green));
  return [green * relative(0), green, green * relative(2)];
}
