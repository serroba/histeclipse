import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import * as v from 'valibot';
import index from '../../public/data/heat-population/index.json';
import { HeatPopulationSchema } from './heatPopulation';

it('keeps the population footprint, period order and per-location transfer budget', () => {
  const grid = v.parse(HeatPopulationSchema, index);
  const width = grid.scenarios.length * (grid.starts.length + 1);
  const dir = 'public/data/heat-population/';
  const header = readFileSync(dir + 'index.json').length;
  let total = header;
  let covered = 0;
  let invalid = 0;
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 12; x++) {
      const tile = readFileSync(dir + 'tiles/' + String(y) + '-' + String(x) + '.bin');
      expect(header + tile.length).toBeLessThan(50000);
      total += tile.length;
      const rows = inflateSync(tile);
      expect(rows.length).toBe(900 * width * 4);
      for (let site = 0; site < 900; site++) {
        const offset = site * width * 4;
        const missing = rows.readInt32LE(offset) === -1;
        if (!missing) covered++;
        for (let i = 0; i < width; i++) {
          const people = rows.readInt32LE(offset + i * 4);
          if (missing ? people !== -1 : people < 0 || people > 100000000) invalid++;
        }
      }
      // 23°N, 90°E. SSP1 reference then the four period means from the archive.
      if (y === 3 && x === 9)
        expect(
          Array.from({ length: 5 }, (_, i) => rows.readInt32LE((23 * 30 * width + i) * 4)),
        ).toEqual([14756808, 16058322, 16925363, 15903242, 13840521]);
    }
  }
  expect(covered).toBe(18356);
  expect(invalid).toBe(0);
  expect(total).toBeLessThan(2000000);
});
