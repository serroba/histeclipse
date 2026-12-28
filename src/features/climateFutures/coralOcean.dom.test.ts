// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import series from './oceanSeries.json';
import { coralOcean } from './coralOcean';

// pnpm exec vitest run --maxWorkers=1 src/features/climateFutures/coral*.dom.test.ts
// The panel gets its own series. Only the URL, sheet and pin need the full climateFutures journey.
it('compares both paths and returns to the selected year without losing the reef choice', async () => {
  function show(year: number) {
    update({ year, scenario: 'SSP2-4.5' }, 'SSP5-8.5');
  }
  const jump = vi.fn(show);
  const { root, update } = coralOcean(jump);
  const values = () =>
    [...root.querySelectorAll('.ocean-values strong')].map((node) => node.textContent);
  const [low, high, compare] = root.querySelectorAll('button');
  const initial = ['7.964', '7.931'];

  root.open = true;
  show(2050);
  await vi.waitFor(() => {
    expect(values()).toEqual(initial);
  });
  high?.click();
  expect(jump).not.toHaveBeenCalled();
  expect(values()).toEqual(initial);
  expect(compare?.textContent).toBe('Compare warming in 2081–2100');
  compare?.click();
  expect(jump.mock.calls).toEqual([[2090]]);
  expect(root.textContent).toContain('Surface pH · 2090');
  expect(values()).toEqual(['7.896', '7.707', '+1.51 (1.02–2.19)', '+2.89 (2.01–4.07)']);
  expect(root.querySelector('[aria-live]')?.textContent).toContain('More than 99% further decline');
  expect(compare?.textContent).toBe('Back to 2050');
  compare?.click();
  expect(jump.mock.calls).toEqual([[2090], [2050]]);
  expect(root.textContent).toContain('Surface pH · 2050');
  expect(values()).toEqual(initial);
  expect(high?.getAttribute('aria-pressed')).toBe('true');
  low?.click();
  expect(jump).toHaveBeenCalledTimes(2);
});

it('separates pH in the selected year from late-century warming', async () => {
  const jump = vi.fn();
  const load = vi.fn(() => Promise.resolve(series));
  const { root, update } = coralOcean(jump, load);
  update({ year: 2045, scenario: 'SSP2-4.5' }, null);
  expect(load).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  const late = root.querySelectorAll('button')[2];
  late?.click();
  expect(jump).toHaveBeenCalledWith(2090);
  update({ year: 2090, scenario: 'SSP1-1.9' }, 'SSP5-8.5');
  await vi.waitFor(() => {
    expect(root.textContent).toContain('8.032');
  });
  late?.click();
  expect(jump).toHaveBeenLastCalledWith(2045);
  expect(root.textContent).toContain('7.689–7.728');
  expect(root.textContent).toContain('Very low SSP1-1.9Unavailable');
  expect(root.textContent).toContain('+2.89 (2.01–4.07)');
  update({ year: 2100, scenario: 'SSP2-4.5' }, null);
  expect(root.textContent).toContain('unavailable in 2100');
  expect(root.textContent).toContain('+1.51');
  expect(root.textContent).not.toContain('7.707');
  update({ year: 2050, scenario: 'SSP2-4.5' }, null);
  expect(root.textContent).toContain('7.964');
  expect(root.textContent).not.toContain('+1.51');
  expect(load).toHaveBeenCalledOnce();
});

it('keeps the assessment and warming available if surface pH fails', async () => {
  const { root, update } = coralOcean(vi.fn(), () => Promise.reject(new Error('offline')));
  root.open = true;
  update({ year: 2090, scenario: 'SSP3-7.0' }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Surface pH unavailable.');
  });
  expect(root.textContent).toContain('70–90%');
  expect(root.textContent).toContain('+2.19');
});
