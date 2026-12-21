/**
 * Divide the Whirlpool picture between the two bodies and give its dust lanes and knots
 * individual heights. Only the projected light is observed. The small bends and the assignment
 * of light in the overlap are illustrative. All lengths here are in kpc.
 */
import { nth, type Triple } from '../../closeUp/gaussians';
import {
  blur,
  dot,
  pixelOf,
  toWorld,
  unit,
  type Picture,
  type PicturePlace,
} from '../../closeUp/pictureSpace';
import { planeCrossing, skyView } from '../../closeUp/roundLight';
import { readMap, type BodyVolume, type FaceMap } from '../../closeUp/volume';
import type { DiscLight } from '../../closeUp/discLight';

function rise(low: number, high: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

/** The same bends on every visit, coherent across a stretch of arm, a lane and a cluster.
 * Use the remaining part of the young population's vertical variance for its local width. */
function heights(size: number, scale: number): Float32Array {
  let seed = 231;
  const offsets = new Float32Array(size * size);
  for (const [radius, amplitude] of [
    [19, 0.9],
    [6, 0.6],
    [2, 0.35],
  ] as const) {
    const field = Float32Array.from(offsets, () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    });
    blur(field, size, size, radius);
    const rms = Math.sqrt(field.reduce((sum, v) => sum + v * v, 0) / field.length);
    field.forEach((value, i) => {
      offsets[i] = nth(offsets, i) + (value * amplitude * scale) / rms;
    });
  }
  return offsets;
}

/** The smooth fit has already been subtracted. Reproject the remaining light near NGC 5195
 * into its own disc before removing it from M51. Correct the surface brightness for both tilts. */
function residual(
  disc: DiscLight,
  front: BodyVolume,
  back: BodyVolume,
  share: (world: Triple) => number,
): FaceMap {
  const size = 256;
  const extent = 6;
  const values = new Float32Array(size * size * 3);
  const sample = [0, 0, 0];
  const mu = Math.abs(dot(unit(back.frame.centre), back.frame.axes[2]));
  for (let i = 0; i < size * size; i++) {
    const x = ((((i % size) + 0.5) / size) * 2 - 1) * extent;
    const y = (((Math.floor(i / size) + 0.5) / size) * 2 - 1) * extent;
    const world = toWorld(back.frame, x, y, 0);
    const crossing = planeCrossing(front.frame, world);
    if (!crossing) continue;
    const weight = share(world) * mu * crossing.slant;
    for (const map of [disc.old, disc.young]) {
      readMap(map, crossing.x, crossing.y, sample);
      for (let c = 0; c < 3; c++)
        values[i * 3 + c] = nth(values, i * 3 + c) + nth(sample, c) * weight;
    }
  }
  return { size, extent, values, channels: 3 };
}

/** Work on the recipe's private maps in place. Fade with distance from the nucleus and the
 * image footprint, so rotating the galaxy doesn't expose the straight edges of the mosaic. */
export function whirlpoolDepth(
  picture: Picture,
  place: PicturePlace,
  disc: DiscLight,
  front: BodyVolume,
  back: BodyVolume,
  height: number,
): BodyVolume[] {
  const { offset } = skyView(back.frame);
  const share = (world: Triple) => 1 - rise(1.55, 4.35, Math.hypot(...offset(world)));
  const companion = residual(disc, front, back, share);
  const { size, extent } = disc.old;
  const bends = heights(size, height);
  for (let i = 0; i < size * size; i++) {
    const x = ((((i % size) + 0.5) / size) * 2 - 1) * extent;
    const y = (((Math.floor(i / size) + 0.5) / size) * 2 - 1) * extent;
    const radius = Math.hypot(x, y);
    const world = toWorld(front.frame, x, y, 0);
    const [px, py] = pixelOf(place, picture, world);
    const edge = Math.hypot((2 * px) / picture.width - 1, (2 * py) / picture.height - 1);
    const visible = (1 - rise(0.76, 1.12, edge)) * (1 - rise(8.5, 13, radius));
    const keep = (1 - share(world)) * visible;
    for (let c = 0; c < 3; c++) {
      const at = i * 3 + c;
      disc.old.values[at] = nth(disc.old.values, at) * keep;
      disc.young.values[at] = nth(disc.young.values, at) * keep;
    }
    // The foreground lane crosses the companion. Don't transfer that dust to its disc.
    disc.dust.values[i] = nth(disc.dust.values, i) * visible;
    bends[i] = rise(0.5, 4, radius) * Math.min(0.65, Math.max(-0.65, nth(bends, i)));
  }
  const local = { kind: 'exponential', height: height * 0.6 } as const;
  return [
    {
      ...back,
      old: companion,
      layers: { ...back.layers, old: { kind: 'exponential', height: 0.36 } },
      fadeRadius: 7,
    },
    {
      ...front,
      focus: 4,
      bumps: { ...disc.dust, values: bends },
      layers: { ...front.layers, young: local, dust: local },
    },
  ];
}
