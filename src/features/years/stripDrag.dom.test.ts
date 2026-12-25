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
  const point = (type: string, clientX: number, pointerType: string): void => {
    plot.dispatchEvent(new PointerEvent(type, { clientX, pointerType }));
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
