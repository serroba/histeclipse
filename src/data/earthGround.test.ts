import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

import { beforeEach, expect, it, vi } from 'vitest';

import { loadImage } from '../util/loadImage';
import { GROUND_LEVEL, groundList, groundReader } from './earthGround';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 675, height: 675 } as HTMLImageElement);
});

const FOLDER = 'e2e/fixtures/ground/';
const fixture = (name: string) => readFileSync(FOLDER + name);
const serve = (url: string) =>
  Promise.resolve(new Response(new Uint8Array(fixture(url.slice(url.lastIndexOf('/') + 1)))));

it('keeps the grid published on Earth, and here every tile of the level above but none of its own', () => {
  const folder = 'public/textures/earth-tiles/';
  const grid = readFileSync(folder + 'manifest.json');
  const { datasets } = JSON.parse(fixture('manifest.json').toString()) as {
    datasets: { id: string; sha256: string }[];
  };
  expect(createHash('sha256').update(grid).digest('hex')).toBe(
    datasets.find(({ id }) => id === 'ground-grid')?.sha256,
  );
  for (let x = 0; x < 32; x += 1)
    for (let y = 0; y < 16; y += 1)
      expect(existsSync(`${folder}4/${String(x)}/${String(y)}.webp`)).toBe(true);
  expect(existsSync(folder + String(GROUND_LEVEL))).toBe(false);
});

it('finds each tile’s list by NASA’s part of the map', () => {
  expect(groundList(0, 0)).toBe('ground-a1');
  expect(groundList(37, 10)).toBe('ground-c1');
  expect(groundList(63, 31)).toBe('ground-d2');
});

it('asks for nothing until a tile is wanted, then for the manifest and its list once', async () => {
  const get = vi.fn(serve);
  const read = groundReader(get);
  expect(get).not.toHaveBeenCalled();
  await Promise.all([read(37, 10), read(37, 10)]);
  const base = `${providers.ground.root}releases/${providers.ground.release}/`;
  expect(get.mock.calls.map(([url]) => url).filter((url) => url.endsWith('.json'))).toEqual([
    base + 'manifest.json',
    base + 'ground-c1.json',
  ]);
  expect(get).toHaveBeenCalledTimes(4);
});

it('refuses a tile of another size, and one its list leaves out', async () => {
  const read = groundReader(serve);
  vi.mocked(loadImage).mockResolvedValueOnce({ width: 679, height: 679 } as HTMLImageElement);
  await expect(read(37, 10)).rejects.toThrow('wrong grid');
  await expect(read(37, 40)).rejects.toThrow();
  await expect(read(37.5, 10)).rejects.toThrow('Missing ground tile');
});

it.each(['manifest.json', 'ground-c1.json', '.webp'])(
  'refuses a corrupt %s before drawing it, and reads it again when next asked',
  async (suffix) => {
    let bad = true;
    const read = groundReader(async (url) => {
      const response = await serve(url);
      if (!bad || !url.endsWith(suffix)) return response;
      const bytes = new Uint8Array(await response.arrayBuffer());
      bytes[0] = 0;
      return new Response(bytes);
    });
    vi.mocked(loadImage).mockClear();
    await expect(read(37, 10)).rejects.toThrow('Checksum');
    expect(loadImage).not.toHaveBeenCalled();
    bad = false;
    await expect(read(37, 10)).resolves.toMatchObject({ width: 675 });
  },
);
