/**
 * Pictures separated into layers for a close-up's 3D body (#2038), fetched only when one is
 * opened, from the Universe repository's pinned release: a dataset saying where each layer lies
 * in the picture it was cut from, and the layers side by side in one image. Andromeda's are maps
 * of its old stars, young stars and dust, already turned face on, with what its body is built by.
 */

import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const pixels = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(4096));
const side = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4096));

/** An object of the release: an image, named by its digest. */
const ImageFile = v.strictObject({
  sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  bytes: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1048576)),
  width: side,
  height: side,
});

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
    image: ImageFile,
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

const amount = v.pipe(v.number(), v.minValue(0), v.maxValue(1000));
const length = v.pipe(v.number(), v.gtValue(0), v.maxValue(100));
const colour = v.strictTuple([amount, amount, amount]);

const AndromedaData = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    id: v.literal('andromeda'),
    /** Its disc's tilt from face on, and its long axis east of north, degrees. */
    tilt: v.pipe(v.number(), v.minValue(0), v.maxValue(90)),
    angle: v.pipe(v.number(), v.minValue(0), v.maxValue(360)),
    /** Half the maps' width, and how thick each layer is, kpc. */
    extent: length,
    heights: v.strictObject({ old: length, young: length, dust: length }),
    /** How much a dust map's 1 dims green light, straight through; the others beside it. */
    dustDepth: amount,
    reddening: colour,
    /** The light of a map's 1, and of the bulge's. */
    light: v.strictObject({ old: colour, bulge: colour, young: colour }),
    /** The bulge as flattened balls of light: their widths, kpc, and how much of it each has. */
    bulge: v.strictObject({
      flattening: v.pipe(v.number(), v.gtValue(0), v.maxValue(1)),
      sigmas: v.pipe(v.array(length), v.minLength(1), v.maxLength(30)),
      shares: v.array(amount),
    }),
    image: ImageFile,
    /** Where each map is in the image, and what its white stands for: value = white × byte². */
    maps: v.strictTuple([
      v.strictObject({ id: v.literal('old'), x: pixels, white: amount }),
      v.strictObject({ id: v.literal('young'), x: pixels, white: amount }),
      v.strictObject({ id: v.literal('dust'), x: pixels, white: amount }),
    ]),
  }),
  v.check(
    ({ image, maps }) =>
      maps.every(({ x }, index) => x === index * image.height && x < image.width),
    'The maps must be squares side by side',
  ),
  v.check(
    ({ bulge }) => bulge.sigmas.length === bulge.shares.length,
    'Each of the bulge’s widths must have its share',
  ),
);
/** What Andromeda's body is built by, beside its maps' image. */
export type AndromedaRecipe = Pick<
  v.InferOutput<typeof AndromedaData>,
  'tilt' | 'angle' | 'extent' | 'heights' | 'dustDepth' | 'reddening' | 'light' | 'bulge' | 'maps'
>;

export async function loadAndromeda(
  request: Fetch,
): Promise<{ readonly recipe: AndromedaRecipe; readonly image: Blob }> {
  const read = await openRelease(request, 'universe', providers.closeUps);
  const { image, ...recipe } = await read('andromeda', AndromedaData);
  const bytes = await read.image('webp', image.sha256, image.bytes);
  return { recipe, image: new Blob([bytes], { type: 'image/webp' }) };
}
