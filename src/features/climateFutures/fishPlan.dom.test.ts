// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { fishPlan, type FishSource } from './fishPlan';

const point = { latitude: 54.5, longitude: 2.5 };
const view = { year: 2030, point, scenario: 'SSP1-2.6' as const };

it('compares changes to each climate run’s own baseline and reports agreement at display precision', async () => {
  const load: FishSource = () =>
    Promise.resolve({
      point,
      monthly(model, path, start) {
        const first = model === 'GFDL-ESM4';
        const base = first ? 10 : 20;
        if (path === null) return base;
        if (start === 2020) return path === 'SSP1-2.6' ? base * 1.02 : 14;
        if (start === 2040) return path === 'SSP1-2.6' ? 0 : base * 0.99999;
        return first ? base : 7;
      },
    });
  const fisheries = vi.fn(load);
  const { root, update } = fishPlan(vi.fn(), vi.fn(), vi.fn());
  update({ ...view, fisheries }, 'SSP5-8.5');
  expect(fisheries).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.querySelector('table')).toBeTruthy();
  });
  const cells = () => Array.from(root.querySelectorAll('td'), (td) => td.textContent);
  expect(cells()).toEqual(['+2%', '+40%', '+2%', '-30%', 'Both rise', 'Opposite']);
  expect(root.textContent).toContain('2020–2039 · 1° cell at 54.5°N 2.5°E');
  update({ ...view, fisheries, year: 2050 }, 'SSP5-8.5');
  expect(cells()).toEqual(['-100%', '0%', '-100%', '0%', 'Both fall', 'Both near zero change']);
  update({ ...view, fisheries, year: 2080 }, null);
  expect(cells()).toEqual(['0%', '-65%', 'Mixed']);
  // The series ends in 2099: 2100 is not given the last period's figures (#2061).
  update({ ...view, fisheries, year: 2100 }, null);
  expect(root.textContent).toContain('Choose a year from 2020 to 2099.');
  expect(cells()).toEqual([]);
  expect(fisheries).toHaveBeenCalledOnce();
});

it('distinguishes missing sea cells, zero references and unsupported paths', async () => {
  const fisheries: FishSource = () =>
    Promise.resolve({
      point,
      monthly: (model, path) => (model === 'GFDL-ESM4' || path === 'SSP3-7.0' ? null : 0),
    });
  const { root, update } = fishPlan(vi.fn(), vi.fn(), vi.fn());
  root.open = true;
  update({ ...view, fisheries }, 'SSP3-7.0');
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Zero base');
  });
  // The path with no estimate is said first, and has no column (#2393).
  expect(root.querySelector('summary')?.nextElementSibling?.textContent).toContain(
    'No estimate on the High path. See it on:',
  );
  expect(root.querySelectorAll('thead th')).toHaveLength(2);
  expect(root.querySelector('td')?.textContent).toBe('—');
  // With no path that has one, there is no table of changes to draw.
  update({ ...view, scenario: 'SSP2-4.5', fisheries }, null);
  expect(root.querySelector('table')).toBeNull();
  expect(root.textContent).toContain('No estimate on the Intermediate path.');
  update({ ...view, fisheries: () => Promise.resolve({ point, monthly: () => null }) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Try a pin offshore');
  });
  expect(root.querySelector('table')).toBeNull();
});
