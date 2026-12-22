import { SCENARIOS } from '../../data/warmingTypes';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import index from '../../../public/data/heat-exposure/index.json';
import { exposureSource, tileSource } from './exposureSource';

function setup() {
  const fetchJson = vi.fn((path: string) =>
    Promise.resolve(new Response(readFileSync('public' + path))),
  );
  return { fetchJson, read: exposureSource('/', fetchJson) };
}

it('shares one land tile across scenarios, periods and nearby locations', async () => {
  const { fetchJson, read } = setup();
  const sample = await read(-34, 151);
  expect(sample?.(null, 1995)[2]?.[0]).toBe(29.6);
  expect(sample?.('SSP2-4.5', 2080)[2]?.[0]).toBe(78.3);
  await read(-33, 151);
  await read(-34, 151);
  expect(fetchJson.mock.calls).toEqual([
    ['/data/heat-exposure/index.json'],
    ['/data/heat-exposure/tiles/2-16.bin'],
  ]);
  expect(await read(0, 0)).toBeNull();
  expect(await read(90, -180)).toBeNull();
});

it.each([
  [68, 25, 0, 0.5, 0],
  [1, 104, 0, 365, 170.8],
  [24, 12, 74.2, 162.5, 0],
  [23, 90, 28.6, 266.2, 195.3],
] as const)(
  'matches historical and late-century land samples at %s°, %s°',
  async (lat, lon, hot, nights, humid) => {
    const { read } = setup();
    const sample = await read(lat, lon);
    expect(sample?.(null, 1995)[0]?.[0]).toBe(hot);
    expect(sample?.('SSP2-4.5', 2080)[2]?.[0]).toBe(nights);
    expect(sample?.('SSP2-4.5', 2080)[3]?.[0]).toBe(humid);
  },
);

it('rejects malformed files and leaves missing statistics blank', async () => {
  const load = (response: Response) =>
    exposureSource('/', (url) =>
      Promise.resolve(url.endsWith('.json') ? Response.json(index) : response),
    )(0, 0);
  await expect(load(new Response(null, { status: 404 }))).rejects.toThrow('unavailable');
  await expect(load(new Response(null))).rejects.toThrow('unavailable');
  await expect(load(new Response(deflateSync('short')))).rejects.toThrow('size');
  const block = new Uint8Array(302400);
  block.fill(255, 0, 1200);
  block.fill(255, 151200, 152400);
  const sample = await load(new Response(deflateSync(block)));
  expect(sample?.(null, 1995)[0]).toBeNull();
  expect(sample?.(null, 1995)[1]).toEqual([0, 0, 0]);
});

it('keeps all five pathways, four windows and the order of the published bounds', async () => {
  const { read } = setup();
  const sample = await read(23, 90);
  expect(sample?.('SSP2-4.5', 2040)[3]).toEqual([165, 118.4, 190.4]);
  const days = SCENARIOS.map((id) =>
    [2020, 2040, 2060, 2080].map((year) => sample?.(id, year)[3]?.[0]),
  );
  expect(days).toEqual([
    [126, 139.6, 130.6, 122.9],
    [133.9, 160.1, 169.3, 170.5],
    [130.8, 165, 183.9, 195.3],
    [129.6, 163.9, 190.4, 211.1],
    [131.5, 178.9, 208.6, 234.8],
  ]);
});

it('distinguishes millimetres above 366 from invalid day counts and missing cells', async () => {
  const block = new Uint8Array(2 * 21 * 2 * 3 * 4);
  const plane = block.length / 2;
  for (let i = 0; i < plane; i += 4) {
    block[i + 1] = 4000 % 256;
    block[plane + i + 1] = Math.floor(4000 / 256);
    block[i + 2] = 255;
    block[plane + i + 2] = 255;
  }
  const fetchJson = vi.fn(() => Promise.resolve(new Response(deflateSync(block))));
  const read = tileSource('/', fetchJson, () => Promise.resolve(), {
    side: 2,
    limits: [6553, 366],
    coverageMetric: 0,
  });
  expect((await read(1, 0))?.(null, 1995)).toEqual([[400, 400, 400], null]);
  expect(await read(0, 1)).toBeNull();
  expect(fetchJson).toHaveBeenCalledExactlyOnceWith('/tiles/0-0.bin');
});
