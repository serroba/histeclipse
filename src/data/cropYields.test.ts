import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import * as v from 'valibot';
import index from '../../public/data/crop-yields/index.json';
import { CropYieldsSchema } from './cropYields';

it('keeps the half-degree grid, complete seasons and transfer budget', () => {
  const grid = v.parse(CropYieldsSchema, index);
  const fields =
    grid.crops.length * grid.water.length * (1 + grid.scenarios.length * grid.starts.length);
  const dir = 'public/data/crop-yields/';
  const header = readFileSync(dir + 'index.json').length;
  let total = header;
  let covered = 0;
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < 36; x++) {
      const tile = readFileSync(dir + 'tiles/' + String(y) + '-' + String(x) + '.bin');
      expect(header + tile.length).toBeLessThan(100000);
      total += tile.length;
      const bytes = inflateSync(tile);
      expect(bytes.length).toBe(400 * fields * 2);
      for (let i = 0; i < bytes.length; i += 2) if (bytes.readUInt16LE(i) !== 65535) covered++;
      // 22.75°N 90.25°E. Both maize treatments, all periods from the archive.
      if (y === 6 && x === 27)
        expect(
          Array.from({ length: 18 }, (_, i) => bytes.readUInt16LE(2 * (14 * 20 + 400 * i))),
        ).toEqual([
          220, 65535, 189, 233, 190, 221, 190, 150, 126, 568, 569, 562, 541, 537, 567, 538, 507,
          458,
        ]);
    }
  }
  expect(covered).toBe(2334828);
  expect(total).toBeLessThan(5000000);
});
