// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { mapDetail } from './lineageDetail';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const flat = { flat: 1, longitude: 0 };
function setup() {
  vi.useFakeTimers();
  const canvas = document.createElement('canvas');
  const decode = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  vi.stubGlobal(
    'Image',
    class {
      naturalWidth = 3601;
      naturalHeight = 1801;
      decode = decode;
    },
  );
  const capture = vi.fn(),
    refresh = vi.fn();
  const detail = mapDetail(canvas, (ma) => '/maps/' + String(ma) + '.webp', { capture }, refresh);
  return { canvas, decode, capture, refresh, ...detail };
}
it('only upgrades a settled magnified map and reuses the decoded image', async () => {
  const { canvas, decode, read, capture, refresh, reset } = setup();
  read(flat);
  canvas.dataset['terrainMa'] = '0';
  read(flat);
  canvas.width = 2000;
  read({ ...flat, flat: 0 });
  read(flat);
  read({ ...flat, flat: 0.5 });
  await vi.advanceTimersByTimeAsync(250);
  expect(decode).not.toHaveBeenCalled();
  read(flat);
  await vi.advanceTimersByTimeAsync(250);
  expect(read(flat)?.src).toBe('/maps/native/0.webp');
  expect(capture).toHaveBeenCalledOnce();
  expect(refresh).toHaveBeenCalledOnce();
  canvas.setAttribute('aria-busy', 'true');
  expect(read(flat)?.naturalWidth).toBe(3601);
  reset();
  expect(canvas.dataset['detailGrid']).toBeUndefined();
  expect(read(flat)).toBeUndefined();
});
it('discards stale decodes, keeps the overview on failure and recovers on a new age', async () => {
  const { canvas, read, decode, refresh, reset } = setup();
  canvas.width = 2000;
  for (const change of [
    () => {
      canvas.dataset['terrainMa'] = '15';
    },
    reset,
    () => {
      canvas.setAttribute('aria-busy', 'true');
    },
  ]) {
    canvas.dataset['terrainMa'] = '10';
    decode.mockImplementationOnce(() => {
      change();
      return Promise.resolve();
    });
    read(flat);
    await vi.advanceTimersByTimeAsync(230);
    read(flat);
  }
  canvas.removeAttribute('aria-busy');
  decode.mockRejectedValueOnce(new Error('offline'));
  read(flat);
  await vi.advanceTimersByTimeAsync(250);
  expect(refresh).not.toHaveBeenCalled();
  canvas.dataset['terrainMa'] = '20';
  read(flat);
  await vi.advanceTimersByTimeAsync(250);
  expect(read(flat)?.src).toBe('/maps/native/20.webp');
});
it('loads native relief for a zoomed globe and retains it across a fold', async () => {
  const { canvas, read, decode } = setup();
  canvas.width = canvas.height = 500;
  canvas.dataset['terrainMa'] = '70';
  read({ flat: 0, longitude: 15, zoom: 2 });
  await vi.advanceTimersByTimeAsync(250);
  expect(read({ flat: 0, longitude: 0, zoom: 2 })?.naturalWidth).toBe(3601);
  expect(read({ flat: 0.5, longitude: 0 })).toBeUndefined();
  expect(read({ flat: 1, longitude: 0, crop: { x: 0.5, y: 0.5, zoom: 3 } })?.naturalWidth).toBe(
    3601,
  );
  expect(decode).toHaveBeenCalledOnce();
});
