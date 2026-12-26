// @vitest-environment happy-dom
import { expect, it } from 'vitest';

import { PRESENT_YEAR } from '../../time/present';
import { countedToday, damageCosts } from './damageCosts';

it('counts a later harm for less, the more so the higher the rate, and never a past one', () => {
  expect(countedToday(100, 3, 0)).toBe(100);
  expect(countedToday(100, 3, 1)).toBeCloseTo(97.09, 2);
  expect(countedToday(100, 5, 30)).toBeCloseTo(23.14, 2);
  expect(countedToday(100, 1, 30)).toBeCloseTo(74.19, 2);
  expect(countedToday(100, 5, -10)).toBe(100);
});

it('gives no figure for the world, says how sure the IPCC is, and follows the bar’s year (#2060)', () => {
  const story = damageCosts();
  const { root } = story;
  story.update(PRESENT_YEAR + 30);
  expect(root.textContent).toContain('No single figure is given here');
  expect(root.textContent).toContain('low confidence');
  expect(root.textContent).toContain('withdrew it in December 2025');
  const counted = () => [...root.querySelectorAll('.cost-rates strong')].map((e) => e.textContent);
  expect(counted()).toEqual(['£74', '£41', '£23']);
  expect(root.textContent).toContain(`£100 of harm in ${String(PRESENT_YEAR + 30)}`);
  story.update(PRESENT_YEAR);
  expect(counted()).toEqual(['£100', '£100', '£100']);
  expect(root.querySelectorAll('a')).toHaveLength(3);
});
