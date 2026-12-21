// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { heatExposure, type HeatSample } from './exposure';

const view = {
  year: 2050,
  scenario: 'SSP2-4.5' as const,
  point: { latitude: 1.35, longitude: 103.82 },
};
const sample: HeatSample = (id, start) => [
  [id === null ? 0 : id === 'SSP2-4.5' ? (start - 2000) / 10 : 9, 0, 12],
  null,
  [365, 355, 365],
];
function open(root: HTMLDetailsElement) {
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
}
it('compares each path with the same historical sample on demand and stops at 2099', async () => {
  const jump = vi.fn();
  const { root, update } = heatExposure(jump);
  const exposure = vi.fn(() => Promise.resolve(sample));
  update(view, null);
  expect(root.hidden).toBe(true);
  update({ ...view, exposure }, 'SSP5-8.5');
  expect(exposure).not.toHaveBeenCalled();
  open(root);
  expect(root.textContent).toContain('Loading heat');
  await vi.waitFor(() => {
    expect(root.textContent).toContain('2040–2059');
  });
  expect(exposure).toHaveBeenCalledExactlyOnceWith(1, 104);
  const row = () =>
    [...root.querySelectorAll('tbody tr:first-child strong')].map((s) => s.textContent);
  expect(row()).toEqual(['0.0', '4.0', '9.0']);
  expect(root.querySelector('[aria-label="Unavailable"]')?.textContent).toBe('—');
  expect(root.textContent).toContain('1995–2014');
  expect(root.textContent).toContain('355.0–365.0');
  for (const year of [2020, 2039, 2040, 2060, 2080, 2099]) {
    update({ ...view, exposure, year }, null);
    expect(row()).toEqual(['0.0', (Math.floor((year - 2000) / 20) * 2).toFixed(1)]);
  }
  update({ ...view, exposure, year: 2100 }, null);
  expect(root.querySelector('table')).toBeNull();
  root.querySelector('button')?.click();
  expect(jump).toHaveBeenCalledWith(2090);
  expect(exposure).toHaveBeenCalledOnce();
});

it('ignores a slow earlier pin, wraps the date line and separates absent land from failed loads', async () => {
  const { root, update } = heatExposure(vi.fn());
  let finish!: (data: HeatSample) => void;
  const pending = new Promise<HeatSample>((resolve) => {
    finish = resolve;
  });
  const exposure = vi.fn((lat: number) => (lat === 1 ? pending : Promise.resolve(null)));
  update({ ...view, exposure }, null);
  open(root);
  update({ ...view, exposure, point: { latitude: -24, longitude: 179.9 } }, null);
  expect(exposure).toHaveBeenLastCalledWith(-24, -180);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('No land sample');
  });
  finish(sample);
  await pending;
  expect(root.querySelector('table')).toBeNull();
  update({ ...view, exposure: () => Promise.reject(new Error('offline')) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Heat data unavailable');
  });
});
