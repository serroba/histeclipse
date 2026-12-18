// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { nightSplit } from './nightSplit';
import type { Pane } from './nightViews';
import { skyFlight } from './skyFlight';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  Reflect.deleteProperty(document, 'startViewTransition');
});

function pair() {
  const year = document.createElement('select');
  const fields = document.createElement('div');
  const views = [4, 1].map((value) => {
    const option = document.createElement('option');
    option.value = String(value);
    year.append(option);
    const root = document.createElement('section');
    const date = document.createElement('strong');
    root.append(date);
    fields.append(root);
    return { root, date, year: value } as Pane;
  });
  const stop = nightSplit(fields, views, year);
  const grip = fields.querySelector<HTMLElement>('[role=separator]');
  const first = fields.querySelector('button');
  if (!grip || !first) throw new Error('No controls');
  const position = () => grip.getAttribute('aria-valuenow');
  return { fields, year, grip, position, first, stop };
}
it('keeps intermediate positions, switches a focused year and restores both nights', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  const { year, grip, first, position } = pair();
  const key = (key: string) => grip.dispatchEvent(new KeyboardEvent('keydown', { key }));
  key('ArrowRight');
  key('Tab');
  year.dispatchEvent(new Event('change'));
  expect(position()).toBe('55');
  key('ArrowLeft');
  key('Home');
  expect(year.value).toBe('1');
  year.value = '4';
  year.dispatchEvent(new Event('change'));
  expect(position()).toBe('100');
  first.click();
  expect(position()).toBe('50');
  first.click();
  expect(position()).toBe('100');
  grip.dispatchEvent(new Event('dblclick'));
  expect(position()).toBe('50');
});
it('allows a drag to interrupt travel and ignores stray pointers', () => {
  vi.useFakeTimers();
  const { fields, grip, first, position, stop } = pair();
  Object.defineProperty(fields, 'clientWidth', { value: 100 });
  grip.setPointerCapture = vi.fn();
  first.click();
  vi.advanceTimersByTime(340);
  const start = Number(position());
  expect(start).toBeGreaterThan(50);
  expect(start).toBeLessThan(100);
  function pointer(type: string, x: number, isPrimary = true) {
    grip.dispatchEvent(new PointerEvent(type, { clientX: x, pointerId: 1, isPrimary, button: 0 }));
  }
  pointer('pointerdown', 0, false);
  pointer('pointerdown', 0);
  pointer('pointermove', -10);
  pointer('lostpointercapture', 0);
  pointer('pointermove', 20);
  vi.advanceTimersByTime(800);
  expect(position()).toBe(String(start - 10));
  first.click();
  vi.advanceTimersByTime(800);
  expect(position()).toBe('100');
  stop();
});
it('releases the shared sky transition after the destination frame', async () => {
  let finished = Promise.resolve();
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: () => Promise<void>) => {
      finished = update();
      return { finished };
    },
  });
  const change = vi.fn();
  skyFlight(change);
  expect(document.documentElement.classList.contains('changing-night')).toBe(true);
  await finished;
  expect(document.documentElement.classList.contains('changing-night')).toBe(false);
  expect(change).toHaveBeenCalledOnce();
});
