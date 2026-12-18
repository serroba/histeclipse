// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { horizonMotion } from './horizonMotion';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('holds a partial pull, ignores other fingers and suppresses a drag click', () => {
  const start = vi.fn(),
    change = vi.fn(),
    choose = vi.fn();
  const land = vi.fn();
  const motion = horizonMotion(change, start, land);
  const bead = document.createElement('button');
  const capture = vi.spyOn(bead, 'setPointerCapture').mockImplementation(() => undefined);
  const pointer = (type: string, y: number, id = 1, button = 0) =>
    bead.dispatchEvent(
      new PointerEvent(type, { pointerId: id, clientY: y, button, isPrimary: id === 1 }),
    );
  let selected = false;
  motion.bind(bead, () => selected, choose);
  pointer('pointerdown', 200);
  bead.click();
  expect(choose).toHaveBeenCalledOnce();
  selected = true;
  pointer('pointerdown', 200, 2);
  pointer('pointerdown', 200, 1, 2);
  pointer('pointerdown', 200);
  expect(capture).toHaveBeenCalledOnce();
  pointer('pointermove', 199);
  pointer('pointermove', 55, 2);
  expect(change).not.toHaveBeenCalled();
  pointer('pointermove', 150);
  pointer('lostpointercapture', 150);
  pointer('pointermove', 0);
  bead.dispatchEvent(new MouseEvent('click', { detail: 1 }));
  expect(change).toHaveBeenCalledOnce();
  expect(motion.depth()).toBeCloseTo(50 / Math.max(92, window.innerHeight * 0.23));
  expect(start).toHaveBeenCalledOnce();
  pointer('pointerdown', 150);
  pointer('pointermove', 175);
  expect(land).toHaveBeenCalledOnce();
  expect(motion.depth()).toBeCloseTo(25 / Math.max(92, window.innerHeight * 0.23));
  motion.clear();
  expect(motion.depth()).toBe(0);
  motion.travel(0);
  expect(change).toHaveBeenCalledTimes(3);
});
it('eases taps in both directions, reversing a live flight', () => {
  const start = vi.fn();
  const land = vi.fn();
  const motion = horizonMotion(vi.fn(), start, land);
  const bead = document.createElement('button');
  motion.bind(bead, () => true, vi.fn());
  let frame: FrameRequestCallback = vi.fn();
  vi.stubGlobal('requestAnimationFrame', (call: FrameRequestCallback) => {
    frame = call;
    return 1;
  });
  vi.spyOn(performance, 'now').mockReturnValue(1);
  bead.click();
  frame(1);
  frame(800);
  expect(motion.depth()).toBeGreaterThan(0.5);
  bead.click();
  frame(1601);
  expect(land).toHaveBeenCalledOnce();
  expect(motion.depth()).toBe(0);
  expect(start).toHaveBeenCalledOnce();
});
