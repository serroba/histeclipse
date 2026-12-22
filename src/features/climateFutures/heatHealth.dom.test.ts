// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { heatHealth } from './heatHealth';

it('changes the assumed population while holding the local heat sample fixed', () => {
  const { root, update } = heatHealth();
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
  expect(values()).toEqual(['12,300', 'Unavailable']);
  const group = root.querySelector('select');
  if (!group) throw new Error('Missing population selector');
  group.value = '10000';
  group.dispatchEvent(new Event('change'));
  expect(values()).toEqual(['123,000', 'Unavailable']);
  update({ start: 2060, paths: ['SSP3-7.0'], sample: () => [null, null, null, [0, 0, 1]] });
  expect(values()).toEqual(['0']);
});
