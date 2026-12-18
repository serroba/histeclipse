// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { reliefTransition, terrainGrids } from './reliefTransition';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
function setup(reduced = false) {
  vi.useFakeTimers();
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 360;
  const snapshot = { drawImage: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    snapshot as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reduced } as MediaQueryList);
  const pen = {
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    drawImage: vi.fn(),
    globalAlpha: 1,
  };
  let view = 'flat';
  const redraw = vi.fn(() => {
    blend.composite(pen as unknown as CanvasRenderingContext2D, view);
  });
  const blend = reliefTransition(canvas, redraw);
  return {
    canvas,
    pen,
    redraw,
    blend,
    snapshot,
    rotate: () => {
      view = 'rotated';
      redraw();
    },
  };
}

it('mixes successive grids, including a reversal from a partial blend, and stops on the exact target', () => {
  const { canvas, pen, redraw, blend, snapshot } = setup();
  blend.capture();
  redraw();
  redraw();
  expect(snapshot.drawImage).toHaveBeenCalledWith(canvas, 0, 0);
  expect(pen.globalAlpha).toBe(1);
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(80);
  expect(pen.globalAlpha).toBeGreaterThan(0);
  expect(pen.globalAlpha).toBeLessThan(1);
  blend.capture();
  expect(snapshot.drawImage).toHaveBeenCalledTimes(2);
  redraw();
  expect(pen.globalAlpha).toBe(1);
  vi.advanceTimersByTime(180);
  expect(vi.getTimerCount()).toBe(0);
  pen.drawImage.mockClear();
  redraw();
  expect(pen.drawImage).not.toHaveBeenCalled();
});
it('discards the previous projection on camera changes and cancels redraws on reset', () => {
  const { rotate, pen, blend, redraw } = setup();
  blend.capture();
  redraw();
  pen.drawImage.mockClear();
  rotate();
  expect(pen.drawImage).not.toHaveBeenCalled();
  blend.capture();
  redraw();
  blend.reset();
  expect(vi.getTimerCount()).toBe(0);
});
it('swaps directly when motion is reduced', () => {
  const { blend, redraw, snapshot, pen } = setup(true);
  blend.capture();
  redraw();
  expect(snapshot.drawImage).not.toHaveBeenCalled();
  expect(pen.drawImage).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it('keeps the earlier grid until the latest age is ready and warms only the next step', async () => {
  const { canvas, redraw, blend } = setup();
  const maps = vi.fn((url: string) =>
    Promise.resolve(Object.assign(document.createElement('canvas'), { title: url })),
  );
  const grids = terrainGrids(canvas, String, redraw, blend, maps);
  grids.load(10);
  grids.load(11);
  await Promise.resolve();
  expect(maps).toHaveBeenCalledOnce();
  const first = grids.current();
  expect(first?.title).toBe('10');
  grids.load(25);
  grids.load(15);
  expect(grids.current()).toBe(first);
  await Promise.resolve();
  expect(grids.current()?.title).toBe('15');
  expect(canvas.dataset['terrainMa']).toBe('15');
  maps.mockRejectedValueOnce(new Error('offline'));
  await vi.advanceTimersByTimeAsync(100);
  expect(maps).toHaveBeenLastCalledWith('10');
  expect(grids.current()?.title).toBe('15');
  grids.load(539);
  await Promise.resolve();
  expect(grids.current()?.title).toBe('540');
  grids.load(0);
  await Promise.resolve();
  expect(grids.current()?.title).toBe('0');
  grids.reset();
  expect(grids.current()).toBeNull();
  expect(canvas.dataset['grid']).toBeUndefined();
});

it('ignores superseded failures and clears old terrain on a real failure', async () => {
  const { canvas, redraw, blend } = setup();
  const maps = vi.fn((url: string) =>
    url === '10' ? Promise.resolve(canvas) : Promise.reject(new Error('offline')),
  );
  const grids = terrainGrids(canvas, String, redraw, blend, maps);
  grids.load(5);
  grids.load(10);
  await Promise.resolve();
  expect(grids.current()).toBe(canvas);
  grids.load(15);
  await Promise.resolve();
  expect(grids.current()).toBeNull();
  expect(canvas.hasAttribute('aria-busy')).toBe(false);
  grids.load(10);
  grids.reset();
  await Promise.resolve();
  expect(grids.current()).toBeNull();
});
