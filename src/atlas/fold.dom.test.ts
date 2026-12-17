// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createFold } from './fold';

const pin = {
  name: 'Fossil',
  id: 'a',
  detail: 'Site',
  point: { latitude: 85, longitude: 179 },
  inspect: vi.fn(),
};
function setup() {
  const stage = document.createElement('div');
  document.body.append(stage);
  Object.defineProperties(stage, { clientWidth: { value: 120 }, clientHeight: { value: 100 } });
  const terrain = document.createElement('canvas');
  const pixels = { width: 120, height: 100, data: new Uint8ClampedArray(120 * 100 * 4) };
  const ctx = {
    getImageData: () => pixels,
    createImageData: () => ({ ...pixels, data: pixels.data.slice() }),
    putImageData: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    strokeText: vi.fn(),
    fillText: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  const motion = { matches: false };
  vi.spyOn(window, 'matchMedia').mockReturnValue(motion as MediaQueryList);
  vi.useFakeTimers();
  const done = vi.fn();
  return { stage, terrain, ctx, motion, done, fold: createFold(stage) };
}
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('reverses in flight, follows the selected meridian and releases the canvas', () => {
  const { fold, terrain, ctx, stage, done } = setup();
  fold.start(terrain, 179, pin);
  vi.advanceTimersByTime(120);
  expect(ctx.fillText).toHaveBeenCalledWith('Fossil', 60, expect.any(Number), 88);
  fold.start(terrain, 179, pin, done);
  vi.advanceTimersByTime(180);
  expect(done).toHaveBeenCalledOnce();
  expect(stage.childElementCount).toBe(0);
  fold.start(terrain, 179, undefined);
  vi.advanceTimersByTime(700);
  expect(stage.childElementCount).toBe(0);
  fold.start(terrain, 179, { ...pin, lineage: true }, done);
  fold.cancel();
  vi.advanceTimersByTime(800);
  expect(done).toHaveBeenCalledOnce();
});

it('honours reduced motion both before and during a transition', () => {
  const { fold, terrain, ctx, motion, done, stage } = setup();
  motion.matches = true;
  fold.start(terrain, 0, undefined, done);
  expect(done).toHaveBeenCalledOnce();
  expect(ctx.putImageData).not.toHaveBeenCalled();
  motion.matches = false;
  fold.start(terrain, 0, undefined);
  motion.matches = true;
  vi.advanceTimersByTime(40);
  expect(stage.childElementCount).toBe(0);
});

it('falls back to immediate switching after a slow frame', () => {
  const { fold, terrain, done, stage } = setup();
  let frame: FrameRequestCallback | undefined;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frame = callback;
    return 1;
  });
  fold.start(terrain, 0, undefined, done);
  frame?.(performance.now() + 150);
  expect(done).toHaveBeenCalledOnce();
  fold.start(terrain, 0, undefined);
  expect(stage.childElementCount).toBe(0);
});
