// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { attachSkyGestures } from './skyGestures';

function gestures() {
  const sky = document.createElement('div');
  sky.setPointerCapture = vi.fn();
  const canvas = document.createElement('canvas');
  const star = document.createElement('button');
  star.className = 'sky-star';
  const card = document.createElement('button');
  sky.append(canvas, star, card);
  const select = vi.fn(),
    tapped = vi.fn(),
    setLook = vi.fn();
  star.addEventListener('click', select);
  attachSkyGestures(sky, {
    look: () => ({ azimuth: 90, altitude: 30, fov: 60 }),
    pixelsPerDegree: () => 10,
    bodyAt: (x) => (x < 40 ? 'moon' : null),
    tapped,
    setLook,
  });
  function send(node: HTMLElement, type: string, x: number, id = 1) {
    node.dispatchEvent(
      new PointerEvent('pointer' + type, {
        pointerId: id,
        clientX: x,
        bubbles: true,
        pointerType: 'mouse',
      }),
    );
  }
  return { sky, canvas, star, card, select, tapped, setLook, send };
}

it('keeps a tap on a star separate from open sky, foreground objects and controls', () => {
  const { sky, canvas, star, card, send, select, tapped } = gestures();
  send(star, 'down', 50);
  send(sky, 'move', 51);
  send(sky, 'up', 51);
  expect(select).toHaveBeenCalledOnce();
  for (const node of [card, canvas]) {
    send(node, 'down', 30);
    send(sky, 'up', 30);
  }
  send(canvas, 'move', 10);
  expect(sky.style.cursor).toBe('pointer');
  send(canvas, 'move', 90);
  expect(sky.style.cursor).toBe('');
  send(canvas, 'down', 90);
  send(sky, 'up', 90);
  expect(tapped.mock.calls).toEqual([['moon'], [null]]);
});

it('allows a drag, pinch or wheel starting on a star without visiting it', () => {
  const { sky, canvas, star, card, send, select, tapped, setLook } = gestures();
  send(star, 'down', 50);
  send(sky, 'move', 80);
  send(sky, 'up', 80);
  expect(setLook).toHaveBeenCalledWith({ azimuth: 87, altitude: 30, fov: 60 });
  send(star, 'down', 50);
  send(canvas, 'down', 80, 2);
  send(sky, 'move', 90, 2);
  send(sky, 'move', 130, 2);
  expect(setLook).toHaveBeenCalledWith({ azimuth: 90, altitude: 30, fov: 30 });
  send(sky, 'cancel', 130, 2);
  send(sky, 'up', 50);
  for (const node of [star, card])
    node.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 5 }));
  expect(setLook).toHaveBeenCalledTimes(3);
  expect(select).not.toHaveBeenCalled();
  expect(tapped).not.toHaveBeenCalled();
});
