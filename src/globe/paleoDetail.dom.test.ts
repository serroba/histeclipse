// @vitest-environment happy-dom
import { SRGBColorSpace, Texture } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { EarthSurfaces, surfaceUniforms } from './earthSurfaces';
import { loadPicture } from './pictureTexture';

vi.mock('./pictureTexture', () => ({ loadPicture: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

function at(ma: number, mix = 1) {
  const path = '/example/data/paleodem/';
  return {
    younger: path + String(Math.max(0, ma - 5)) + '.webp',
    older: path + String(ma) + '.webp',
    mix,
    columns: 1801,
    rows: 901,
    seaDepth: 11000,
    landHeight: 6500,
  };
}

function setup(reduced = false) {
  vi.useFakeTimers();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reduced } as MediaQueryList);
  const uniforms = surfaceUniforms();
  const dataset: DOMStringMap = {};
  const load = vi
    .fn<(url: string) => Promise<Texture>>()
    .mockImplementation(() => Promise.resolve(new Texture()));
  const earth = new EarthSurfaces({
    uniforms,
    dataset,
    load,
    evenLight: { value: 0 },
    invalidate: vi.fn(),
  });
  const texture = new Texture();
  earth.setDetailView(3, 40, 1080, 4096);
  const dispose = vi.spyOn(texture, 'dispose');
  vi.mocked(loadPicture).mockResolvedValue(texture);
  return { earth, uniforms, dataset, load, texture, dispose };
}

function delayed() {
  let resolve: (texture: Texture) => void = vi.fn();
  const promise = new Promise<Texture>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

it('only requests resolvable relief and keeps the loaded texture through small zoom reversals', async () => {
  const { earth, uniforms, dispose } = setup(true);
  earth.setDetailView(4.5, 40, 1080, 4096);
  earth.setDeepTime(at(70));
  await wait(500);
  earth.setDetailView(3, 40, 1080, 2048);
  await wait(500);
  earth.setDetailView(3, 40, 1080, 4096);
  await wait(200);
  earth.setDetailView(3, 40, 700, 4096);
  await wait(500);
  expect(loadPicture).not.toHaveBeenCalled();

  earth.setDetailView(3, 40, 1080, 4096);
  await wait(400);
  expect(uniforms['paleoDetailMix']?.value).toBe(1);
  earth.setDetailView(3, 40, 700, 4096);
  expect(uniforms['paleoDetailMix']?.value).toBeCloseTo(0.5);
  earth.setDetailView(2.5, 40, 700, 4096);
  await wait(400);
  expect(uniforms['paleoDetailMix']?.value).toBe(1);
  expect(loadPicture).toHaveBeenCalledOnce();
  earth.setDetailView(4.5, 40, 700, 4096);
  expect(dispose).toHaveBeenCalledOnce();
  expect(uniforms['paleoDetailMix']?.value).toBe(0);
  expect(uniforms['paleoActive']?.value).toBe(1);
});

it('discards a native map that finishes decoding after zooming out', async () => {
  const { earth, dataset, texture, dispose } = setup();
  const pending = delayed();
  vi.mocked(loadPicture).mockReturnValueOnce(pending.promise);
  earth.setDeepTime(at(70));
  await wait(400);
  earth.setDetailView(4.5, 73, 1678, 4096);
  pending.resolve(texture);
  await wait(400);
  expect(dispose).toHaveBeenCalledOnce();
  expect(dataset['paleoDetail']).toBeUndefined();
});

it('waits for a settled age, fades in the native source once, and preserves the elevation pair', async () => {
  const { earth, uniforms, dataset, texture, dispose } = setup();
  earth.setDeepTime(at(70));
  await wait(250);
  earth.setDeepTime(at(70));
  expect(loadPicture).not.toHaveBeenCalled();
  await wait(200);
  expect(loadPicture).toHaveBeenCalledWith('/example/data/paleodem/native/70.webp');
  expect(texture.colorSpace).toBe(SRGBColorSpace);
  expect(dataset['paleoDetail']).toContain('native/70.webp');
  expect(uniforms['shelfMap']?.value).toBe(texture);
  expect(uniforms['paleoDetailMix']?.value).toBeGreaterThan(0);
  expect(uniforms['paleoDetailMix']?.value).toBeLessThan(1);
  await wait(250);
  expect(dataset['paleoDetailMix']).toBe('1.000');
  const elevation = uniforms['paleoOlder']?.value as Texture;
  earth.setDeepTime(at(70, 0.75));
  await wait(500);
  expect(uniforms['paleoDetailMix']?.value).toBe(0.5);
  expect(uniforms['paleoOlder']?.value).toBe(elevation);
  expect(uniforms['paleoMix']?.value).toBe(0.75);
  earth.setDeepTime(at(75, 0.25));
  await wait(500);
  expect(loadPicture).toHaveBeenCalledOnce();
  expect(uniforms['paleoDetailMix']?.value).toBe(0.5);
  earth.setDeepTime(at(75, 0.5));
  await wait(500);
  expect(uniforms['paleoDetailMix']?.value).toBe(0);
  expect(dataset['paleoDetail']).toBeUndefined();
  expect(dispose).toHaveBeenCalledOnce();
});

it('leaves the overview alone through a scrub and until the last pair arrives', async () => {
  const { earth, uniforms, load } = setup(true);
  for (const frame of [at(70), at(70, 0.9), at(70, 0.7), at(85), at(80)]) {
    earth.setDeepTime(frame);
    await wait(300);
  }
  const pending = delayed();
  load.mockReturnValueOnce(pending.promise);
  earth.setDeepTime(at(100));
  await wait(1000);
  expect(loadPicture).not.toHaveBeenCalled();
  pending.resolve(new Texture());
  await wait(351);
  expect(loadPicture).toHaveBeenCalledOnce();
  expect(loadPicture).toHaveBeenCalledWith('/example/data/paleodem/native/100.webp');
  expect(uniforms['paleoDetailMix']?.value).toBe(1);
  earth.setDeepTime(null);
  expect(uniforms['paleoDetailMix']?.value).toBe(0);
  expect(uniforms['shelfMap']?.value).toBeNull();
});

it('ignores a late picture, reuses an in-flight decode and never replaces the ice-age shelf', async () => {
  const { earth, uniforms, load, texture, dispose } = setup();
  const pending = delayed();
  vi.mocked(loadPicture).mockReturnValueOnce(pending.promise);
  earth.setDeepTime(at(70));
  await wait(400);
  earth.setDeepTime(at(70, 0.8));
  await wait(400);
  expect(loadPicture).toHaveBeenCalledOnce();
  const shelf = new Texture();
  load.mockResolvedValueOnce(shelf);
  earth.setShelf({
    url: 'shelf',
    columns: 3601,
    rows: 1801,
    seaLevel: -50,
    lowest: -200,
    highest: 55,
  });
  pending.resolve(texture);
  await wait(400);
  expect(dispose).toHaveBeenCalledOnce();
  expect(uniforms['shelfMap']?.value).toBe(shelf);
  expect(uniforms['shelfActive']?.value).toBe(1);
  expect(uniforms['paleoDetailMix']?.value).toBe(0);
  earth.setDeepTime(at(0));
  earth.setShelf(null);
  await wait(800);
  expect(loadPicture).toHaveBeenCalledOnce();
});

it('drops a late shelf, retries a failed picture on a new visit and respects temperature and sketch', async () => {
  const { earth, uniforms, load, texture } = setup(true);
  const shelf = delayed();
  load.mockReturnValueOnce(shelf.promise);
  earth.setShelf({
    url: 'shelf',
    columns: 3601,
    rows: 1801,
    seaLevel: 0,
    lowest: -200,
    highest: 55,
  });
  earth.setDeepTime(at(70));
  await wait(600);
  expect(loadPicture).not.toHaveBeenCalled();
  vi.mocked(loadPicture).mockRejectedValueOnce(new Error('offline'));
  earth.setShelf(null);
  await wait(400);
  earth.setDeepTime(at(70));
  await wait(400);
  expect(loadPicture).toHaveBeenCalledOnce();
  expect(uniforms['paleoDetailMix']?.value).toBe(0);
  earth.setUncharted(true);
  await wait(600);
  earth.setUncharted(false);
  await wait(600);
  shelf.resolve(new Texture());
  await wait(10);
  expect(uniforms['shelfMap']?.value).toBe(texture);
  expect(uniforms['shelfActive']?.value).toBe(0);
  expect(uniforms['paleoDetailMix']?.value).toBe(1);
  earth.setTemperature({ ...at(70), change: false, coldest: -30, warmest: 40 });
  await wait(800);
  expect(uniforms['tempActive']?.value).toBe(1);
  expect(uniforms['paleoDetailMix']?.value).toBe(0);
  earth.setDeepTime(null);
  earth.setTemperature(null);
  await wait(1000);
  expect(loadPicture).toHaveBeenCalledTimes(2);
});
