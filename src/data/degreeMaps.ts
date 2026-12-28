/**
 * What Histeclipse's packed maps of one-degree squares share: a byte for each square, from the
 * scale's least at 1 to its most at 255, with 0 for unknown, and beside it, where the map is of a
 * change, whether that is clear.
 *
 * Pure.
 */

import * as v from 'valibot';

import type { Packed } from '../util/packedImage';

/** What the least and most bytes, 1 and 255, stand for. */
export const SCALE = v.pipe(
  v.strictTuple([v.pipe(v.number(), v.title('least')), v.pipe(v.number(), v.title('most'))]),
  v.check(([least, most]) => least < most, 'the least below the most'),
);
export type Scale = v.InferOutput<typeof SCALE>;

/** What a byte from 1 to 255 stands for on its scale. */
export function valueOf(byte: number, [least, most]: Scale): number {
  return least + ((byte - 1) / 254) * (most - least);
}

/** A change's picture has a second byte: this where it is clear, 1 where it is not. */
export const CLEAR = 255;

/** What a picture says of a place; null where it says nothing. */
export function squareAt(
  { width, height, data }: Packed,
  scale: Scale,
  place: { readonly latitude: number; readonly longitude: number },
): { readonly value: number; readonly clear: boolean } | null {
  const row = Math.min(height - 1, Math.floor(((90 - place.latitude) / 180) * height));
  const column = Math.floor(((place.longitude + 180) / 360) * width) % width;
  const at = (row * width + column) * 4;
  const byte = data[at] ?? 0;
  return byte === 0 ? null : { value: valueOf(byte, scale), clear: data[at + 1] === CLEAR };
}
