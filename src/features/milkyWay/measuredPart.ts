/**
 * The part of the Galaxy measured star by star, as it is marked from outside (#2340): the stars
 * round the Sun whose distances Hipparcos measured reach some 1,600 light-years, a speck from
 * where the whole Galaxy is in view. So from there they are one small patch of their own colour
 * round the Sun, with an outline at their true reach and the words that say what it is; coming
 * in, the patch gives way to the stars themselves (`starLight.ts`).
 *
 * Pure.
 */

import type { Box } from '../../globe/spaceFrame';
import { clearOf } from '../../globe/spaceFrame';
import { modelBlend } from './starLight';

type Triple = readonly [number, number, number];

/** Light-years the farthest of the stars is from the Sun, until their file says (1,623). */
export const MEASURED_REACH = 1623;
/** And the sample of bright stars from Gaia (`gaiaLayer.ts`), light-years from the Sun. */
export const GAIA_REACH = 10_000;
/** Light-years from Earth between which the mark goes again, where the Galaxy is left behind
 * and its names with it (5 to 6 × 10¹⁴ Earth radii). */
const LEFT_FROM = 337_000;
const LEFT_BY = 404_000;
/** The smallest the outline is drawn, CSS px from its middle: never lost, never a mere dot. */
const SMALLEST = 4;
/** CSS px between the outline and the words. */
const GAP = 4;
/** CSS px the words keep from every name. */
const AIR = 2;

/** How far the farthest of these stars is from the Sun, light-years; none, the catalogue's. */
export function measuredReach(positions: ArrayLike<number>): number {
  let most = 0;
  let square = 0;
  // Each star's x, y and z in turn: its square summed, and kept at its third.
  Array.prototype.forEach.call(positions, (value: number, k: number) => {
    square = (k % 3 === 0 ? 0 : square) + value * value;
    if (k % 3 === 2) most = Math.max(most, square);
  });
  return most > 0 ? Math.sqrt(most) : MEASURED_REACH;
}

/**
 * The patch's colour: the average of the stars' own colours as they are drawn one by one
 * (`deepColour`), each star counted once, made as light as it can be with its hue kept. Null
 * with no stars.
 */
export function patchColour(deep: ArrayLike<number>): Triple | null {
  const count = Math.floor(deep.length / 3);
  if (count === 0) return null;
  const sum: [number, number, number] = [0, 0, 0];
  Array.prototype.forEach.call(deep, (value: number, k: number) => {
    if (k < count * 3) sum[(k % 3) as 0 | 1 | 2] += value;
  });
  const [red, green, blue] = sum;
  const most = Math.max(red, green, blue);
  return most > 0 ? [red / most, green / most, blue / most] : null;
}

/** How much of the Galaxy's own marks show, 1 to 0, with the camera `lightYears` from Earth: none
 * once the Galaxy is left behind. */
export function stillHere(lightYears: number): number {
  return 1 - Math.min(1, Math.max(0, (lightYears - LEFT_FROM) / (LEFT_BY - LEFT_FROM)));
}

/** How much of the mark shows with the camera `lightYears` from Earth, 0 to 1: none among the
 * stars, all of it where they are a speck, and none again once the Galaxy is left behind. Stars
 * that `reach` farther fill the view from farther out, so their mark comes in that much later. */
export function markShown(lightYears: number, reach = MEASURED_REACH): number {
  return modelBlend((lightYears * MEASURED_REACH) / reach) * stillHere(lightYears);
}

/** CSS px from the middle of the outline to its edge: `reach` seen from `distance` away (the
 * same unit), by a camera of `fov` degrees top to bottom on a view `height` px tall. */
export function outlineRadius(
  reach: number,
  distance: number,
  fov: number,
  height: number,
): number {
  const focal = height / 2 / Math.tan((fov * Math.PI) / 360);
  return Math.max(SMALLEST, (reach / Math.max(distance, reach)) * focal);
}

/** The space names may use: the view, less what the panels cover at the top and the bottom. */
export interface MarkRoom {
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * Where the words go, their top left in px: under the outline, else over it, else beside it,
 * kept inside the room, the first of those clear of every name `taken`. Null where none is.
 */
export function wordsPlace(
  ring: { readonly x: number; readonly y: number; readonly radius: number },
  size: { readonly width: number; readonly height: number },
  room: MarkRoom,
  taken: readonly Box[],
): { readonly x: number; readonly y: number } | null {
  const { x, y, radius } = ring;
  const { width, height } = size;
  const away = radius + GAP;
  const tries: (readonly [number, number])[] = [
    [x - width / 2, y + away],
    [x - width / 2, y - away - height],
    [x - away - width, y - height / 2],
    [x + away, y - height / 2],
    [x - width / 2, y + away + height + GAP],
    [x - width / 2, y - away - 2 * height - GAP],
    // A wide outline among other names: at its corners, then farther out.
    ...[1, -1].flatMap((side): [number, number][] => [
      [x + (side * width) / 2 - width / 2, y + away],
      [x + (side * width) / 2 - width / 2, y - away - height],
    ]),
    ...[2, 3, 4].flatMap((rows): [number, number][] => [
      [x - width / 2, y + away + rows * (height + GAP)],
      [x - width / 2, y - away - height - rows * (height + GAP)],
    ]),
  ];
  const within = (value: number, from: number, to: number) =>
    Math.min(Math.max(value, from), Math.max(from, to));
  for (const [left, top] of tries) {
    const box = {
      x: within(left, GAP, room.width - width - GAP),
      y: within(top, room.top + GAP, room.height - room.bottom - height - GAP),
      w: width,
      h: height,
    };
    // A little air round the words: a name they touch reads as one with them.
    const aired = { x: box.x - AIR, y: box.y - AIR, w: width + 2 * AIR, h: height + 2 * AIR };
    if (clearOf(aired, taken)) return { x: box.x, y: box.y };
  }
  return null;
}
