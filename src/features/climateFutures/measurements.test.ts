import { expect, it, vi } from 'vitest';
import { parseViewState } from '../../state/url';
import { atYearAhead } from '../../state/yearsAhead';
import type { FeatureCore } from '../feature';
import { measurementVisit } from './measurements';

function journey() {
  const shared = parseViewState(
    '?t=2050-06-01T12:00Z&yw=1750,2100&layers=futures&climate=2:temperature:agreement:timeline:SSP3-7.0:&cam=-34,151,4.5&loc=-33.87,151.21',
    new Date('2026-01-01'),
  ).state;
  let state = shared;
  const change: FeatureCore['change'] = (update) => {
    state = update(state);
  };
  const visit = measurementVisit({
    base: '/',
    fetchJson: vi.fn(),
    refresh: vi.fn(),
    notify: vi.fn(),
    change,
  });
  return {
    shared,
    visit,
    current: () => state,
    year: (next: number) => {
      state = atYearAhead(state, next);
      visit.seen(state);
    },
  };
}

it('returns to the path before a drag across today, maintaining the same pin and camera', () => {
  const { shared, visit, current, year } = journey();
  visit.seen(shared);
  visit.drag(true);
  year(2048);
  year(2033);
  year(2020);
  visit.drag(false);
  const moment = current().time;
  visit.see(2020);
  expect(current()).toMatchObject({
    location: shared.location,
    camera: shared.camera,
    time: moment,
    layers: new Set(['temperature']),
  });
  expect(visit.seen(current())).toBe('Back to 2050 · High path');
  visit.back();
  expect(current()).toEqual(shared);
});

it('offers a way forward without inventing a projection after leaving Climate futures', () => {
  const { shared, visit, current, year } = journey();
  visit.seen(shared);
  visit.seen({ ...shared, layers: new Set() });
  year(1800);
  visit.see(1851);
  expect(current().time.date.year).toBe(1851);
  expect(visit.seen(current())).toBe('See 2050 · High path');
  visit.back();
  expect(current()).toEqual(shared);
});
