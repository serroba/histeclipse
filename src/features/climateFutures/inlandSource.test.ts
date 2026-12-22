import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import index from '../../../public/data/watergap/index.json';
import { inlandSource } from './inlandSource';

const pin = { latitude: 13.51, longitude: 2.12 };
function sample(url: string) {
  if (url.endsWith('index.json')) return Promise.resolve(Response.json(index));
  return Promise.resolve(new Response(new Uint8Array(readFileSync('public' + url))));
}

it('decodes seasonal totals and peak thresholds in the Niger basin against the raw model series', async () => {
  const fetchJson = vi.fn(sample);
  const read = inlandSource('/', fetchJson);
  const result = await read(pin);
  if (!result) throw new Error('Expected Niger basin sample');
  expect(result.point).toEqual({ latitude: 13.25, longitude: 2.25 });
  const check = (actual: readonly (number | null)[], expected: number[]) => {
    expect(actual.length).toBe(expected.length);
    expected.forEach((value, i) => {
      expect(Math.abs(Number(actual[i]) - value)).toBeLessThan(0.001 * value + 0.001);
    });
  };
  check(result.seasonal(null, 1995, 'Annual'), [743.322, 104.797, 4.451, 60.722]);
  check(result.seasonal('SSP1-2.6', 2041, 'Jun–Aug'), [1849.566, 45.692, 12.877, 19.781]);
  check(result.seasonal('SSP3-7.0', 2041, 'Annual'), [807.914, 142.828, 4.983, 64.981]);
  check(result.seasonal('SSP5-8.5', 2081, 'Annual'), [1106.361, 118.785, 4.216, 56.407]);
  check([result.threshold, ...result.peaks(null, 1995)], [9497.686, 5819.698, 2]);
  expect(result.peaks('SSP5-8.5', 2041)).toHaveLength(2);
  expect(result.peaks('SSP1-2.6', 2061)).toEqual([]);
  expect(result.seasonal('SSP2-4.5', 2041, 'Annual')).toEqual([]);
  expect(result.seasonal('SSP1-2.6', 2041, 'missing')).toEqual([]);
  await read({ ...pin, longitude: 3 });
  expect(fetchJson).toHaveBeenCalledTimes(2);
  expect(await read({ latitude: 0, longitude: -154 })).toBeNull();
  expect(await read({ latitude: 90, longitude: 180 })).toBeNull();
});
it('rejects missing or invalid water tiles and preserves zeroes', async () => {
  const source = (response: Response) =>
    inlandSource('/', (url) =>
      url.endsWith('index.json') ? sample(url) : Promise.resolve(response),
    );
  await expect(source(new Response(null, { status: 404 }))(pin)).rejects.toThrow('unavailable');
  const packed = (b: Uint8Array) => new Response(new Uint8Array(deflateSync(b)));
  await expect(source(packed(new Uint8Array(10)))(pin)).rejects.toThrow('size');
  const b = new Uint8Array(220000);
  b.fill(255, 0, 110000);
  b.fill(127, 110000);
  const row = await source(packed(b))(pin);
  expect(row?.peaks(null, 1995)).toEqual([0, null]);
});

it('can load the same sample after a temporary network failure', async () => {
  const fetchJson = vi.fn(sample).mockRejectedValueOnce(new Error('offline'));
  const read = inlandSource('/', fetchJson);
  await expect(read(pin)).rejects.toThrow();
  fetchJson.mockResolvedValueOnce(Response.json(index)).mockRejectedValueOnce(new Error('offline'));
  await expect(read(pin)).rejects.toThrow();
  expect((await read(pin))?.point.latitude).toBe(13.25);
});
