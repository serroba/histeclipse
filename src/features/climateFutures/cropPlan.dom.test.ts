// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { cropPlan } from './cropPlan';
import type { CropSample } from './cropSource';

const point = { latitude: 23, longitude: 90 };
const view = { point, year: 2050, scenario: 'SSP1-2.6' as const };
const sample: CropSample = {
  point,
  yieldAt: (crop, water, path, start) => {
    if (crop === 'soy') return null;
    if (path === null) return water ? 4 : 0;
    if (path === 'SSP2-4.5') return null;
    return start === 2040 ? 2 : 3;
  },
};

it('keeps crop selection while the timeline and paths change', async () => {
  const jump = vi.fn();
  const compare = vi.fn();
  const crops = vi.fn(() => Promise.resolve(sample));
  const replace = vi.fn();
  const { root, update } = cropPlan(jump, compare, replace);
  update(view, null);
  expect(root.hidden).toBe(true);
  update({ ...view, crops }, 'SSP2-4.5');
  expect(crops).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.querySelector('table')).toBeTruthy();
  });
  expect(root.querySelector('summary')?.nextElementSibling?.textContent).toContain(
    'No estimate on the Intermediate path. See it on:',
  );
  expect([...root.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual([
    'Water',
    '1995–2014',
    'Low SSP1-2.6',
  ]);
  expect(root.textContent).toContain('0.00');
  expect(root.textContent).toContain('+2.00');
  expect(root.textContent).toContain('-2.00');
  root.querySelector<HTMLButtonElement>(':scope > .climate-row button')?.click();
  expect(jump).toHaveBeenCalledWith(2030);
  root.querySelector<HTMLButtonElement>('details > button')?.click();
  expect(compare).toHaveBeenCalledOnce();
  // One tap on a path that has an estimate puts it in the place of the one that has none.
  root.querySelector<HTMLButtonElement>('.other-paths button:not([hidden])')?.click();
  expect(replace).toHaveBeenCalledExactlyOnceWith('SSP2-4.5', 'SSP5-8.5');
  const select = root.querySelector('select');
  if (!select) throw new Error('Missing crop selector');
  select.value = 'soy';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  expect(root.textContent).toContain('No complete yield series');
  update({ ...view, crops, year: 2090 }, null);
  expect(root.textContent).toContain('No complete yield series');
  expect(root.textContent).toContain('2080–2099');
  update({ ...view, crops, year: 2100 }, null);
  expect(root.textContent).toContain('Choose a year');
  expect(crops).toHaveBeenCalledOnce();
});

it('drops a late result when the pin moves and retries failed requests', async () => {
  let finish!: (result: CropSample) => void;
  const late = new Promise<CropSample>((resolve) => {
    finish = resolve;
  });
  const crops = vi
    .fn(() => Promise.resolve(sample))
    .mockReturnValueOnce(late)
    .mockRejectedValueOnce(new Error('offline'));
  const { root, update } = cropPlan(vi.fn(), vi.fn(), vi.fn());
  root.open = true;
  update({ ...view, crops }, null);
  update({ ...view, crops, point: { latitude: 0, longitude: 0 } }, null);
  finish(sample);
  await late;
  expect(root.querySelector('table')).toBeNull();
  expect(root.textContent).toContain('Crop data unavailable');
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.querySelector('table')).toBeTruthy();
  });
});
