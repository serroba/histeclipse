import { expect, it, vi } from 'vitest';
import { reportingAt, reportingPoints } from './reportingPoints';
import { statusOf, coverageDots } from './coverageKey';
import { globeSeries } from './estimatedRates';
import data from '../../../public/data/energy-metabolism.json';
import * as v from 'valibot';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';

it('selects each additional location, including neighbouring islands, without extending the mainland', () => {
  expect(Object.keys(reportingPoints)).toHaveLength(29);
  for (const [code, point] of Object.entries(reportingPoints))
    expect(reportingAt([], point)).toBe(code);
  const shapes = [
    {
      code: 'CHN',
      rings: [
        [
          [113, 21],
          [116, 21],
          [116, 25],
          [113, 25],
          [113, 21],
        ] as const,
      ],
    },
  ];
  expect(reportingAt(shapes, { longitude: 114.1, latitude: 22.45 })).toBe('HKG');
  expect(reportingAt(shapes, { longitude: 114.1, latitude: 22.57 })).toBe('CHN');
  expect(reportingAt([], { longitude: 0, latitude: 0 })).toBeNull();
});
it('accounts for each reporting area in every year while keeping gaps distinct from zero', () => {
  const file = v.parse(EnergyMetabolismSchema, data);
  const counts = new Map<string, number>();
  for (const code of Object.keys(file.countries)) {
    for (const point of globeSeries(file, code)) {
      const status = statusOf(point, 'person');
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
  }
  expect(Object.fromEntries(counts)).toEqual({
    Matched: 6312,
    Estimated: 1044,
    'No population match': 11,
    'No balance': 263,
  });
  const place = {
    code: 'BES',
    name: 'Caribbean Netherlands',
    series: globeSeries(file, 'BES'),
    point: reportingPoints['BES'],
  };
  const fly = vi.fn();
  const marks = coverageDots(
    { areas: [place, { ...place, point: undefined }], cases: [], selected: ['BES'] },
    1990,
    'person',
    fly,
  );
  expect(marks).toHaveLength(1);
  expect(marks[0]?.height).toBeNull();
  expect(marks[0]?.label).toBe('BES · No balance');
  marks[0]?.focus?.();
  expect(fly).toHaveBeenCalledWith(place.point);
});
