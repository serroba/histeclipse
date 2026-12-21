import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as v from 'valibot';
import { expect, it } from 'vitest';
import index from '../../public/data/heat-exposure/index.json';
import { HeatExposureSchema } from './heatExposure';

const folder = 'public/data/heat-exposure/tiles/';
it('preserves all periods and percentile positions and keeps the transfer within budget', () => {
  const header = v.parse(HeatExposureSchema, index);
  const periods = 1 + header.scenarios.length * header.starts.length;
  const plane = periods * header.metrics.length * header.statistics.length * 400;
  const tiles = readdirSync(folder);
  expect(tiles).toHaveLength(162);
  let total = 0;
  let land = 0;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 18; col++) {
      const tile = readFileSync(folder + String(row) + '-' + String(col) + '.bin');
      total += tile.length;
      expect(tile.length).toBeLessThan(490000);
      const bytes = inflateSync(tile);
      expect(bytes.length).toBe(plane * 2);
      const value = (i: number) => bytes.readUInt8(i) + 256 * bytes.readUInt8(plane + i);
      let invalid = 0;
      for (let site = 0; site < 400; site++) {
        const covered = value(12 * 400 + site) !== 65535;
        if (covered) land++;
        for (let i = site; i < plane; i += 1200) {
          const median = value(i);
          const low = value(i + 400);
          const high = value(i + 800);
          if (!covered && (median !== 65535 || low !== 65535 || high !== 65535)) invalid++;
          if (
            median !== 65535 &&
            low !== 65535 &&
            high !== 65535 &&
            (low > median || median > high || high > 3660)
          )
            invalid++;
        }
      }
      expect(invalid).toBe(0);
    }
  }
  expect(land).toBe(17148);
  expect(total).toBeLessThan(10000000);
});
