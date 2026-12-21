/** Optional one-minute heights. The local pyramid supplies the two coarser levels. */
import * as v from 'valibot';
import type { Fetch } from '../util/fetchJson';
import { loadImage } from '../util/loadImage';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const coordinate = (max: number) => v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(max));
const tile = v.strictTuple([
  coordinate(31),
  coordinate(15),
  v.pipe(v.number(), v.integer(), v.minValue(24), v.maxValue(1048576)),
  v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
]);
const index = v.strictObject({
  schemaVersion: v.literal(1),
  sources: v.strictTuple([v.literal('etopo2022'), v.literal('naturalEarth')]),
  level: v.literal(4),
  tiles: v.pipe(
    v.array(tile),
    v.minLength(1),
    v.maxLength(512),
    v.check((rows) => new Set(rows.map(([x, y]) => x * 16 + y)).size === rows.length),
  ),
});

async function openTerrain(request: Fetch) {
  const read = await openRelease(request, 'relief', providers.relief);
  const { tiles } = await read('relief-4', index);
  return { read, tiles };
}

/** Share only metadata across visible tiles. The globe owns the bounded texture cache. */
export function reliefReader(request: Fetch) {
  let pending: ReturnType<typeof openTerrain> | undefined;
  return async (x: number, y: number): Promise<HTMLImageElement> => {
    pending ??= openTerrain(request).catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
    const { read, tiles } = await pending;
    const entry = tiles.find(([column, row]) => column === x && row === y);
    if (!entry) throw new Error('Missing relief tile');
    const bytes = await read.image('webp', entry[3], entry[2]);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    try {
      const image = await loadImage(url);
      if (image.width !== 679 || image.height !== 679) throw new Error('Unexpected relief grid');
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
}

export const readRelief = reliefReader((url) =>
  fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) }),
);
