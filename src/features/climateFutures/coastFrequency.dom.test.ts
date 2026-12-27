// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { coastFrequency } from './coastFrequency';

it('reports the worldwide median rate at the selected snapshot and keeps coverage gaps', () => {
  const { root, update } = coastFrequency();
  const rows = () => Array.from(root.querySelectorAll('dd'), (e) => e.textContent);
  update(2050, ['SSP1-2.6', 'SSP5-8.5']);
  expect(rows()).toEqual(['19× · about once every 5 years', '30× · about once every 3 years']);
  // Each rate is labelled with its path's name and code (#2418).
  expect(Array.from(root.querySelectorAll('dt'), (e) => e.textContent)).toEqual([
    'Low SSP1-2.6',
    'Very high SSP5-8.5',
  ]);
  update(2100, ['SSP2-4.5', 'SSP5-8.5']);
  expect(rows()).toEqual(['325× · 3.3 times per year', '532× · 5.3 times per year']);
  update(2099, ['SSP3-7.0', 'SSP2-4.5']);
  expect(rows()).toEqual(['Pathway unavailable.', 'Choose 2050 or 2100.']);
  update(2100, ['SSP1-2.6']);
  expect(rows()).toEqual(['163× · 1.6 times per year']);
  expect(root.textContent).toContain('634 gauges worldwide');
  expect(root.textContent).toContain('1995–2014');
});
