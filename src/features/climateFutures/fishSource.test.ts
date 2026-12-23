import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import index from '../../../public/data/fish-catch/index.json';
import { fishSource } from './fishSource';

const point = { latitude: 54.5, longitude: 2.5 };
function fetchFile(url: string) {
  return Promise.resolve(
    url.endsWith('index.json')
      ? Response.json(index)
      : new Response(new Uint8Array(readFileSync('public' + url))),
  );
}

it('uses the containing cell, separate reference fields and exact paths', async () => {
  const fetchJson = vi.fn(fetchFile);
  const load = fishSource('/', fetchJson);
  const sample = await load({ latitude: 54.2, longitude: 2.1 });
  expect(sample.point).toEqual(point);
  const values = ['GFDL-ESM4', 'IPSL-CM6A-LR'] as const;
  const northSea = values.flatMap((driver) => [
    sample.monthly(driver, null, 1995),
    sample.monthly(driver, 'SSP1-2.6', 2040),
    sample.monthly(driver, 'SSP5-8.5', 2040),
  ]);
  expect(northSea).toEqual([
    2.361583639753917e-8, 1.3104284768417074e-8, 1.3228025785849695e-8, 8.293857156616014e-9,
    4.713643697584757e-9, 5.410364600777484e-9,
  ]);
  expect(sample.monthly('GFDL-ESM4', 'SSP2-4.5', 2040)).toBeNull();
  expect(sample.monthly('IPSL-CM6A-LR', 'SSP5-8.5', 2100)).toBeNull();
  expect(sample.monthly('IPSL-CM6A-LR', null, 2020)).toBeNull();
  await load({ latitude: 54.2, longitude: 3.5 });
  expect(fetchJson).toHaveBeenCalledTimes(2);
  const inland = await load({ latitude: 23, longitude: 90 });
  expect(inland.monthly('GFDL-ESM4', null, 1995)).toBeNull();
  const edge = await load({ latitude: -90, longitude: 180 });
  expect(edge.point).toEqual({ latitude: -89.5, longitude: -179.5 });
});

it('retries failed reads and keeps a real zero', async () => {
  const pack = (n: number) => new Response(new Uint8Array(deflateSync(new Uint8Array(n))));
  const load = fishSource(
    '/',
    vi
      .fn(fetchFile)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json(index))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(pack(2))
      .mockResolvedValueOnce(pack(28800)),
  );
  await expect(load(point)).rejects.toThrow('offline');
  await expect(load(point)).rejects.toThrow('unavailable');
  await expect(load(point)).rejects.toThrow('size');
  expect((await load(point)).monthly('IPSL-CM6A-LR', 'SSP5-8.5', 2080)).toBe(0);
});
