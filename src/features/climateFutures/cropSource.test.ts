import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import index from '../../../public/data/crop-yields/index.json';
import { cropSource } from './cropSource';

const point = { latitude: 23, longitude: 90 };
function sample(url: string) {
  if (url.endsWith('index.json')) return Promise.resolve(Response.json(index));
  return Promise.resolve(new Response(new Uint8Array(readFileSync('public' + url))));
}

it('reads both water treatments at the pin and never substitutes pathways or years', async () => {
  const fetchJson = vi.fn(sample);
  const load = cropSource('/', fetchJson);
  const cell = await load(point);
  expect(cell.point).toEqual({ latitude: 22.75, longitude: 90.25 });
  expect(cell.yieldAt('mai', false, null, 1995)).toBe(2.2);
  expect(cell.yieldAt('mai', false, 'SSP1-2.6', 2020)).toBeNull();
  expect(cell.yieldAt('mai', false, 'SSP1-2.6', 2040)).toBe(1.89);
  expect(cell.yieldAt('mai', true, 'SSP5-8.5', 2080)).toBe(4.58);
  expect(cell.yieldAt('mai', true, 'SSP2-4.5', 2080)).toBeNull();
  expect(cell.yieldAt('mai', true, 'SSP5-8.5', 2100)).toBeNull();
  expect(cell.yieldAt('unknown', true, null, 1995)).toBeNull();
  await load({ ...point, longitude: 91 });
  expect(fetchJson).toHaveBeenCalledTimes(2);
  const edge = await load({ latitude: -90, longitude: 180 });
  expect(edge.point).toEqual({ latitude: -89.75, longitude: -179.75 });
  expect(edge.yieldAt('mai', false, null, 1995)).toBeNull();
});

it('rejects short or missing data and retries without losing zero yields', async () => {
  const packed = (length: number) =>
    new Response(new Uint8Array(deflateSync(new Uint8Array(length))));
  const load = cropSource(
    '/',
    vi
      .fn(sample)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json(index))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(packed(2))
      .mockResolvedValueOnce(packed(72000)),
  );
  await expect(load(point)).rejects.toThrow('offline');
  await expect(load(point)).rejects.toThrow('unavailable');
  await expect(load(point)).rejects.toThrow('size');
  expect((await load(point)).yieldAt('wwh', true, 'SSP5-8.5', 2080)).toBe(0);
});
