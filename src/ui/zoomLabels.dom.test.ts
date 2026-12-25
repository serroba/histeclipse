// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { autoHideZoomLabels } from './zoomLabels';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function setup() {
  vi.useFakeTimers();
  const media = window.matchMedia('(pointer: coarse)');
  const phone = vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const rail = document.createElement('div');
  const globe = document.createElement('div');
  const update = autoHideZoomLabels(rail, globe);
  const idle = () => rail.hasAttribute('data-labels-idle');
  update(3);
  return { media, phone, rail, globe, update, idle };
}

it('counts from the end of a zoom and ignores redraws at the same distance', () => {
  const { update, idle } = setup();
  vi.advanceTimersByTime(1900);
  update(2.6e20);
  vi.advanceTimersByTime(1900);
  update(2.6e20 - 65536);
  expect(idle()).toBe(false);
  vi.advanceTimersByTime(100);
  expect(idle()).toBe(true);
  update(60);
  expect(idle()).toBe(false);
});

it('wakes for scrolling, dragging and rail interaction, and stays visible off the phone', () => {
  const { media, phone, rail, globe, idle } = setup();
  vi.advanceTimersByTime(2000);
  globe.dispatchEvent(new PointerEvent('pointermove', { buttons: 0 }));
  expect(idle()).toBe(true);
  for (const [target, event] of [
    [globe, new PointerEvent('pointermove', { buttons: 1 })],
    [globe, new WheelEvent('wheel')],
    [rail, new Event('scroll')],
    [rail, new Event('pointerdown')],
    [rail, new Event('focusin')],
  ] as const) {
    target.dispatchEvent(event);
    expect(idle()).toBe(false);
    vi.advanceTimersByTime(2000);
    expect(idle()).toBe(true);
  }
  phone.mockReturnValue(false);
  media.dispatchEvent(new Event('change'));
  vi.advanceTimersByTime(3000);
  expect(idle()).toBe(false);
});
