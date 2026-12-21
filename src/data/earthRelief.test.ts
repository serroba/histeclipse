import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { loadImage } from '../util/loadImage';
import { reliefReader } from './earthRelief';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({
  loadImage: vi.fn(() => Promise.resolve({ width: 679, height: 679 })),
}));

const fixture = (name: string) => readFileSync('e2e/fixtures/relief/' + name);
const request = (url: string) =>
  Promise.resolve(new Response(new Uint8Array(fixture(url.slice(url.lastIndexOf('/') + 1)))));
const base = providers.relief.root + 'releases/';

it('matches the local grid, including every gap, and keeps both complete fallback levels', () => {
  const folder = 'public/textures/relief-tiles/';
  const grid = readFileSync(folder + 'manifest.json');
  const { levels } = JSON.parse(grid.toString()) as {
    levels: { z: number; rows: number; columns: number; missing?: string[] }[];
  };
  const { datasets } = JSON.parse(fixture('manifest.json').toString()) as {
    datasets: { id: string; sha256: string }[];
  };
  expect(createHash('sha256').update(grid).digest('hex')).toEqual(
    datasets.find((d) => d.id === 'relief-grid')?.sha256,
  );
  const { tiles } = JSON.parse(fixture('relief-4.json').toString()) as {
    tiles: [number, number, number, string][];
  };
  const detail: string[] = [];
  for (const { z, rows, columns, missing } of levels) {
    for (let x = 0; x < columns; x += 1)
      for (let y = 0; y < rows; y += 1) {
        const key = String(x) + '/' + String(y);
        if (z === 4) {
          if (missing?.includes(key) !== true) detail.push(key);
        } else expect(existsSync(folder + String(z) + '/' + key + '.webp')).toBe(true);
      }
  }
  expect(tiles.map(([x, y]) => String(x) + '/' + String(y))).toEqual(detail);
  expect(existsSync(folder + '4')).toBe(false);
});

it('shares the pinned metadata on demand and only decodes listed tiles', async () => {
  const get = vi.fn(request);
  const read = reliefReader(get);
  expect(get).not.toHaveBeenCalled();
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  try {
    await Promise.all([read(25, 7), read(25, 7)]);
    const root = base + providers.relief.release + '/';
    expect(get.mock.calls.map(([url]) => url).filter((url) => url.endsWith('.json'))).toEqual([
      root + 'manifest.json',
      root + 'relief-4.json',
    ]);
    await expect(read(32, 7)).rejects.toThrow('Missing');
    expect(get).toHaveBeenCalledTimes(4);
    vi.mocked(loadImage).mockResolvedValueOnce({ width: 675, height: 675 } as HTMLImageElement);
    await expect(read(25, 7)).rejects.toThrow('grid');
    vi.mocked(loadImage).mockRejectedValueOnce(new Error('decode'));
    await expect(read(25, 7)).rejects.toThrow('decode');
    expect(revoke).toHaveBeenCalledTimes(4);
  } finally {
    revoke.mockRestore();
  }
});

it.each(['manifest.json', 'relief-4.json', '.webp'])(
  'rejects corrupt %s before decoding and recovers',
  async (suffix) => {
    let bad = true;
    const read = reliefReader(async (url) => {
      const result = await request(url);
      if (!bad || !url.endsWith(suffix)) return result;
      const bytes = new Uint8Array(await result.arrayBuffer());
      bytes[0] = 0;
      return new Response(bytes);
    });
    vi.mocked(loadImage).mockClear();
    await expect(read(25, 7)).rejects.toThrow('Checksum');
    expect(loadImage).not.toHaveBeenCalled();
    bad = false;
    await expect(read(25, 7)).resolves.toMatchObject({ width: 679, height: 679 });
  },
);
