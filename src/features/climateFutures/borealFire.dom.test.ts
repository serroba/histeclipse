// @vitest-environment happy-dom
import { it, expect } from 'vitest';
import { borealFire } from './borealFire';

it('includes fire-induced thaw emissions by default and updates both regions and their interpretation', () => {
  const root = borealFire(document.createElement('details'), document.createElement('details'));
  const values = () => [...root.querySelectorAll('td')].map((cell) => cell.textContent);
  const [include, exclude] = root.querySelectorAll('button');
  expect(values()).toEqual(['+0.35 ± 4.66', '−2.88 ± 4.17']);
  exclude?.click();
  expect(exclude?.getAttribute('aria-pressed')).toBe('true');
  expect(values()).toEqual(['−1.05 ± 4.60', '−3.25 ± 4.17']);
  expect(root.textContent).toContain('cooling average in both');
  include?.click();
  expect(values()[0]).toBe('+0.35 ± 4.66');
  expect(root.textContent).toContain('Alaska average towards warming');
});
