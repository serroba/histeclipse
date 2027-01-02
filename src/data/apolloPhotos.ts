/** A Moon landing seen from orbit, or Surveyor 3 seen by the Apollo 12 crew.
 * An orbital frame and its annotations are separate images. Fetch an annotation
 * only when the reader asks for it, and keep the photograph if that request fails.
 */

import * as v from 'valibot';

import { CatalogError, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const file = {
  sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  bytes: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1_048_576)),
};
const side = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4096));
const photo = {
  schemaVersion: v.literal(1),
  ...HEADER,
  date: v.pipe(v.string(), v.isoDate()),
  width: side,
  height: side,
  image: v.strictObject(file),
};

const orbital = v.strictObject({
  ...photo,
  id: v.picklist(['apollo-11', 'apollo-12', 'apollo-14', 'apollo-15', 'apollo-16', 'apollo-17']),
  sources: v.strictTuple([v.literal('lrocSites')]),
  frame: v.pipe(v.string(), v.regex(/^M\d{9}[LR]$/)),
  metresPerPixel: v.pipe(v.number(), v.finite(), v.gtValue(0)),
  layers: v.pipe(
    v.array(v.strictObject({ ...file, label: v.picklist(['Hardware', 'EVA 1', 'EVA 2']) })),
    v.minLength(1),
    v.maxLength(3),
    v.check((layers) =>
      layers.every(({ label }, index) => label === ['Hardware', 'EVA 1', 'EVA 2'][index]),
    ),
  ),
});

const surface = v.strictObject({
  ...photo,
  id: v.literal('surveyor'),
  sources: v.strictTuple([v.literal('apolloSurveyorPhoto')]),
  frame: v.literal('AS12-48-7134'),
  metresPerPixel: v.null(),
  layers: v.strictTuple([]),
});

export const ApolloPhotoSchema = v.variant('id', [orbital, surface]);

export interface ApolloPhoto {
  readonly frame: string;
  readonly date: string;
  readonly width: number;
  readonly height: number;
  readonly metresPerPixel: number | null;
  readonly credit: string;
  readonly image: Blob;
  readonly layers: readonly { readonly label: string; readonly load: () => Promise<Blob> }[];
}

export async function loadApolloPhoto(id: string, request: Fetch): Promise<ApolloPhoto> {
  const read = await openRelease(request, 'universe', providers.apollo);
  const data = await read(id, ApolloPhotoSchema);
  if (data.id !== id) throw new CatalogError('Unexpected photograph for ' + id);
  const load = async ({ sha256, bytes }: typeof data.image) => {
    const raw = await read.image('webp', sha256, bytes);
    return new Blob([raw], { type: 'image/webp' });
  };
  const { frame, date, width, height, metresPerPixel, credit, image, layers } = data;
  return {
    frame,
    date,
    width,
    height,
    metresPerPixel,
    credit,
    image: await load(image),
    layers: layers.map((layer) => ({ label: layer.label, load: () => load(layer) })),
  };
}
