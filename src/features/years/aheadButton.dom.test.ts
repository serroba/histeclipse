// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import { parseViewState } from '../../state/url';
import { futuresOpened, inYearsAhead } from '../../state/yearsAhead';
import { PRESENT_YEAR } from '../../time/present';
import { aheadButton } from './aheadButton';

const at = (year: number) =>
  parseViewState(`t=${String(year)}-07-01T12:00Z`, new Date(Date.UTC(PRESENT_YEAR, 5, 1))).state;

it('goes on to 2050 up to today, asks of the year past it, and rests with nothing to offer (#2286)', () => {
  const step = vi.fn();
  const { root, ...button } = aheadButton(step);
  expect(root.hidden).toBe(true);
  root.click();
  button.show(at(1950), 1750);
  expect([root.hidden, root.textContent]).toEqual([false, 'Go to 2050 ›']);
  root.click();
  button.show(at(2060), 1750);
  expect(root.textContent).toBe('What could 2060 bring here? ›');
  root.click();
  expect(step.mock.calls).toEqual([[inYearsAhead], [futuresOpened]]);
  // The question disappears while reading the evidence. Keep keyboard focus in the journey.
  const slider = document.createElement('input');
  slider.className = 'history-slider';
  const close = document.createElement('button');
  close.className = 'climate-close';
  document.body.replaceChildren(root, slider, close);
  root.focus();
  // Open already, or on the Holocene's bar, which ends today: nothing.
  button.show(futuresOpened(at(2060)), 1750);
  expect(root.hidden).toBe(true);
  expect(document.activeElement).toBe(slider);
  close.focus();
  button.show(at(2060), 1750);
  expect(document.activeElement).toBe(root);
  button.show(futuresOpened(at(2060)), 1750);
  close.focus();
  // The question can be hidden while playing on a short phone.
  vi.spyOn(root, 'focus').mockImplementationOnce(() => undefined);
  button.show(at(2061), 1750);
  expect(document.activeElement).toBe(slider);
  document.body.replaceChildren();
  button.show(at(1950), -9700);
  expect(root.hidden).toBe(true);
  root.click();
  expect(step).toHaveBeenCalledTimes(2);
});
