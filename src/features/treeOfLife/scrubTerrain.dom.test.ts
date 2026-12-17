// @vitest-environment happy-dom
import { afterEach, it, expect, vi } from 'vitest';
import { scrubTerrain } from './scrubTerrain';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup(reduced = false) {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  const canvas = document.createElement('canvas');
  canvas.width = 3600;
  canvas.height = 1800;
  const layers: [string, number][] = [];
  const ctx = {
    globalAlpha: 1,
    drawImage(image: HTMLCanvasElement) {
      layers.push([image.title, this.globalAlpha]);
    },
  };
  vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const map = (ma: number) =>
    Object.assign(document.createElement('canvas'), { title: String(ma) });
  const fetch = vi.fn((ma: number) => Promise.resolve(map(ma)));
  const start = vi.fn(),
    settle = vi.fn();
  const scrub = scrubTerrain(canvas, fetch, start, settle);
  expect(scrub.seek(60)).toBe(false);
  vi.advanceTimersByTime(16);
  return { ...scrub, start, settle, canvas, fetch, map, layers };
}
it('blends the dated neighbours from the latest thumb position and settles just once', async () => {
  const { seek, start, settle, canvas, layers, fetch } = setup();
  expect(seek(61)).toBe(true);
  expect(seek(61)).toBe(true);
  await vi.advanceTimersByTimeAsync(4);
  seek(62);
  await vi.advanceTimersByTimeAsync(21);
  expect(layers).toEqual([
    ['60', 1],
    ['65', 0.4],
  ]);
  expect(canvas.width).toBe(1440);
  expect(canvas.dataset['terrainMa']).toBe('60');
  seek(64);
  await vi.advanceTimersByTimeAsync(20);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(canvas.dataset['terrainMa']).toBe('65');
  expect(canvas.dataset['scrubbing']).toBe('true');
  seek(65);
  await vi.advanceTimersByTimeAsync(150);
  expect(layers.at(-1)).toEqual(['65', 1]);
  expect(canvas.dataset['scrubbing']).toBeUndefined();
  expect(start).toHaveBeenCalledOnce();
  expect(settle).toHaveBeenCalledExactlyOnceWith(65);
});
it('ignores a late pair after a reversal, holds through failure and cancels pending work', async () => {
  const { seek, settle, canvas, layers, fetch, map, reset } = setup();
  let finish: (image: HTMLCanvasElement) => void = vi.fn();
  fetch.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  seek(71);
  seek(51);
  await vi.advanceTimersByTimeAsync(20);
  expect(canvas.dataset['terrainMa']).toBe('50');
  finish(map(70));
  await vi.advanceTimersByTimeAsync(20);
  fetch.mockRejectedValueOnce(new Error('offline'));
  seek(55);
  await vi.advanceTimersByTimeAsync(20);
  expect(layers).toHaveLength(2);
  seek(42);
  await vi.advanceTimersByTimeAsync(2);
  reset();
  await vi.advanceTimersByTimeAsync(230);
  expect(settle).not.toHaveBeenCalled();
  expect(layers).toHaveLength(2);
});
it('shows one nearest grid with reduced motion and stays within the reconstructed ages', async () => {
  const { seek, fetch, layers } = setup(true);
  seek(68.1);
  await vi.advanceTimersByTimeAsync(20);
  seek(541);
  await vi.advanceTimersByTimeAsync(20);
  seek(-0.1);
  await vi.advanceTimersByTimeAsync(20);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(layers).toEqual([
    ['70', 1],
    ['540', 1],
    ['0', 1],
  ]);
});
