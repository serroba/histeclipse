// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { heatHealth } from './heatHealth';

it('changes the assumed population while holding the local heat sample fixed', () => {
  const { root, update } = heatHealth();
  root.open = true;
  update({
    start: 2040,
    paths: ['SSP2-4.5', 'SSP5-8.5'],
    sample: (id, start) => [
      null,
      null,
      null,
      id === 'SSP2-4.5' && start === 2040 ? [12.3, 10, 15] : null,
    ],
  });
  const values = () => [...root.querySelectorAll('strong')].map((node) => node.textContent);
  expect(values()).toEqual(['—', '—']);
  const group = root.querySelector('select');
  if (!group) throw new Error('Missing population selector');
  group.value = '10000';
  group.dispatchEvent(new Event('change'));
  expect(values()).toEqual(['123K person-days', '—']);
  update({
    start: 2060,
    paths: ['SSP3-7.0'],
    sample: () => [null, null, null, [0, 0, 1]],
  });
  expect(values()).toEqual(['0 person-days']);
});

it('ignores a late population response after the pin changes and preserves examples offline', async () => {
  const { root, update } = heatHealth();
  const sample = () => [null, null, null, [10, 5, 15] as const];
  let finish!: () => void;
  const old = new Promise<() => number>((resolve) => {
    finish = () => {
      resolve(() => 900);
    };
  });
  const source = vi.fn(() => old);
  const period = { start: 2040, paths: ['SSP1-2.6' as const] };
  update({
    ...period,
    sample: Object.assign(() => sample(), { population: source }),
  });
  expect(source).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  expect(source).toHaveBeenCalledOnce();
  update({
    ...period,
    sample: Object.assign(() => sample(), {
      population: () => Promise.reject(new Error('offline')),
    }),
  });
  finish();
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Unavailable');
  });
  const group = root.querySelector('select');
  if (!group) throw new Error('Missing population selector');
  group.value = '1000';
  group.dispatchEvent(new Event('change'));
  expect(root.textContent).toContain('10K person-days');
});
