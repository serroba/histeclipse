/** Six hypothetical rises on the same 30 m Mekong terrain. Fetch only on explicit open. */
import * as v from 'valibot';
import { loadImage } from '../util/loadImage';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

export const SIDE = 1800;
const grid = v.object({
  schemaVersion: v.literal(1),
  sources: v.strictTuple([
    v.literal('mekongDeltaDTM'),
    v.literal('seeger2026'),
    v.literal('copernicusWbm'),
  ]),
  width: v.literal(SIDE),
  height: v.literal(SIDE),
  cellMetres: v.literal(30.352793553864597),
  crs: v.literal('EPSG:32648'),
  origin: v.strictTuple([v.literal(582470.4266572336), v.literal(1061048.6455016858)]),
  pinLonLat: v.strictTuple([v.literal(106), v.literal(9.35)]),
  cm: v.strictTuple([
    v.literal(0),
    v.literal(20),
    v.literal(50),
    v.literal(100),
    v.literal(200),
    v.literal(500),
  ]),
  bytes: v.pipe(v.number(), v.integer(), v.minValue(24), v.maxValue(1048576)),
  sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
});

function decode(image: HTMLImageElement) {
  if (image.width !== SIDE || image.height !== SIDE) throw new Error('Unexpected Mekong grid');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Cannot read Mekong terrain');
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, SIDE, SIDE);
    const cells = new Uint8Array(SIDE * SIDE);
    for (let i = 0; i < cells.length; i++) {
      const code = data[4 * i];
      if (code === undefined || code === 0 || code > 12) throw new Error('Unexpected Mekong class');
      cells[i] = code;
    }
    return cells;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function loadMekong(): Promise<Uint8Array> {
  const signal = AbortSignal.timeout(15000);
  const read = await openRelease(
    (url) => fetch(url, { redirect: 'error', signal }),
    'mekong',
    providers.mekong,
  );
  const { bytes, sha256 } = await read('mekong', grid);
  const file = await read.image('png', sha256, bytes);
  const url = URL.createObjectURL(new Blob([file], { type: 'image/png' }));
  try {
    return decode(await loadImage(url));
  } finally {
    URL.revokeObjectURL(url);
  }
}
