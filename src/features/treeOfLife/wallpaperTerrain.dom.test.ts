// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createWallpaperTerrain } from './wallpaperTerrain';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function setup(height = 400) {
  vi.useFakeTimers();
  vi.stubGlobal('devicePixelRatio', 1);
  const canvas = document.createElement('canvas');
  Object.defineProperty(canvas, 'clientHeight', { get: () => height });
  const pen = {
    drawImage: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray(60) }),
    putImageData: vi.fn(),
    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    pen as unknown as CanvasRenderingContext2D,
  );
  const decode = vi.fn<(url: string) => Promise<void>>().mockResolvedValue(undefined);
  vi.stubGlobal(
    'Image',
    class {
      naturalWidth = 5;
      naturalHeight = 3;
      width = 5;
      height = 3;
      src = '';
      decode() {
        return decode(this.src);
      }
    },
  );
  let resize: () => void = vi.fn();
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe = vi.fn();
      disconnect = disconnect;
    },
  );
  const media = vi.spyOn(window, 'matchMedia');
  const status = vi.fn();
  const terrain = createWallpaperTerrain(canvas, (ma) => '/maps/' + String(ma) + '.png', status);
  return {
    ...terrain,
    canvas,
    pen,
    status,
    decode,
    disconnect,
    media,
    resize: (next: number) => {
      height = next;
      resize();
    },
  };
}

it('draws the complete grid only when requested, blends changing ages and ignores repeated ticks', async () => {
  const { show, canvas, pen, status, decode, reset } = setup();
  expect(decode).not.toHaveBeenCalled();
  show(69.1);
  await vi.advanceTimersByTimeAsync(0);
  expect(canvas.dataset['terrainMa']).toBe('70');
  expect(status).toHaveBeenCalledWith('ready');
  expect(pen.drawImage).toHaveBeenLastCalledWith(expect.anything(), 0.5, 0.5, 4, 2, 0, 0, 800, 400);
  const calls = pen.drawImage.mock.calls.length;
  show(70);
  expect(pen.drawImage).toHaveBeenCalledTimes(calls);
  expect(decode).toHaveBeenCalledOnce();
  show(65);
  expect(canvas.dataset['terrainMa']).toBe('70');
  await vi.advanceTimersByTimeAsync(0);
  expect(canvas.dataset['terrainMa']).toBe('65');
  expect(canvas.dataset['blending']).toBe('true');
  await vi.advanceTimersByTimeAsync(180);
  expect(canvas.dataset['blending']).toBeUndefined();
  expect(status).toHaveBeenCalledTimes(2);
  reset();
});

it('decodes a native grid on dense displays and redraws the same age at the new size', async () => {
  const { media, show, canvas, status, decode, resize, reset } = setup(0);
  show(5);
  await vi.advanceTimersByTimeAsync(0);
  expect(status).not.toHaveBeenCalled();
  resize(520);
  expect(canvas.width).toBe(1040);
  const resolution = media.mock.results.at(-1)?.value as MediaQueryList;
  vi.stubGlobal('devicePixelRatio', 2);
  resolution.dispatchEvent(new Event('change'));
  expect(canvas.width).toBe(2080);
  await vi.advanceTimersByTimeAsync(230);
  expect(decode).toHaveBeenLastCalledWith('/maps/native/5.webp');
  expect(canvas.dataset['detailGrid']).toBe('5×3');
  resize(1800);
  expect(canvas.height).toBe(1800);
  expect(canvas.width).toBe(3600);
  resize(1800);
  expect(status).toHaveBeenCalledOnce();
  reset();
  expect(canvas.dataset['detailGrid']).toBeUndefined();
});

it('cancels stale decodes and preloading on reset, reports a missing grid and retries it', async () => {
  const { canvas, status, decode, show, reset, disconnect } = setup(1100);
  show(10);
  reset();
  await vi.advanceTimersByTimeAsync(400);
  expect(status).not.toHaveBeenCalled();
  expect(canvas.dataset['terrainMa']).toBeUndefined();
  expect(disconnect).toHaveBeenCalledOnce();
  decode.mockRejectedValueOnce(new Error('Offline'));
  show(20);
  await vi.advanceTimersByTimeAsync(0);
  expect(status).toHaveBeenLastCalledWith('failed');
  show(20);
  await vi.advanceTimersByTimeAsync(0);
  expect(status).toHaveBeenLastCalledWith('ready');
  show(25);
  await vi.advanceTimersByTimeAsync(0);
  expect(canvas.dataset['terrainMa']).toBe('25');
  reset();
  await vi.advanceTimersByTimeAsync(500);
  expect(decode).toHaveBeenCalledTimes(4);
  expect(canvas.dataset['blending']).toBeUndefined();
});

it('renders intermediate dates during a drag, then brings back native detail at rest', async () => {
  const { canvas, show, reset, decode } = setup(960);
  show(70);
  await vi.advanceTimersByTimeAsync(20);
  show(71);
  await vi.advanceTimersByTimeAsync(16);
  show(72);
  await vi.advanceTimersByTimeAsync(40);
  expect(canvas.dataset['scrubbing']).toBe('true');
  expect(canvas.width).toBe(1440);
  show(74);
  await vi.advanceTimersByTimeAsync(40);
  expect(canvas.dataset['terrainMa']).toBe('75');
  expect(canvas.dataset['detailGrid']).toBeUndefined();
  await vi.advanceTimersByTimeAsync(380);
  expect(canvas.dataset['scrubbing']).toBeUndefined();
  expect(canvas.width).toBe(2880);
  expect(decode).toHaveBeenLastCalledWith('/maps/native/75.webp');
  expect(canvas.dataset['detailGrid']).toBe('5×3');
  reset();
});

it('reports a missing canvas context without requesting terrain', () => {
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(null);
  const status = vi.fn(),
    url = vi.fn();
  createWallpaperTerrain(canvas, url, status).show(70);
  expect(status).toHaveBeenCalledWith('failed');
  expect(url).not.toHaveBeenCalled();
});
