/**
 * A picture and the space it shows (#2038): its pixels in linear light, where each pixel looks in
 * space, and where a body seen in it is and how it is turned. A body's frame (`volume.ts`) is
 * set by the angles astronomers measure: its long axis's angle on the sky east of north, how far
 * it is tilted from face on, and which side of it is farther.
 *
 * Positions in space are J2000, in millions of light-years from Earth, as the galaxies' are.
 *
 * Pure: no DOM.
 */

import { nth, type Triple } from './gaussians';
import type { Frame } from './volume';

const DEG = Math.PI / 180;

/** Millions of light-years in a kiloparsec. */
export const MLY_PER_KPC = 3.26156e-3;

export const dot = (a: Triple, b: Triple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (a: Triple, by: number): Triple => [a[0] * by, a[1] * by, a[2] * by];
const add = (a: Triple, b: Triple): Triple => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** The cross product of `a` and `b`. */
export const cross = (a: Triple, b: Triple): Triple => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Triple): Triple => scale(a, 1 / Math.hypot(...a));

/** A picture's pixels as linear light, its sky's own glow taken off: RGB, row by row from the
 * top. */
export interface Picture {
  readonly width: number;
  readonly height: number;
  readonly rgb: Float32Array;
}

function linear(byte: number): number {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** The picture in `rgba` (sRGB bytes, as a canvas gives them), in linear light, less its
 * darkest few percent in each channel: the sky's glow and the camera's floor. */
export function linearPicture(rgba: ArrayLike<number>, width: number, height: number): Picture {
  const table = Float32Array.from({ length: 256 }, (_, byte) => linear(byte));
  const rgb = new Float32Array(width * height * 3);
  const floors = [0, 1, 2].map((channel) => {
    const counts = new Uint32Array(256);
    for (let at = channel; at < width * height * 4; at += 4)
      counts[nth(rgba, at)] = nth(counts, nth(rgba, at)) + 1;
    let seen = 0;
    const enough = 0.03 * width * height;
    for (let byte = 0; byte < 256; byte++) {
      seen += nth(counts, byte);
      if (seen >= enough) return nth(table, byte);
    }
    return 0;
  });
  for (let pixel = 0; pixel < width * height; pixel++)
    for (let c = 0; c < 3; c++)
      rgb[pixel * 3 + c] = Math.max(0, nth(table, nth(rgba, pixel * 4 + c)) - nth(floors, c));
  return { width, height, rgb };
}

/** Where a picture is in space: its middle, and from there to its right and top edges, as
 * `pictureInSpace.ts` places it. */
export interface PicturePlace {
  readonly centre: Triple;
  readonly right: Triple;
  readonly up: Triple;
}

/** Where on the picture (pixels from its top left) the point `world` is seen. */
export function pixelOf(
  place: PicturePlace,
  picture: Picture,
  world: Triple,
): readonly [number, number] {
  const out = unit(place.centre);
  // Along the line of sight onto the picture's plane.
  const onPlane = scale(world, dot(place.centre, out) / dot(world, out));
  const offset = add(onPlane, scale(place.centre, -1));
  const across = dot(offset, place.right) / dot(place.right, place.right);
  const along = dot(offset, place.up) / dot(place.up, place.up);
  return [((across + 1) / 2) * picture.width, ((1 - along) / 2) * picture.height];
}

/** The point on the picture's plane that pixel (`x`, `y`) shows. */
export function worldOf(place: PicturePlace, picture: Picture, x: number, y: number): Triple {
  const across = (x / picture.width) * 2 - 1;
  const along = 1 - (y / picture.height) * 2;
  return add(add(place.centre, scale(place.right, across)), scale(place.up, along));
}

/** How much the picture's last few percent fade, so its frame never shows. */
const EDGE = 0.04;

/** The picture's light at pixel (`x`, `y`), between its pixels' centres; nothing outside it,
 * fading over its last few percent. */
export function readPicture(picture: Picture, x: number, y: number, into: number[]): void {
  const { width, height, rgb } = picture;
  const edge = Math.min(x / width, 1 - x / width, y / height, 1 - y / height) / EDGE;
  const fade = Math.min(1, Math.max(0, edge));
  for (let c = 0; c < 3; c++) into[c] = 0;
  if (fade === 0) return;
  const u = x - 0.5;
  const v = y - 0.5;
  const i = Math.max(0, Math.min(width - 2, Math.floor(u)));
  const j = Math.max(0, Math.min(height - 2, Math.floor(v)));
  const fu = Math.min(1, Math.max(0, u - i));
  const fv = Math.min(1, Math.max(0, v - j));
  for (let c = 0; c < 3; c++) {
    const at = (j * width + i) * 3 + c;
    const top = nth(rgb, at) * (1 - fu) + nth(rgb, at + 3) * fu;
    const bottom = nth(rgb, at + width * 3) * (1 - fu) + nth(rgb, at + width * 3 + 3) * fu;
    into[c] = fade * (top * (1 - fv) + bottom * fv);
  }
}

/** East, north, and straight away from Earth, at `centre` on the sky. */
export function skyAxes(centre: Triple): {
  readonly east: Triple;
  readonly north: Triple;
  readonly out: Triple;
} {
  const out = unit(centre);
  const east = unit([-out[1], out[0], 0]);
  return { east, north: cross(out, east), out };
}

/**
 * The frame of a disc at `centre`: its long axis `angle` degrees east of north on the sky, tilted
 * `tilt` degrees from face on about it, the side `farSide` degrees east of north (that axis's
 * angle ± 90°) away from Earth. x lies along the long axis, y across it in the disc, z along its
 * axis, on the side Earth sees.
 */
export function discFrame(centre: Triple, angle: number, tilt: number, farSide: number): Frame {
  const { east, north, out } = skyAxes(centre);
  const along = add(scale(north, Math.cos(angle * DEG)), scale(east, Math.sin(angle * DEG)));
  const minor = add(scale(north, Math.cos(farSide * DEG)), scale(east, Math.sin(farSide * DEG)));
  // Only the part of the far side's direction square to the long axis counts.
  const across = unit(add(minor, scale(along, -dot(minor, along))));
  const y = add(scale(across, Math.cos(tilt * DEG)), scale(out, Math.sin(tilt * DEG)));
  let z = cross(along, y);
  if (dot(z, out) > 0) z = scale(z, -1);
  const x = cross(y, z);
  return { centre, axes: [x, y, z] };
}

/** The point (`x`, `y`, `z`) kpc in `frame`, in space. */
export function toWorld(frame: Frame, x: number, y: number, z: number): Triple {
  const [ax, ay, az] = frame.axes;
  const offset = add(add(scale(ax, x), scale(ay, y)), scale(az, z));
  return add(frame.centre, scale(offset, MLY_PER_KPC));
}

/** The point `world` in `frame`, kpc. */
export function toFrame(frame: Frame, world: Triple): Triple {
  const offset = scale(add(world, scale(frame.centre, -1)), 1 / MLY_PER_KPC);
  return [dot(offset, frame.axes[0]), dot(offset, frame.axes[1]), dot(offset, frame.axes[2])];
}

/** A direction in space, in `frame`. */
export function directionIn(frame: Frame, direction: Triple): Triple {
  return [
    dot(direction, frame.axes[0]),
    dot(direction, frame.axes[1]),
    dot(direction, frame.axes[2]),
  ];
}

/** Softens `field` (`width` by `height`, one value a cell) in place: three passes of a box
 * `radius` cells out each way, across then down, near enough a Gaussian that wide. */
export function blur(field: Float32Array, width: number, height: number, radius: number): void {
  const line = new Float32Array(Math.max(width, height));
  const pass = (count: number, length: number, at: (index: number, step: number) => number) => {
    for (let index = 0; index < count; index++) {
      for (let repeat = 0; repeat < 3; repeat++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++)
          sum += nth(field, at(index, Math.min(length - 1, Math.max(0, k))));
        for (let step = 0; step < length; step++) {
          line[step] = sum / (2 * radius + 1);
          sum +=
            nth(field, at(index, Math.min(length - 1, step + radius + 1))) -
            nth(field, at(index, Math.max(0, step - radius)));
        }
        for (let step = 0; step < length; step++) field[at(index, step)] = nth(line, step);
      }
    }
  };
  pass(height, width, (row, column) => row * width + column);
  pass(width, height, (column, row) => row * width + column);
}

/** How bright each pixel is to the eye (Rec. 709 weights). */
export function luminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Where the picture is brightest within `radius` pixels of where `near` is seen, softened over
 * a few pixels so that a single star does not win: a galaxy's nucleus. */
export function brightestNear(
  place: PicturePlace,
  picture: Picture,
  near: Triple,
  radius: number,
): Triple {
  const [cx, cy] = pixelOf(place, picture, near);
  const size = 2 * radius + 1;
  const field = new Float32Array(size * size);
  const value = [0, 0, 0];
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++) {
      readPicture(picture, cx - radius + column + 0.5, cy - radius + row + 0.5, value);
      field[row * size + column] = luminance(nth(value, 0), nth(value, 1), nth(value, 2));
    }
  blur(field, size, size, 3);
  let best = 0;
  for (let at = 1; at < field.length; at++) {
    const row = Math.floor(at / size) - radius;
    const column = (at % size) - radius;
    if (row * row + column * column <= radius * radius && nth(field, at) > nth(field, best))
      best = at;
  }
  const x = cx - radius + (best % size) + 0.5;
  const y = cy - radius + Math.floor(best / size) + 0.5;
  return scale(unit(worldOf(place, picture, x, y)), Math.hypot(...near));
}
