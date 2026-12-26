/**
 * Pictures separated into layers for a close-up's 3D body (#2038), fetched only when one is
 * opened, from the Universe repository's pinned release: a dataset saying where each layer lies
 * in the picture it was cut from, and the layers side by side in one image.
 */

import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const pixels = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(4096));
const side = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4096));

const Layer = v.strictObject({
  id: v.picklist(['ngc7317', 'ngc7318a', 'ngc7318b', 'ngc7319', 'ngc7320', 'tail']),
  /** Where it is in the image. */
  x: pixels,
  y: pixels,
  width: side,
  height: side,
  /** Where its top left corner was in the picture it was cut from. */
  left: pixels,
  top: pixels,
});
export type SheetLayer = v.InferOutput<typeof Layer>;

const SheetData = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    id: v.literal('stephans-quintet'),
    picture: v.strictObject({ width: side, height: side }),
    image: v.strictObject({
      sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
      bytes: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1048576)),
      width: side,
      height: side,
    }),
    layers: v.pipe(v.array(Layer), v.length(6)),
  }),
  v.check(
    ({ image, layers }) =>
      new Set(layers.map(({ id }) => id)).size === layers.length &&
      layers.every((l) => l.x + l.width <= image.width && l.y + l.height <= image.height),
    'Layers must differ and lie within their image',
  ),
);

export interface CloseUpSheet {
  readonly width: number;
  readonly height: number;
  readonly layers: readonly SheetLayer[];
  /** The image, its bytes checked against the release. */
  readonly image: Blob;
}

export async function loadCloseUpSheet(request: Fetch): Promise<CloseUpSheet> {
  const read = await openRelease(request, 'universe', providers.closeUps);
  const { picture, image, layers } = await read('stephans-quintet', SheetData);
  const bytes = await read.image('webp', image.sha256, image.bytes);
  return { ...picture, layers, image: new Blob([bytes], { type: 'image/webp' }) };
}
