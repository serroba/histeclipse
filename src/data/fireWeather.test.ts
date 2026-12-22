import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as v from 'valibot';
import { expect, it } from 'vitest';
import index from '../../public/data/fire-weather/index.json';
import { FireWeatherSchema } from './fireWeather';

it('keeps model counts, both fire indices and all windows on the native grid', () => {
  const metadata = v.parse(FireWeatherSchema, index);
  expect(metadata.models).toEqual([26, 10, 22, 24, 21, 25]);
  const dir = 'public/data/fire-weather/tiles/';
  const files = readdirSync(dir);
  expect(files).toHaveLength(72);
  let size = 0;
  const plane = 21 * 2 * 3 * 144;
  for (const file of files) {
    const tile = readFileSync(dir + file);
    size += tile.length;
    expect(tile.length).toBeLessThan(30000);
    const bytes = inflateSync(tile);
    expect(bytes.length).toBe(plane * 2);
    const read = (i: number) => bytes.readUInt8(i) + 256 * bytes.readUInt8(plane + i);
    let errors = 0;
    for (let pos = 0; pos < 144; pos++) {
      const missing = read(pos) === 65535;
      for (let i = pos; i < plane; i += 432) {
        const mid = read(i),
          lo = read(i + 144),
          hi = read(i + 288);
        if (
          missing
            ? lo !== 65535 || mid !== 65535 || hi !== 65535
            : lo > mid || mid > hi || hi > 3660
        )
          errors++;
      }
    }
    expect(errors).toBe(0);
  }
  expect(size).toBeLessThan(600000);
});
