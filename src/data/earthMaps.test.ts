import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { earthMaps } from './earthMaps';
import { openRelease } from './releaseFile';
import { loadEnsoSst } from './ensoSst';
import providers from './scientificProviders.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';

vi.mock('../util/loadImage', () => ({
  loadImage: vi.fn((url: string) => Promise.resolve({ width: 361, height: 181, url })),
}));

const base = providers.earth.root + 'releases/';
const root = base + providers.earth.release + '/';
const fixture = (name: string) => readFileSync('e2e/fixtures/earth/' + name);
const read = (url: string) =>
  Promise.resolve(new Response(new Uint8Array(fixture(url.slice(url.lastIndexOf('/') + 1)))));
const header = (name: string) =>
  loadEnsoSst(name, () =>
    Promise.resolve(new Response(readFileSync('public/data/' + name + '/index.json', 'utf8'))),
  );

it('keeps local grid metadata identical to the pinned release', () => {
  const manifest = JSON.parse(fixture('manifest.json').toString()) as {
    datasets: { id: string; sha256: string }[];
  };
  for (const id of ['enso-sst', 'enso-ersst']) {
    expect(
      createHash('sha256')
        .update(readFileSync('public/data/' + id + '/index.json'))
        .digest('hex'),
    ).toEqual(manifest.datasets.find((d) => d.id === id)?.sha256);
  }
});

it('shares the manifest and each decade across concurrent months and revokes the URLs', async () => {
  const fetchJson = vi.fn(read);
  const load = earthMaps(fetchJson, 'enso-sst');
  const grid = await header('enso-sst');
  expect(fetchJson).not.toHaveBeenCalled();
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  try {
    await Promise.all(['1999-12', '2000-01', '2000-02'].map((month) => load(grid, month + '.png')));
    expect(fetchJson.mock.calls.map(([url]) => url).filter((url) => url.endsWith('.json'))).toEqual(
      [root + 'manifest.json', root + 'enso-sst-1990.json', root + 'enso-sst-2000.json'],
    );
    expect(revoke).toHaveBeenCalledTimes(3);
    await expect(load(grid, '1999-13.png')).rejects.toThrow('Missing');
    await expect(
      earthMaps(read, 'enso-ersst')(await header('enso-ersst'), '1981-08.png'),
    ).rejects.toThrow('wrong grid');
    expect(revoke).toHaveBeenCalledTimes(4);
  } finally {
    revoke.mockRestore();
  }
});

it.each(['manifest.json', 'enso-sst-1980.json', '.png'])(
  'rejects a corrupt %s before decoding and recovers',
  async (suffix) => {
    let bad = true;
    const load = earthMaps(async (url) => {
      const result = await read(url);
      if (!bad || !url.endsWith(suffix)) return result;
      const bytes = new Uint8Array(await result.arrayBuffer());
      bytes[0] = 0;
      return new Response(bytes);
    }, 'enso-sst');
    vi.mocked(loadImage).mockClear();
    const grid = await header('enso-sst');
    await expect(load(grid, '1981-09.png')).rejects.toThrow('Checksum');
    expect(loadImage).not.toHaveBeenCalled();
    bad = false;
    await expect(load(grid, '1981-09.png')).resolves.toMatchObject({ width: 361 });
  },
);

it('cannot choose an arbitrary image path or allocate an unbounded image', async () => {
  const request = vi.fn(read);
  const reader = await openRelease(request, 'earth', providers.earth);
  await expect(reader.image('png', '../x', 100)).rejects.toThrow('Unexpected');
  await expect(reader.image('png', 'a'.repeat(64), 1048577)).rejects.toThrow('Unexpected');
  expect(request).toHaveBeenCalledOnce();
});

it('pins the credited currents grid and keeps the two depths separate', async () => {
  const fixture = (name: string) => readFileSync('e2e/fixtures/currents/' + name);
  const grid = readFileSync('public/data/ocean-currents/index.json');
  const manifest = JSON.parse(fixture('manifest.json').toString()) as {
    datasets: { id: string; sha256: string }[];
  };
  expect(createHash('sha256').update(grid).digest('hex')).toBe(
    manifest.datasets.find((d) => d.id === 'ocean-currents')?.sha256,
  );
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(new Response(new Uint8Array(fixture(url.slice(url.lastIndexOf('/') + 1))))),
  );
  const load = earthMaps(fetchJson, 'ocean-currents');
  const shape = { columns: 361, rows: 181 };
  for (const file of ['2010-01.png', 'ocean/2010-01.png', '../surface/2010-01.png'])
    await expect(load(shape, file)).rejects.toThrow('Unexpected');
  expect(fetchJson).not.toHaveBeenCalled();
  await Promise.all(['surface', '1500m'].map((depth) => load(shape, depth + '/2010-01.png')));
  const root = base + providers.currents.release + '/';
  expect(fetchJson.mock.calls.map(([url]) => url).filter((url) => url.endsWith('.json'))).toEqual([
    root + 'manifest.json',
    root + 'ocean-currents-surface-2010.json',
    root + 'ocean-currents-1500m-2010.json',
  ]);
});
