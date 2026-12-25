import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import * as v from 'valibot';
import index from '../../public/data/fish-catch/index.json';
import { FishCatchSchema } from './fishCatch';

it('checks every marine catch tile for coverage and transfer limits', () => {
  const { drivers, scenarios, starts } = v.parse(FishCatchSchema, index);
  const fields = drivers.length * (1 + scenarios.length * starts.length);
  const dir = 'public/data/fish-catch/';
  const header = readFileSync(dir + 'index.json').length;
  let total = header;
  let covered = 0;
  let invalid = 0;
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 18; x++) {
      const tile = readFileSync(dir + 'tiles/' + String(y) + '-' + String(x) + '.bin');
      total += tile.length;
      expect(header + tile.length).toBeLessThan(100000);
      const data = inflateSync(tile);
      expect(data.length).toBe(400 * fields * 4);
      for (let i = 0; i < data.length; i += 4) {
        const value = data.readFloatLE(i);
        if (value === -1) continue;
        covered++;
        if (value < 0 || !Number.isFinite(value)) invalid++;
      }
    }
  }
  expect(covered).toBe(733671);
  expect(invalid).toBe(0);
  expect(total).toBeLessThan(4000000);
});
