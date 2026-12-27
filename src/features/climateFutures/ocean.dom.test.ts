// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import series from './oceanSeries.json';
import { oceanPlan } from './ocean';
import { SCENARIOS } from '../../data/warmingTypes';

it('keeps all five sets of 85 ordered model ranges and absolute levels', () => {
  for (const id of SCENARIOS) {
    for (const rows of Object.values(series.paths[id])) {
      expect(rows).toHaveLength(85);
      expect(
        rows.every(
          ([mid, lo, hi]) =>
            mid !== undefined &&
            lo !== undefined &&
            hi !== undefined &&
            lo >= 0 &&
            lo <= mid &&
            mid <= hi,
        ),
      ).toBe(true);
    }
  }
});

it('loads once on opening and reads the latest comparison even after a move', async () => {
  const jump = vi.fn();
  const load = vi.fn(() => Promise.resolve(series));
  const { root, update } = oceanPlan(jump, load);
  update({ year: 2050, scenario: 'SSP1-1.9' }, null);
  expect(load).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  update({ year: 2050, scenario: 'SSP2-4.5' }, 'SSP5-8.5');
  await vi.waitFor(() => {
    expect(root.textContent).toContain('1.617');
  });
  expect(root.textContent).toContain('Intermediate SSP2-4.5');
  expect(root.textContent).toContain('Very high SSP5-8.5');
  expect(root.textContent).toContain('7.914–7.948');
  update({ year: 2100, scenario: 'SSP1-2.6' }, null);
  expect(root.textContent).toContain('unavailable in 2100');
  expect(root.textContent).not.toContain('1.617');
  root.querySelector('button')?.click();
  expect(jump).toHaveBeenCalledWith(2099);
  update({ year: 2099, scenario: 'SSP1-1.9' }, null);
  expect(root.textContent).toContain('8.041');
  expect(load).toHaveBeenCalledOnce();
});

it('leaves failed series and missing years empty', async () => {
  const failed = oceanPlan(vi.fn(), () => Promise.reject(new Error('offline')));
  failed.root.open = true;
  failed.update({ year: 2050, scenario: 'SSP2-4.5' }, null);
  await vi.waitFor(() => {
    expect(failed.root.textContent).toContain('Series unavailable');
  });
  const panel = oceanPlan(vi.fn());
  panel.root.open = true;
  panel.update({ year: 2014, scenario: 'SSP2-4.5' }, null);
  await vi.waitFor(() => {
    expect(panel.root.textContent).toContain('Unavailable');
  });
});
it('separates the late-century window from cumulative heat gain in 2100', () => {
  const jump = vi.fn();
  const { root, update } = oceanPlan(jump);
  root.open = true;
  const data = root.querySelector('section');
  update({ year: 2080, scenario: 'SSP1-1.9' }, null);
  expect(data?.textContent).not.toContain('Surface warming');
  data?.querySelector('button')?.click();
  expect(jump).toHaveBeenCalledWith(2090);
  update({ year: 2081, scenario: 'SSP1-1.9' }, 'SSP2-4.5');
  expect(data?.textContent).toContain('Unavailable');
  expect(data?.textContent).toContain('+1.51 (1.02–2.19)');
  expect(data?.textContent).not.toContain('Heat gain · likely');
  update({ year: 2100, scenario: 'SSP1-2.6' }, 'SSP5-8.5');
  expect(data?.textContent).toContain('4× (2–9×)');
  expect(data?.textContent).toContain('−11.2 ± 7.7');
  expect(data?.textContent).toContain('4–8×');
  expect(data?.textContent).toContain('3–34 cm');
  expect(data?.textContent).toContain('1–10 cm');
  update({ year: 2040, scenario: 'SSP3-7.0' }, null);
  expect(data?.textContent).not.toContain('−11.2');
});
