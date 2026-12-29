// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import { dragYears } from './stripDrag';

function setUp() {
  const plot = document.createElement('div');
  plot.setPointerCapture = vi.fn();
  plot.hasPointerCapture = () => true;
  plot.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;
  const onYear = vi.fn();
  dragYears(plot, () => ({ first: 1900, last: 2000 }), onYear);
  const point = (type: string, clientX: number, pointerType: string, clientY = 0): void => {
    plot.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerType }));
  };
  return { point, onYear };
}

it('Given a mouse, Then pressing goes to the year under it, and dragging on through them', () => {
  const { point, onYear } = setUp();
  point('pointerdown', 10, 'mouse');
  point('pointermove', 30, 'mouse');
  point('pointerup', 30, 'mouse');
  expect(onYear.mock.calls).toEqual([[1910], [1930]]);
});

it('Given a finger, Then touching alone moves nothing, as it may be scrolling; lifting picks the year (#2245)', () => {
  const { point, onYear } = setUp();
  point('pointerdown', 10, 'touch');
  expect(onYear).not.toHaveBeenCalled();
  point('pointerup', 10, 'touch');
  expect(onYear).toHaveBeenCalledWith(1910);
});

it('scrolls past a curve without picking a year, then accepts a sideways drag', () => {
  const { point, onYear } = setUp();
  point('pointerdown', 10, 'touch');
  point('pointermove', 12, 'touch', 1);
  point('pointermove', 12, 'touch', 10);
  point('pointermove', 25, 'touch', 11);
  point('pointerup', 25, 'touch', 11);
  expect(onYear).not.toHaveBeenCalled();
  point('pointerdown', 20, 'touch');
  point('pointermove', 30, 'touch', 1);
  point('pointerup', 40, 'touch', 2);
  expect(onYear.mock.calls).toEqual([[1930], [1940]]);
});
