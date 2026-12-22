import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { rainfallSource } from './rainfall';

it('covers all 21 periods, enforces percentile order and bounds and stays within budget', () => {
  const dir = 'public/data/rain-extremes/tiles/';
  const files = readdirSync(dir);
  expect(files).toHaveLength(162);
  let size = 0,
    land = 0;
  const plane = 21 * 4 * 3 * 400;
  for (const file of files) {
    const tile = readFileSync(dir + file);
    size += tile.length;
    expect(tile.length).toBeLessThan(120000);
    const bytes = inflateSync(tile);
    expect(bytes.length).toBe(plane * 2);
    const read = (i: number) => bytes.readUInt8(i) + 256 * bytes.readUInt8(plane + i);
    let errors = 0;
    for (let pos = 0; pos < 400; pos++) {
      const missing = read(pos) === 65535;
      if (!missing) land++;
      for (let i = pos; i < plane; i += 1200) {
        const m = read(i),
          lo = read(i + 400),
          hi = read(i + 800);
        const metric = Math.floor(i / 1200) % 4;
        if (
          missing
            ? lo !== 65535 || m !== 65535 || hi !== 65535
            : lo > m ||
              m > hi ||
              hi === 65535 ||
              (metric >= 2 && hi > 3660) ||
              (metric === 0 && m > read(i + 1200))
        )
          errors++;
      }
    }
    expect(errors).toBe(0);
  }
  expect(land).toBe(17148);
  expect(size).toBeLessThan(5200000);
});

it('keeps rare heavy days, both directions of change, and missing ocean cells distinct', async () => {
  const fetchJson = vi.fn((path: string) =>
    Promise.resolve(new Response(readFileSync('public' + path))),
  );
  const source = rainfallSource('/', fetchJson);
  const sample = await source(23, 90);
  expect(sample?.(null, 1995).map((s) => s?.[0])).toEqual([62.8, 173.7, 21.6, 47]);
  expect(sample?.('SSP5-8.5', 2080).map((s) => s?.[0])).toEqual([74.3, 205.3, 27.2, 48.7]);
  expect(fetchJson).toHaveBeenCalledTimes(2);
  const desert = await source(24, 12);
  expect(desert?.(null, 1995)[2]?.[0]).toBe(0);
  expect(desert?.('SSP5-8.5', 2080)[3]?.[0]).toBe(266.4);
  expect(await source(0, 0)).toBeNull();
  expect(await source(90, 0)).toBeNull();
});
