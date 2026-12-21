import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { comovingDistance } from '../astro/expansion';
import { openUniverse, retryUniverse } from './scientificSources';
import providers from './scientificProviders.json' with { type: 'json' };
import {
  boxPoint,
  cellBox,
  decodeTile,
  loadTile,
  loadTileIndex,
  SOUTH,
  type Chunk,
} from './skyTiles';

// A tiny synthetic release: the real digest checks and schemas, without the network.
vi.mock('./scientificProviders.json', () => ({
  default: {
    universe: {
      root: '/t/',
      release: 'x',
      manifestSha256: '',
      sources: ['desiDR1', 'hecateV2', 'sixdfgsDR3'],
    },
  },
}));
const base = '/t/releases/x/';
const sha = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');

/** Points as (RA°, sin Dec, z), encoded as the universe provider does. */
function encode(points: [number, number, number][]): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(6 * points.length);
  const view = new DataView(bytes.buffer);
  const low = Math.log(0.01);
  const span = Math.log(3.5) - low;
  points.forEach(([ra, s, z], i) => {
    view.setUint16(6 * i, Math.round((ra / 360) * 65535), true);
    view.setUint16(6 * i + 2, Math.round(((s + 1) / 2) * 65535), true);
    view.setUint16(6 * i + 4, Math.round(((Math.log(z) - low) / span) * 65535), true);
  });
  return bytes;
}

/** A release with one level-1 index of set `id`; its tile in release `home` if given. */
function release(
  override: Record<string, unknown> = {},
  tile = encode([[90, 0, 0.1]]),
  id: 'tiles' | 'south' = 'tiles',
  home?: string,
) {
  const index = {
    schemaVersion: 1,
    sources: ['desiDR1'],
    level: 1,
    divisor: 64,
    kinds: ['BGS_BRIGHT', 'LRG', 'ELG_LOPnotqso', 'QSO'],
    encoding: { ra: [0, 360], sinDec: [-1, 1], lnZ: [Math.log(0.01), Math.log(3.5)] },
    totals: [1, 0, 0, 0],
    chunks: [[5, 1, 0, 0, 0, sha(tile)]],
    ...override,
  };
  const json = JSON.stringify(index);
  const manifest = JSON.stringify({
    schemaVersion: 1,
    source: 'universe',
    release: 'x',
    datasets: [{ id: id + '-1', file: id + '-1.json', bytes: json.length, sha256: sha(json) }],
  });
  providers.universe.manifestSha256 = sha(manifest);
  const files = new Map<string, string | Uint8Array<ArrayBuffer>>([
    [base + 'manifest.json', manifest],
    [base + id + '-1.json', json],
    [(home === undefined ? base : '/t/releases/' + home + '/') + id + '/1/5.bin', tile],
  ]);
  const request = vi.fn((url: string) => Promise.resolve(new Response(files.get(url) ?? null)));
  retryUniverse(request);
  return { request, files };
}

it('reads a level’s index, then a tile pinned by it, and places its points', async () => {
  const { request } = release();
  const index = await loadTileIndex(request, 1);
  expect(index.totals).toEqual([1, 0, 0, 0]);
  const [chunk] = index.chunks;
  if (!chunk) throw new Error('No chunk');
  const cloud = await loadTile(request, 1, chunk);
  expect(request.mock.calls.map(([url]) => url.slice(base.length))).toEqual([
    'manifest.json',
    'tiles-1.json',
    'tiles/1/5.bin',
  ]);
  const d = comovingDistance(0.1) * 1000;
  expect(cloud.distances[0]).toBeCloseTo(d, -1);
  const [x = 1, y = 0, z = 1] = cloud.positions;
  expect(Math.abs(x)).toBeLessThan(1);
  expect(y).toBeCloseTo(d, -1);
  expect(Math.abs(z)).toBeLessThan(1);
});

it('refuses a tile whose bytes differ from its index', async () => {
  const { request, files } = release();
  const [chunk] = (await loadTileIndex(request, 1)).chunks;
  if (!chunk) throw new Error('No chunk');
  files.set(base + 'tiles/1/5.bin', encode([[91, 0, 0.1]]));
  await expect(loadTile(request, 1, chunk)).rejects.toThrow(/Checksum/);
  files.set(
    base + 'tiles/1/5.bin',
    encode([
      [90, 0, 0.1],
      [91, 0, 0.1],
    ]),
  );
  await expect(loadTile(request, 1, chunk)).rejects.toThrow(/Oversized|Checksum/);
});

