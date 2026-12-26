// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import { createAheadButton } from './aheadButton';

it('goes on to 2050 up to today, asks of the year past it, and rests with nothing to offer (#2286)', () => {
  const go = vi.fn();
  const ask = vi.fn();
  const button = createAheadButton({ go, ask });
  const { root } = button;
  expect(root.hidden).toBe(true);
  root.click();
  button.render('go', 1950);
  expect([root.hidden, root.textContent]).toEqual([false, 'Go to 2050 ›']);
  root.click();
  expect([go.mock.calls.length, ask.mock.calls.length]).toEqual([1, 0]);
  button.render('ask', 2060);
  expect(root.textContent).toBe('What could 2060 bring here? ›');
  root.click();
  expect([go.mock.calls.length, ask.mock.calls.length]).toEqual([1, 1]);
  button.render(null, 2060);
  expect(root.hidden).toBe(true);
});
