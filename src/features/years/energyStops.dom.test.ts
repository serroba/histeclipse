// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { energyDates } from './energyDates';
import { clusters, createEnergyStops } from './energyStops';

const state: ViewState = {
  ...defaultViewState(new Date('1850-06-01T12:00:00Z')),
  layers: new Set(['empires', 'energy']),
  energyView: 'societies',
};
const industry = { first: 1800, last: 1969 };

it('separates period evidence, estimates and changes in annual reporting', () => {
  const within = (energyView: ViewState['energyView'], first = 1800, last = 2025) =>
    energyDates({ ...state, energyView }, { first, last });
  expect(within('world').map((s) => s.kind)).toEqual([
    'Estimate',
    'Estimate',
    'Estimate',
    'Annual',
    'Annual',
  ]);
  expect(within('planet').map((s) => s.year)).toEqual([1965, 2025]);
  expect(within('societies', 99, 101)).toMatchObject([
    { year: 100, kind: 'Evidence' },
    { year: 101, kind: 'Period', end: 200 },
  ]);
  expect(within('accounts', 1971, 2000).map((s) => s.year)).toEqual([1980, 1990]);
  expect(within('countries').map((s) => s.year)).toEqual([1990, 2000, 2010, 2024]);
  for (const view of ['labour', 'food', 'biomass', 'electricity'] as const)
    expect(within(view).length).toBeGreaterThan(1);
  expect(
    energyDates({ ...state, energyBasis: 'coal' }, industry)
      .filter((s) => s.kind === 'Coverage')
      .map((s) => s.year),
  ).toEqual([1914, 1969]);
  expect(energyDates(state, industry).find((s) => s.year === 1856)?.detail).toContain('Oil');
  expect(within('societies', -9699, 2025)).toEqual([]);
  expect(energyDates({ ...state, planStep: 1 }, industry)).toEqual([]);
  expect(energyDates({ ...state, layers: new Set(['energy', 'futures']) }, industry)).toEqual([]);
});

it('keeps every date accessible without overlapping touch targets at narrow widths', () => {
  for (const range of [industry, { first: -60, last: 200 }]) {
    const dates = energyDates(state, range);
    for (const width of [120, 166, 196, 500, 1024]) {
      const groups = clusters(dates, range, width);
      expect(groups.flatMap((g) => g.dates)).toEqual(dates);
      let edge = 0;
      for (const { centre, dates: stops, width: target } of groups) {
        for (const { year } of stops) {
          const tick = ((year - range.first) / (range.last - range.first)) * width;
          expect(Math.abs(tick - centre)).toBeLessThanOrEqual(target / 2 + 1e-6);
        }
        expect(centre - 23).toBeGreaterThanOrEqual(edge);
        edge = centre + 23;
        expect(edge).toBeLessThanOrEqual(width);
      }
    }
  }
});

it('keeps the same button through playback and visits only a date inside the manual zoom', () => {
  const go = vi.fn();
  const row = createEnergyStops(go);
  const track = document.createElement('div');
  track.className = 'history-track';
  track.append(row.root);
  Object.defineProperty(row.root, 'clientWidth', { value: 170 });
  const zoom = { first: 1850, last: 1915 };
  row.render(state, zoom);
  expect(row.root.hidden).toBe(false);
  const button = row.root.querySelector<HTMLButtonElement>('.energy-date');
  expect(button?.getAttribute('aria-current')).toBe('true');
  button?.click();
  const next = row.root.querySelectorAll<HTMLButtonElement>('.energy-date-list button')[1];
  expect(next?.textContent).toContain('1851');
  const close = vi.fn();
  Object.assign(next?.parentElement ?? {}, { hidePopover: close });
  next?.click();
  expect(close).toHaveBeenCalledOnce();
  expect(go).toHaveBeenCalledWith(1851);
  row.render({ ...state, time: defaultViewState(new Date('1851-06-01')).time }, zoom);
  expect(row.root.querySelector('.energy-date')).toBe(button);
  expect(button?.textContent).toContain('1851');
  expect(row.root.textContent).toContain('Last shared year');
  expect(row.root.textContent).not.toContain('1969');
  row.render({ ...state, layers: new Set() }, zoom);
  expect(row.root.hidden).toBe(true);
});