it.each([
  { level: 2 },
  { divisor: 16 },
  { kinds: ['LRG', 'BGS_BRIGHT', 'ELG_LOPnotqso', 'QSO'] },
  { encoding: { ra: [0, 360], sinDec: [-1, 1], lnZ: [Math.log(0.02), Math.log(3.5)] } },
  { chunks: [[8, 1, 0, 0, 0, 'a'.repeat(64)]] },
  {
    chunks: [
      [3, 1, 0, 0, 0, 'a'.repeat(64)],
      [3, 1, 0, 0, 0, 'b'.repeat(64)],
    ],
  },
  { chunks: [[1, -1, 0, 0, 0, 'a'.repeat(64)]] },
  { chunks: [[1, 1, 0, 0, 0, 'A'.repeat(64)]] },
])('refuses an index that is not the layout this client decodes %#', async (override) => {
  await expect(loadTileIndex(release(override).request, 1)).rejects.toThrow();
});

it('groups points by population and refuses bytes that do not match the counts', () => {
  const bytes = encode([
    [0, 0.5, 0.3],
    [180, 0, 0.9],
    [270, 1, 3.5],
  ]);
  const chunk: Chunk = [0, 1, 0, 2, 0, ''];
  const cloud = decodeTile(bytes, chunk);
  expect([...cloud.kinds]).toEqual([0, 2, 2]);
  const [, , z0 = 0, x1 = 0, , , , , z2 = 0] = cloud.positions;
  expect(z0 / (cloud.distances[0] ?? 1)).toBeCloseTo(0.5, 4);
  expect(x1).toBeCloseTo(-(cloud.distances[1] ?? 0), 0);
  expect(z2).toBeCloseTo(cloud.distances[2] ?? 0, 0);
  expect(cloud.distances[2]).toBeCloseTo(comovingDistance(3.5) * 1000, -1);
  expect(() => decodeTile(bytes.subarray(6), chunk)).toThrow(RangeError);
});

it('finds a cell’s box in the octree and maps the box to space', () => {
  expect(cellBox(0, 0)).toEqual([0, 0, 0, 1]);
  // Cell id = (a << 2L) | (b << L) | c.
  expect(cellBox(2, (3 << 4) | (1 << 2) | 2)).toEqual([0.75, 0.25, 0.5, 0.25]);
  const far = boxPoint(0, 1, 1);
  expect(far.z).toBeCloseTo(comovingDistance(3.5) * 1000, 0);
  expect(Math.hypot(far.x, far.y)).toBeCloseTo(0, 6);
  const near = boxPoint(0.25, 0.5, 0);
  expect(near.y).toBeCloseTo(comovingDistance(0.01) * 1000, 3);
});

it('reads only binary files inside the pinned release', async () => {
  const { request } = release();
  const read = await openUniverse(request);
  for (const path of ['../x.bin', '/x.bin', 'tiles/1/5.json', 'Tiles/1.bin', 'tiles//1.bin'])
    await expect(read.bytes(path, 'a'.repeat(64), 6)).rejects.toThrow(/Unexpected file/);
  expect(request).toHaveBeenCalledOnce();
});

it('reads a tile from the earlier release its index names, still pinned by its digest', async () => {
  const { request, files } = release({ release: '1.3.0' }, undefined, 'tiles', '1.3.0');
  const index = await loadTileIndex(request, 1);
  expect(index.release).toBe('1.3.0');
  const [chunk] = index.chunks;
  if (!chunk) throw new Error('No chunk');
  await loadTile(request, 1, chunk, undefined, index.release);
  expect(request.mock.calls.at(-1)?.[0]).toBe('/t/releases/1.3.0/tiles/1/5.bin');
  files.set('/t/releases/1.3.0/tiles/1/5.bin', encode([[91, 0, 0.1]]));
  await expect(loadTile(request, 1, chunk, undefined, index.release)).rejects.toThrow(/Checksum/);
});

it.each(['../1.3.0', '1.3', 'latest', '1.3.0/..'])(
  'refuses a home release that is not a version: %s',
  async (home) => {
    await expect(loadTileIndex(release({ release: home }).request, 1)).rejects.toThrow();
    const read = await openUniverse(release().request);
    await expect(read.bytes('tiles/1/5.bin', 'a'.repeat(64), 6, home)).rejects.toThrow(
      /Unexpected release/,
    );
  },
);

it('reads the 6dF Galaxy Survey’s own set, coloured after DESI’s four kinds', async () => {
  const tile = encode([[300, -0.5, 0.05]]);
  const { request } = release(
    { sources: ['sixdfgsDR3'], kinds: ['6dFGS'], totals: [1], chunks: [[5, 1, sha(tile)]] },
    tile,
    'south',
  );
  const index = await loadTileIndex(request, 1, SOUTH);
  expect(index.totals).toEqual([1]);
  const [chunk] = index.chunks;
  if (!chunk) throw new Error('No chunk');
  const cloud = await loadTile(request, 1, chunk, SOUTH);
  expect(request.mock.calls.at(-1)?.[0]).toBe(base + 'south/1/5.bin');
  expect([...cloud.kinds]).toEqual([4]);
  expect(cloud.distances[0]).toBeCloseTo(comovingDistance(0.05) * 1000, -1);
  // DESI's layout is refused for the south set, and the south's for DESI.
  await expect(loadTileIndex(release().request, 1, SOUTH)).rejects.toThrow();
});
