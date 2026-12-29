// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { curveDetail, curveRange } from './curveDetail';

it('opens one record at a time and returns focus to its disclosure on Escape', () => {
  const stack = document.createElement('div');
  const controls = ['Sea level', 'CO₂'].map((name) => {
    const root = document.createElement('div');
    stack.append(root);
    curveDetail(root, name);
    const button = root.querySelector('button');
    if (!button) throw new Error('Missing disclosure');
    return button;
  });
  document.body.append(stack);
  const [sea, air] = controls;
  if (!sea || !air) throw new Error('Missing controls');
  sea.click();
  expect(sea.getAttribute('aria-expanded')).toBe('true');
  air.click();
  expect(sea.getAttribute('aria-expanded')).toBe('false');
  expect(air.getAttribute('aria-expanded')).toBe('true');
  vi.spyOn(air, 'checkVisibility').mockReturnValue(true);
  air.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
  expect(air.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(air);
  stack.remove();
});

it('offers a reversible zoom only when the selected year fits', () => {
  const set = vi.fn();
  const { button, show } = curveRange(set);
  const wide = { first: -9699, last: 2100 };
  const modern = { first: 1750, last: 2100 };
  show(modern, 2075);
  expect(button.textContent).toBe('Show Holocene');
  button.click();
  expect(set).toHaveBeenLastCalledWith(null);
  show(wide, 1500);
  expect(button.hidden).toBe(true);
  show(wide, 2075);
  expect(button.hidden).toBe(false);
  button.click();
  expect(set).toHaveBeenLastCalledWith(modern);
  show(modern, 2075);
  expect(button.textContent).toContain('9700 BCE');
  button.click();
  expect(set).toHaveBeenLastCalledWith(wide);
  show(wide, 2075);
  button.click();
  show({ first: 1850, last: 2100 }, 2075);
  expect(button.hidden).toBe(true);
});
