// @vitest-environment happy-dom
import { it, expect, vi } from 'vitest';
import { earthEvents, eventGuide } from './earthEvents';

it('distinguishes alternative estimates, gaps and dates outside the view', () => {
  expect(earthEvents(55, 0).here).toHaveLength(0);
  expect(earthEvents(55, 0).next?.estimate.max).toBe(52.8);
  expect(earthEvents(34, 0).here.map((x) => x.event.title)).toEqual([
    'India meets Asia',
    'Antarctic ice sheet forms',
  ]);
  expect(earthEvents(201.564, 0).here.filter((x) => x.event.kind === 'extinction')).toHaveLength(1);
  expect(earthEvents(150, 80).next).toBeUndefined();
  expect(earthEvents(0, 0).here).toHaveLength(0);
});
it('can follow more than one date and return to the original tree age', () => {
  const jump = vi.fn();
  const guide = eventGuide(jump);
  guide.show(247, 45);
  expect(guide.root.textContent).toContain('Pangaea breaks up');
  guide.root.querySelector('button')?.click();
  expect(jump).toHaveBeenCalledWith(240);
  guide.show(240, 45);
  expect(guide.root.querySelector('a')?.href).toMatch(/^https:/);
  guide.root.querySelector<HTMLButtonElement>('button:last-child')?.click();
  expect(jump).toHaveBeenLastCalledWith(201.6);
  guide.show(201.6, 45);
  guide.root.querySelector('button')?.click();
  expect(jump).toHaveBeenLastCalledWith(247);
  guide.reset();
  guide.show(10, 5);
  expect(guide.root.childElementCount).toBe(0);
});
