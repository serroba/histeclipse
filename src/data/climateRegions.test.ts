import * as v from 'valibot';
import { expect, it } from 'vitest';
import raw from '../../public/data/climate-regions/index.json';
import { insideWrapped } from '../util/polygons';
import { ClimateRegionsSchema } from './climateRegions';

const { regions } = v.parse(ClimateRegionsSchema, raw);

it('keeps one region per Atlas column, including regions split at 180°', () => {
  expect(new Set(regions.map((r) => r.id)).size).toBe(58);
  expect(regions.filter((r) => r.rings.length > 1).map((r) => r.id)).toEqual([
    'RAR',
    'NPO',
    'EPO',
    'SPO',
  ]);
});

it.each([
  ['Sydney coast', -33.87, 151.21, 'EAU'],
  ['London', 51.5, -0.1, 'NEU'],
  ['Sahara', 24, 12, 'SAH'],
  ['central Australia', -24, 134, 'CAU'],
  ['Pacific east of date line', 0, -179.5, 'EPO'],
  ['Pacific west of date line', 0, 179.5, 'EPO'],
  ['Russian Arctic', 69, -179, 'RAR'],
] as const)('locates %s in just one reference region', (_, lat, lon, id) => {
  const matches = regions.filter((r) => insideWrapped(r.rings, lon, lat));
  expect(matches.map((r) => r.id)).toEqual([id]);
});
