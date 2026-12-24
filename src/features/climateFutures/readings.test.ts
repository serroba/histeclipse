import { expect, it } from 'vitest';
import levels from '../../../public/data/warming-levels/index.json';
import amoc from '../../../public/data/amoc-projections.json';
import type { WarmingLevels } from '../../data/warmingLevels';
import { loadAmocProjections } from '../../data/amocProjections';
import { SCENARIOS } from '../../data/warmingTypes';
import { latestLevel } from '../../data/warmingMilestones';
import { atlanticReading, heatReading, mapReading, seaReading, type PlaceView } from './readings';

it('keeps yearly readings independent when scenarios share a milestone or have no map', async () => {
  const index = levels as unknown as WarmingLevels;
  const series = await loadAmocProjections('/', () => Promise.resolve(Response.json(amoc)));
  const views = SCENARIOS.map((scenario): PlaceView => ({
    scenario,
    year: 2100,
    level: latestLevel(index, scenario, 2100),
    point: { latitude: 0, longitude: 0 },
    variable: 'temperature',
    picked: true,
    failed: false,
    fields: {
      amoc: series,
      amocFailed: false,
      sea: null,
      seaFailed: false,
      heat: null,
      heatFailed: true,
      temperature: null,
      precipitation: null,
    },
  }));
  expect(views.map((v) => v.level)).toEqual([1.5, 1.5, 2, 3, 4]);
  expect(views.map((v) => atlanticReading(v).value)).toEqual([
    '−3.8 Sv',
    '−6.1 Sv',
    '−6.8 Sv',
    '−7.9 Sv',
    '−8.9 Sv',
  ]);
  for (const view of views) {
    expect(mapReading(view, 'temperature').note).toBe('Loading…');
    expect(mapReading({ ...view, failed: true }, 'precipitation').note).toBe('Unavailable');
    expect(heatReading(view).note).toBe('Unavailable');
    expect(mapReading({ ...view, level: null }, 'temperature').note).toBe('Before first level');
  }
});

it('marks interpolated sea levels and keeps the likely range separate', () => {
  const levels = { median: 0.17, low: -0.02, high: 0.236 };
  expect(seaReading(levels)).toEqual({ value: '17 cm', note: '−2 to 24' });
  expect(seaReading(levels, true).value).toBe('≈ 17 cm');
});
