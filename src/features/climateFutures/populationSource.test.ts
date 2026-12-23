import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import index from '../../../public/data/heat-population/index.json';
import { exposureSource } from './exposureSource';
import { populationSource } from './populationSource';

it('loads one population tile on request, leaving missing paths, years and sites blank', async () => {
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(new Response(readFileSync('public' + url))),
  );
  const heat = exposureSource('/', fetchJson);
  const sample = await heat(23, 90);
  expect(fetchJson).toHaveBeenCalledTimes(2);
  const read = await sample?.population?.();
  expect(read?.('SSP1-2.6', 2040, false)).toBe(16925363);
  expect(read?.('SSP3-7.0', 2040, true)).toBe(14820441);
  expect(read?.('SSP3-7.0', 2040, false)).toBe(20860718);
  expect(read?.('SSP1-1.9', 2040, true)).toBeNull();
  expect(read?.('SSP2-4.5', 2040, false)).toBeNull();
  expect(read?.('SSP5-8.5', 2100, false)).toBeNull();
  await sample?.population?.();
  expect(fetchJson).toHaveBeenCalledTimes(4);
  const ocean = await populationSource('/', fetchJson)(0, 0);
  expect(ocean('SSP5-8.5', 2040, false)).toBeNull();
});

it('rejects failed or incomplete population tiles', async () => {
  const load = (response: Response) =>
    populationSource('/', (url) =>
      Promise.resolve(url.endsWith('json') ? Response.json(index) : response),
    )(23, 90);
  await expect(load(new Response(null, { status: 404 }))).rejects.toThrow('unavailable');
  await expect(load(new Response(deflateSync('short')))).rejects.toThrow('size');
});
