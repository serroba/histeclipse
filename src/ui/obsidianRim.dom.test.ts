// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { aboutMethod } from '../sources/datingMethods';
import { withMethodModel } from './methodModels';

it('shows how the same glass can develop different rims in the same time (#1501)', () => {
  const host = document.createElement('div');
  const card = withMethodModel('obsidian', aboutMethod('obsidian'));
  expect(card.note).toContain('OHD is unreliable.');
  expect(card.links[0]?.href).toBe('https://doi.org/10.1006/jasc.1998.0342');
  const stop = card.model?.mount(host);
  const slider = host.querySelector('input');
  if (!slider) throw new Error('Missing time slider');
  const rims = (step: number) => {
    slider.value = String(step);
    slider.dispatchEvent(new Event('input'));
    return Array.from(host.querySelectorAll('rect'), (rim) => Number(rim.getAttribute('height')));
  };
  expect(rims(0)).toEqual([0, 0]);
  expect(rims(25)).toEqual([10, 20]);
  expect(rims(100)).toEqual([20, 40]);
  expect(slider.getAttribute('aria-valuetext')).toBe('Step 100 of 100');
  expect(host.textContent).toContain('both flakes are the same age');
  stop?.();
  expect(host.children).toHaveLength(0);
});
