// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import type { ScenarioId } from '../../data/warmingTypes';
import { otherPaths, pathNames } from './otherPaths';

it('names paths as the bar does', () => {
  expect(pathNames(['SSP2-4.5'])).toBe('the Intermediate path');
  expect(pathNames(['SSP1-1.9', 'SSP2-4.5'])).toBe('the Very low and Intermediate paths');
  expect(pathNames(['SSP1-2.6', 'SSP3-7.0', 'SSP5-8.5'])).toBe('the Low, High and Very high paths');
});

it('says a path has no estimate, offers those that have, and puts the one tapped in its place', () => {
  const replace = vi.fn();
  const paths = otherPaths(['SSP1-2.6', 'SSP3-7.0', 'SSP5-8.5'], replace);
  const { root } = paths;
  const update = (picked: ScenarioId[]) => paths.update(picked);
  const offered = () =>
    [...root.querySelectorAll('button')]
      .filter((each) => !each.hasAttribute('hidden'))
      .map((each) => each.textContent);
  // Every path picked has an estimate: nothing to say.
  expect(update(['SSP3-7.0', 'SSP1-2.6'])).toEqual(['SSP3-7.0', 'SSP1-2.6']);
  expect(root.hidden).toBe(true);
  expect(update(['SSP2-4.5'])).toEqual([]);
  expect(root.hidden).toBe(false);
  expect(root.textContent).toContain('No estimate on the Intermediate path. See it on:');
  expect(offered()).toEqual(['Low path', 'High path', 'Very high path']);
  root.querySelectorAll('button')[1]?.click();
  expect(replace).toHaveBeenLastCalledWith('SSP2-4.5', 'SSP3-7.0');
  // Compared with a path that has one: that one is shown, and is not offered again.
  expect(update(['SSP5-8.5', 'SSP1-1.9'])).toEqual(['SSP5-8.5']);
  expect(root.textContent).toContain('No estimate on the Very low path.');
  expect(offered()).toEqual(['Low path', 'High path']);
  root.querySelector('button')?.click();
  expect(replace).toHaveBeenLastCalledWith('SSP1-1.9', 'SSP1-2.6');
  // Neither has one: the first gives way.
  expect(update(['SSP1-1.9', 'SSP2-4.5'])).toEqual([]);
  expect(root.textContent).toContain('No estimate on the Very low and Intermediate paths.');
  root.querySelector('button')?.click();
  expect(replace).toHaveBeenLastCalledWith('SSP1-1.9', 'SSP1-2.6');
});
