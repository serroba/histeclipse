// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { inlandPlan } from './inlandPlan';
import type { InlandSample } from './inlandSource';

it('clears stale river data when a pin changes and distinguishes missing values from zero', async () => {
  const point = { latitude: 10, longitude: 10 };
  const sample: InlandSample = {
    point,
    threshold: null,
    seasonal: (id) => (id === 'SSP2-4.5' ? [] : [0, 0.004, null, 34]),
    peaks: () => [123, null],
  };
  let finish!: (value: InlandSample) => void;
  const late = new Promise<InlandSample>((resolve) => {
    finish = resolve;
  });
  const inland = vi.fn(({ latitude }: { latitude: number }) =>
    latitude === 10 ? late : Promise.resolve(null),
  );
  const view = { year: 2050, scenario: 'SSP2-4.5' as const, point };
  const replace = vi.fn();
  const { root, update } = inlandPlan(vi.fn(), replace);
  update(view, null);
  expect(root.hidden).toBe(true);
  update({ ...view, inland }, null);
  expect(inland).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  update({ ...view, inland, point: { latitude: 0, longitude: 10 } }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('No land sample');
  });
  finish(sample);
  await late;
  expect(root.querySelector('table')).toBeNull();
  update({ ...view, inland }, 'SSP3-7.0');
  await vi.waitFor(() => {
    expect(root.querySelector('table')).not.toBeNull();
  });
  // The path with no estimate is said first, and has no column (#2393).
  expect(root.querySelector('summary')?.nextElementSibling?.textContent).toContain(
    'No estimate on the Intermediate path. See it on:',
  );
  const columns = [...root.querySelectorAll('table:first-of-type thead th')];
  expect(columns.map((th) => th.textContent)).toEqual(['Metric', '1995–2014', 'High SSP3-7.0']);
  root.querySelector<HTMLButtonElement>('.other-paths button:not([hidden])')?.click();
  expect(replace).toHaveBeenCalledExactlyOnceWith('SSP2-4.5', 'SSP1-2.6');
  expect(root.textContent).toContain('No positive historical threshold');
  expect(root.querySelector('td')?.textContent).toBe('0');
  expect(root.textContent).toContain('<0.01');
  update({ ...view, inland, year: 2020 }, null);
  expect(root.textContent).toContain('Choose a period');
  // Averages run to 2100; the peaks are given for two periods only (#2061).
  update({ ...view, inland, year: 2070 }, 'SSP3-7.0');
  expect(root.textContent).toContain('Peak comparisons cover 2041–2060 and 2081–2100 only.');
  expect(root.textContent).not.toContain('Years out of 20');
  update({ ...view, inland, year: 2100 }, 'SSP3-7.0');
  expect(root.textContent).toContain('Annual river peaks · 2081–2100');
  expect(root.textContent).not.toContain('Peak comparisons cover');
  update({ ...view, inland: () => Promise.reject(new Error('offline')) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Water data unavailable');
  });
});
