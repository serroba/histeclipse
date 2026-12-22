import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as v from 'valibot';
import { expect, it } from 'vitest';
import index from '../../public/data/watergap/index.json';
import { WatergapSchema } from './watergap';

it('keeps one footprint, 20-year peak counts and bounded on-demand transfers across the world', () => {
  v.parse(WatergapSchema, index);
  const dir = 'public/data/watergap/tiles/';
  expect(readdirSync(dir)).toHaveLength(162);
  let bytes = 0;
  let land = 0;
  const cells = 400;
  const plane = 275 * cells;
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 18; x++) {
      const file = readFileSync(dir + String(y) + '-' + String(x) + '.bin');
      expect(file.length).toBeLessThan(220000);
      bytes += file.length;
      const data = inflateSync(file);
      expect(data.length).toBe(plane * 2);
      const code = (i: number) => data.readUInt8(i) + 256 * data.readUInt8(i + plane);
      for (let site = 0; site < cells; site++) {
        const covered = code(site) !== 65535;
        if (covered) land++;
        for (let i = 0; i < 275; i++) {
          const value = code(i * cells + site);
          if (i >= 262 && i % 2 === 0) {
            if (value !== 65535 && (!covered || value > 20))
              throw new Error('Invalid exceedance count');
          } else if ((value !== 65535) !== covered) throw new Error('Water footprint changed');
        }
      }
    }
  }
  expect(land).toBe(16863);
  expect(bytes).toBeLessThan(9700000);
});
