import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { expect, it } from 'vitest';
import raw from '../../public/data/climate-regions/index.json';
import { insideWrapped } from '../util/polygons';
import { ClimateRegionsSchema, RegionalSeriesSchema } from './climateRegions';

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

function series(id: string) {
  return v.parse(
    RegionalSeriesSchema,
    JSON.parse(readFileSync('public/data/climate-regions/series/' + id + '.json', 'utf8')),
  );
}

it('publishes every combination once per region, from the same Atlas release', () => {
  for (const { id } of regions) {
    const { region, source, rows } = series(id);
    expect(region).toBe(id);
    expect(source).toBe(raw.source);
    expect(new Set(rows.map((r) => [r.scenario, r.start, r.season].join('/'))).size).toBe(60);
    for (const { temperature, precipitation } of rows) {
      for (const item of [temperature, precipitation]) {
        expect(item).not.toBeNull();
        if (!item) continue;
        const [median, low, high, up, down, n] = item;
        expect(low).toBeLessThanOrEqual(median);
        expect(median).toBeLessThanOrEqual(high);
        expect(up + down).toBeLessThanOrEqual(n);
      }
    }
  }
});

// Independently recomputed from monthly CSVs, including the smaller late-century sample.
it.each([
  ['EAU', 2041, 'Dec–Feb', [1.6, 1.3, 2.3, 34, 0, 34], [12.9, -31.3, 45.5, 18, 15, 33]],
  ['NEU', 2041, 'Dec–Feb', [2.2, 1.1, 3.3, 34, 0, 34], [19.3, 9.4, 31.2, 33, 0, 33]],
  ['SAH', 2081, 'Sep–Nov', [5.4, 4.1, 6.6, 32, 0, 32], [2.7, -3, 20, 20, 11, 31]],
] as const)(
  'matches monthly land-and-sea means for %s',
  (id, start, season, temperature, precipitation) => {
    expect(series(id).rows).toContainEqual({
      scenario: 'SSP5-8.5',
      start,
      season,
      temperature,
      precipitation,
    });
  },
);
