import * as v from 'valibot';
import { expect, it } from 'vitest';
import index from '../../public/data/coast-gauges/index.json';
import { CoastGaugesSchema } from './coastGauges';

it('keeps coincident records, station units and ordered frequency percentiles across all six snapshots', () => {
  const { gauges } = v.parse(CoastGaugesSchema, index);
  const stations = new Set<string>();
  for (const [name, lat, lon, rows] of gauges) {
    stations.add([name, lat, lon].join('/'));
    for (const [, low, mid, high] of rows)
      if (low <= 0 || low > mid || high < mid) throw new Error(name);
  }
  expect(stations.size).toBe(635);
  expect(new Set(gauges.map(([, lat, lon]) => [lat, lon].join('/'))).size).toBe(560);
  const sydney = gauges.find(([name]) => name === 'Fort Denison');
  expect(sydney?.[3][2]).toEqual([196, 34.412417, 99.146946, 282.480641]);
  expect(sydney?.[3][5]).toEqual([779, 9321.860659, 18262.5, 18262.5]);
});
