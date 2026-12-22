// @vitest-environment happy-dom
import { it, expect } from 'vitest';
import { thawWarming } from './thawWarming';

it('shows only the four published years and preserves overlapping, non-monotonic ranges', () => {
  const root = thawWarming();
  const buttons = [...root.querySelectorAll('button')];
  const medians = () => [...root.querySelectorAll('tbody b')].map((b) => b.textContent);
  expect(buttons.map((b) => b.textContent)).toEqual(['2050', '2100', '2200', '2300']);
  expect(medians()).toEqual(['+0.06', '+0.08', '+0.08', '+0.09']);
  expect(root.querySelector('caption')?.textContent).toContain('2100');
  buttons[0]?.click();
  expect(medians()).toEqual(Array(4).fill('+0.03'));
  expect(root.textContent).toContain('0.02–0.05');
  buttons[2]?.click();
  expect(medians()).toEqual(['+0.10', '+0.16', '+0.18', '+0.14']);
  buttons[3]?.click();
  expect(root.querySelectorAll('[aria-pressed=true]')).toHaveLength(1);
  expect(buttons[3]?.getAttribute('aria-pressed')).toBe('true');
  expect(medians()).toEqual(['+0.11', '+0.19', '+0.24', '+0.16']);
  expect(root.textContent).toContain('0.16–0.39');
  expect(root.textContent).not.toContain('0.02–0.05');
});
