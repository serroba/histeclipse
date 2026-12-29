import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { loadImage } from '../util/loadImage';
import { loadMekong } from './mekong';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(loadImage).mockReset();
});

function fixture(corrupt?: string) {
  const fetch = vi.fn((url: string) => {
    const name = url.endsWith('.png') ? 'classes.png' : url.slice(url.lastIndexOf('/') + 1);
    const data = readFileSync('e2e/fixtures/mekong/' + name);
    if (name === corrupt) data[0] = 0;
    return Promise.resolve(new Response(data));
  });
  vi.stubGlobal('fetch', fetch);
  vi.mocked(loadImage).mockResolvedValue({ width: 1800, height: 1800 } as HTMLImageElement);
  return fetch;
}

function context(code: number) {
  const pixels = new Uint8ClampedArray(1800 * 1800 * 4).fill(5);
  pixels[0] = code;
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({ drawImage: vi.fn(), getImageData: () => ({ data: pixels }) }),
  };
  vi.stubGlobal('document', { createElement: () => canvas });
  return canvas;
}

it('verifies all three files before extracting classes and frees the temporary canvas', async () => {
  const request = fixture();
  const canvas = context(12);
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  const codes = await loadMekong();
  expect(codes.length).toBe(1800 * 1800);
  expect(codes[0]).toBe(12);
  expect(codes[1]).toBe(5);
  const base = providers.mekong.root + 'releases/';
  const release = base + providers.mekong.release + '/';
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    release + 'manifest.json',
    release + 'mekong.json',
    expect.stringMatching(/\/releases\/objects\/[a-f0-9]{64}\.png$/),
  ]);
  expect(revoke).toHaveBeenCalledOnce();
  expect(canvas.width).toBe(0);
});

it.each(['manifest.json', 'mekong.json', 'classes.png'])(
  'rejects bad %s before decoding',
  async (name) => {
    fixture(name);
    await expect(loadMekong()).rejects.toThrow('Checksum');
    expect(loadImage).not.toHaveBeenCalled();
  },
);

it('rejects a wrong grid, missing canvas and unknown classes without retaining the image', async () => {
  fixture();
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  vi.mocked(loadImage).mockResolvedValueOnce({ width: 9, height: 9 } as HTMLImageElement);
  await expect(loadMekong()).rejects.toThrow('grid');
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
  await expect(loadMekong()).rejects.toThrow('Cannot read');
  for (const code of [0, 13]) {
    const canvas = context(code);
    await expect(loadMekong()).rejects.toThrow('class');
    expect(canvas.width).toBe(0);
  }
  expect(revoke).toHaveBeenCalledTimes(4);
});
