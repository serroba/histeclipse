/**
 * A body's picture in space (#2037): a flat sheet at its distance, as large and as turned as the
 * picture is on the sky, its face to Earth, so that from Earth's side it looks as it did to the
 * telescope. Flat, because nothing measures how deep it is: its grades say so (`bodyModels.ts`).
 * Where no picture of a nearby galaxy is placed, a glow fills its outline instead.
 *
 * Pure: no DOM.
 */

import { Vector3 } from 'three';
import type { Projection } from '../../globe/galaxyProjection';
import { NARROW_SIDE_FOV_DEGREES } from '../../globe/projection';
import type { PictureSky } from './famousPictureSources';

const DEG = Math.PI / 180;
const ARCSEC = DEG / 3600;

/** A picture placed in space: millions of light-years from Earth, J2000 axes. */
export interface PlacedPicture {
  /** Its middle. */
  readonly centre: Vector3;
  /** From its middle to its right edge, as seen from Earth. */
  readonly right: Vector3;
  /** From its middle to its top edge. */
  readonly up: Vector3;
  /** Its longer side. */
  readonly extentMly: number;
}

/** The picture `sky` describes, `distanceMly` away. */
export function placePicture(sky: PictureSky, distanceMly: number): PlacedPicture {
  const ra = sky.ra * DEG;
  const dec = sky.dec * DEG;
  const turn = sky.up * DEG;
  const out = new Vector3(
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
  );
  const east = new Vector3(-Math.sin(ra), Math.cos(ra), 0);
  const north = new Vector3().crossVectors(out, east);
  // Its top points `up` east of north; seen from Earth, east is to the left of north.
  const top = north.clone().multiplyScalar(Math.cos(turn)).addScaledVector(east, Math.sin(turn));
  const side = north.clone().multiplyScalar(Math.sin(turn)).addScaledVector(east, -Math.cos(turn));
  const halfWidth = distanceMly * Math.tan((sky.width * ARCSEC) / 2);
  const halfHeight = distanceMly * Math.tan((sky.height * ARCSEC) / 2);
  return {
    centre: out.multiplyScalar(distanceMly),
    right: side.multiplyScalar(halfWidth),
    up: top.multiplyScalar(halfHeight),
    extentMly: 2 * Math.max(halfWidth, halfHeight),
  };
}

/** Its corners, x, y, z each: lower left, lower right, upper left, upper right. */
export function pictureCorners({ centre, right, up }: PlacedPicture): Float32Array {
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].flatMap(([across = 0, along = 0]) => {
    const { x, y, z } = centre.clone().addScaledVector(right, across).addScaledVector(up, along);
    return [x, y, z];
  });
  return new Float32Array(corners);
}

/** How squarely its face is turned to a camera at `eye`: 1 seen from Earth's side straight on,
 * 0 edge on, below 0 from behind. */
export function facing({ centre }: PlacedPicture, eye: Vector3): number {
  const toward = centre.clone().sub(eye);
  const length = toward.length() * centre.length();
  return length === 0 ? 0 : toward.dot(centre) / length;
}

/** 0 below `from`, 1 above `to`, and smoothly between. */
export function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * How many pixels across it is in `view`; 0 where none of it can be seen. What is beside the
 * camera, level with it, has next to no depth, so it would come out as vast, though it is far
 * outside the screen: a galaxy is there twice a day as the view turns with Earth.
 */
export function pictureSize(
  view: Pick<Projection, 'project' | 'stretch' | 'width' | 'height'>,
  { centre, extentMly }: PlacedPicture,
): number {
  const middle = view.project(centre);
  if (middle === null) return 0;
  const size = middle.scale * view.stretch * extentMly;
  const outside = Math.max(-middle.x, middle.x - view.width, -middle.y, middle.y - view.height);
  // A group's bodies, and a glow, reach past its picture's own edge.
  return outside > 2 * size ? 0 : size;
}

/** Below this many pixels across it is no bigger than its marker; by this it has taken over. */
const SMALLEST_PX = 30;
const FULL_PX = 120;

/**
 * How much of it shows, 0 to 1: none while no bigger on screen than the marker, `sizePx`
 * across, all once it is well over that; fading as it turns edge on, none from behind, where
 * a flat sheet would show a mirror image no telescope saw.
 */
export function pictureWeight(sizePx: number, turned: number): number {
  return smoothstep(SMALLEST_PX, FULL_PX, sizePx) * smoothstep(0.1, 0.4, turned);
}

/** How many times its outline's size a glow reaches, as its marker's on the sky does
 * (`neighbourSky.ts`): a galaxy fades out with no edge. */
export const GLOW_REACH = 1.6;

/** How bright a glow is, 0 to 1, `t` of the way from its middle to its edge: whole by a sixth of
 * the way, about half by half way, none at the edge, as its marker's gradient. */
function glowAlpha(t: number): number {
  const half = 0x88 / 255;
  if (t < 0.16) return 1;
  if (t < 0.5) return 1 - ((t - 0.16) / 0.34) * (1 - half);
  return Math.max(0, half * (1 - (t - 0.5) / 0.5));
}

/**
 * The glow that fills a galaxy's outline where no picture of it is placed: white at the middle,
 * `colour` (#rrggbb) by a sixth of the way out, fading to none at the edge. Light only, for the
 * sheet to add to the sky behind it: `size` pixels a side, RGBA.
 */
export function glowPixels(colour: string, size = 64): Uint8Array {
  const tint = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));
  const pixels = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const t = Math.hypot(((column + 0.5) / size) * 2 - 1, ((row + 0.5) / size) * 2 - 1);
      const white = Math.max(0, 1 - t / 0.16);
      const alpha = glowAlpha(t);
      const at = (row * size + column) * 4;
      tint.forEach((value, channel) => {
        pixels[at + channel] = Math.round(alpha * (value + (255 - value) * white));
      });
      pixels[at + 3] = 255;
    }
  }
  return pixels;
}

/** How much of the view's narrower side the picture fills when the camera arrives. */
const FILLED = 0.8;

/** How far from it the camera stands to see it whole, its longer side most of the view's
 * narrower side, in millions of light-years. */
export function pictureStandOff({ extentMly }: PlacedPicture): number {
  return extentMly / (FILLED * 2 * Math.tan((NARROW_SIDE_FOV_DEGREES * DEG) / 2));
}
