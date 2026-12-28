// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import raw from '../../../public/data/warming-series.json';
import { loadWarmingSeries } from '../../data/warmingSeries';
import { DEFAULT_CLIMATE as CLIMATE } from '../../state/slices/climate';
import type { ClimateShown } from './shown';
import { assessedWarming } from './assessed';

const DEFAULT_CLIMATE: ClimateShown = { ...CLIMATE, year: 2050 };

const read = (data: unknown) =>
  loadWarmingSeries('/', () => Promise.resolve(new Response(JSON.stringify(data))));

it('uses the source years, preserves decline and switches to the fixed period at 2100', async () => {
  const data = await read(raw);
  expect(data.size).toBe(5);
  for (const points of data.values()) {
    expect(points[0]?.[0]).toBe(2015);
    expect(points.at(-1)?.[0]).toBe(2099);
  }
  const { root, update } = assessedWarming(vi.fn());
  const view = {
    ...DEFAULT_CLIMATE,
    scenario: 'SSP2-4.5',
    compare: 'SSP1-1.9',
    year: 2070,
  } as const;
  const text = () => root.querySelector('summary')?.textContent;
  const dots = () => root.querySelectorAll('circle[visibility="visible"]');
  update(view, data);
  // The key and the picture's words name each line's path, with its code (#2418).
  const key = 'Intermediate SSP2-4.5 solid · Very low SSP1-1.9 dashed';
  expect(root.querySelector('.warming-trend .climate-fine')?.textContent).toBe(key);
  expect(root.querySelector('svg')?.getAttribute('aria-label')).toBe(
    'Global warming from 2020 to 2099, ' + key,
  );
  expect(text()).toContain('2070 · 20-year mean');
  expect(text()).toContain('+2.35°C1.89–2.97°C');
  expect(text()).toContain('+1.50°C');
  expect(dots()).toHaveLength(2);
  const at2070 = dots()[0]?.getAttribute('cx');
  update({ ...view, year: 2099 }, data);
  expect(dots()[0]?.getAttribute('cx')).not.toBe(at2070);
  expect(text()).toContain('+1.38°C');
  update({ ...view, year: 2100 }, data);
  expect(text()).toContain('2081–2100');
  expect(text()).toContain('+2.7°C');
  expect(dots()).toHaveLength(0);
  expect(root.textContent).toContain('Curves end in 2099');
  update({ ...view, year: 2020, compare: null }, data);
  expect(text()).toContain('+1.23°C');
  expect(dots()).toHaveLength(1);
  expect(root.querySelector('svg')?.getAttribute('aria-label')).toBe(
    'Global warming from 2020 to 2099, Intermediate SSP2-4.5 solid',
  );
  update(view, null);
  expect(text()).toContain('Between assessed periods');
  expect(root.querySelector<HTMLElement>('.warming-trend')?.hidden).toBe(true);
});

it('rejects duplicated scenarios, incorrect years and inconsistent uncertainty', async () => {
  const first = raw.scenarios[0];
  if (!first) throw new Error('Missing scenario');
  await expect(read({ ...raw, scenarios: raw.scenarios.map(() => first) })).rejects.toThrow(
    'Invalid warming',
  );
  for (const point of [
    [2016, 1, 0, 2],
    [2015, 1, 2, 3],
    [2015, 1, 0, 0],
  ]) {
    const changed = { ...first, points: [point, ...first.points.slice(1)] };
    await expect(read({ ...raw, scenarios: [changed, ...raw.scenarios.slice(1)] })).rejects.toThrow(
      'Invalid warming',
    );
  }
});
