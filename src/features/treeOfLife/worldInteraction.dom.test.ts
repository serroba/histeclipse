// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { elementAt } from '../../util/arrays';
import mammals from '../../../public/data/time-tree/mammals.json';
import { createLineagesSheet } from './lineagesSheet';
import * as maps from './lineagesMap';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages, type Place } from '../../data/lineages';
import { treeStage } from './lineagesControls';
import { arrange, type Moment } from './lineagesTree';
import { bindMap, worldControls, worldCaption } from './lineageWorldControls';
import { focusLongitude, terrainPainter } from './lineageWorld';
import { reliefCache } from './lineageRelief';
import { gestures } from '../../ui/orbitGestures';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});
function stubPaths() {
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo = vi.fn();
      lineTo = vi.fn();
      arc = vi.fn();
      closePath = vi.fn();
    },
  );
}
it('uses the new group’s genera even on the first globe redraw after switching groups', async () => {
  stubPaths();
  const draw = vi.fn<(moment: Moment) => void>();
  vi.spyOn(maps, 'createMomentMap').mockReturnValue({
    draw,
    load: vi.fn(),
    reset: vi.fn(),
    genusAt: vi.fn(),
  });
  const sheet = createLineagesSheet(
    vi.fn(),
    (group) => Promise.resolve(parseLineages(group === 'mammals' ? mammals : dinosaurs)),
    () => '',
    vi.fn(),
    document.createElement('div'),
    vi.fn(),
    { enter: vi.fn(), earth: vi.fn() },
    { base: '/', fetchJson: vi.fn() },
  );
  sheet.show({ group: 'mammals', pick: null, at: 1, globe: true });
  await vi.waitFor(() => {
    expect(draw.mock.lastCall?.[0].living).toContain(1553);
  });
  draw.mockClear();
  sheet.show({ group: 'dinosaurs', pick: null, at: 70, globe: true });
  await vi.waitFor(() => {
    expect(draw).toHaveBeenCalled();
  });
  const first = elementAt(draw.mock.calls, 0)[0];
  expect(first.data.lineages.id).toBe('dinosaurs');
  expect(first.living.length).toBeGreaterThan(0);
  expect(first.living).toEqual(draw.mock.lastCall?.[0].living);
});

function setup() {
  stubPaths();
  const data = arrange(parseLineages(dinosaurs));
  const picked = data.lineages.nodes.findIndex((n) => n.pbdb === 38613);
  const now: Moment = { data, picked, at: 70, site: undefined, pickedPath: null, living: [picked] };
  const { stage, mapCanvas: canvas } = treeStage();
  document.body.append(stage);
  Object.defineProperties(canvas, {
    clientWidth: { value: 400 },
    clientHeight: { value: 200 },
    setPointerCapture: { value: vi.fn() },
  });
  const redraw = vi.fn();
  const current = vi.fn<() => Moment | null>(() => now);
  const view = worldControls(
    canvas,
    (g) => {
      view.show(g, now);
    },
    redraw,
    current,
  );
  view.show(false, now);
  const click = (sel: string) => {
    const b = stage.querySelector<HTMLButtonElement>(sel);
    if (!b) throw new Error(sel);
    b.click();
  };
  const key = (key: string) => canvas.dispatchEvent(new KeyboardEvent('keydown', { key }));
  const pointer = (type: string, x: number, id = 1, buttons = 0) =>
    canvas.dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: 80, pointerId: id, buttons }),
    );
  return { canvas, stage, view, current, now, redraw, click, key, pointer };
}
it('zooms towards the selected find, pans and resets an expanded panel', () => {
  const { view, canvas, click, key, stage, pointer, current } = setup();
  click('.map-tools button:last-child');
  expect(stage.classList.contains('map-large')).toBe(true);
  click('[aria-label="Zoom map in"]');
  expect(view.camera.crop?.zoom).toBe(1.5);
  click('[aria-label="Zoom map in"]');
  click('[aria-label="Zoom map out"]');
  key('+');
  key('ArrowLeft');
  key('ArrowRight');
  key('ArrowUp');
  key('ArrowDown');
  key('-');
  key('Enter');
  const before = view.camera.crop;
  pointer('pointerdown', 200);
  pointer('pointermove', 201);
  pointer('pointermove', 150);
  pointer('pointerup', 150);
  expect(view.camera.crop).not.toEqual(before);
  canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }));
  expect(view.camera.crop?.zoom).toBeGreaterThan(1.5);
  key('Home');
  expect(stage.classList.contains('map-large')).toBe(false);
  current.mockReturnValue(null);
  click('[aria-label="Zoom map in"]');
  expect(view.camera.crop).toEqual({ zoom: 1.5, x: 0.5, y: 0.5 });
  canvas.dispatchEvent(new MouseEvent('dblclick'));
  expect(view.camera.crop?.zoom).toBe(1);
});
it('folds, ignores rotation during animation and restores the same site with keyboard controls', () => {
  vi.useFakeTimers();
  const { now, view, click, key, canvas, pointer, current } = setup();
  const longitude = focusLongitude(now);
  click('.world-switch button:first-child');
  click('.world-switch button:last-child');
  click('.world-switch button:last-child');
  key('ArrowRight');
  vi.advanceTimersByTime(800);
  expect(view.camera.flat).toBe(0);
  expect(view.camera.longitude).toBeCloseTo(longitude);
  key('ArrowLeft');
  key('Escape');
  key('ArrowRight');
  click('[aria-label="Rotate globe east"]');
  click('[aria-label="Rotate globe west"]');
  pointer('pointerdown', 150);
  pointer('pointermove', 151);
  pointer('pointermove', 180);
  pointer('lostpointercapture', 180);
  expect(view.camera.longitude).not.toBeCloseTo(longitude);
  key('Home');
  expect(view.camera.longitude).toBeCloseTo(longitude);
  view.show(true, now);
  view.show(true, { ...now, site: 0 });
  expect(view.camera.longitude).toBeCloseTo(focusLongitude({ ...now, site: 0 }));
  current.mockReturnValue(null);
  key('Home');
  canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }));
  canvas.dispatchEvent(new MouseEvent('dblclick'));
  click('.world-switch button:first-child');
  vi.advanceTimersByTime(800);
  expect(view.camera.flat).toBe(1);
});
it('does not select a fossil on a drag, and reports hover, leave, hit and miss', () => {
  const { canvas, pointer, view, now } = setup();
  const pick = vi.fn(),
    hover = vi.fn();
  bindMap(canvas, (x) => (x < 50 ? { index: 4, site: 1 } : undefined), hover, pick);
  pointer('pointermove', 10);
  expect(hover).toHaveBeenCalledWith({ index: 4, x: 10, y: 80 });
  pointer('pointermove', 55);
  pointer('pointerleave', 10);
  pointer('pointermove', 10, 1, 1);
  expect(hover).toHaveBeenLastCalledWith(null);
  const tap = (x: number) => canvas.dispatchEvent(new MouseEvent('click', { clientX: x }));
  tap(80);
  tap(20);
  expect(pick).toHaveBeenCalledExactlyOnceWith({ index: 4, site: 1 });
  pointer('pointerdown', 100);
  pointer('pointermove', 120);
  pointer('pointerup', 120);
  tap(20);
  view.show(true, now);
  pointer('pointerdown', 100);
  pointer('pointermove', 120);
  tap(20);
  expect(pick).toHaveBeenCalledTimes(1);
});
it('separates two-finger zoom and cancelled touches from deliberate taps', () => {
  const { canvas, pointer } = setup();
  const tap = vi.fn(),
    zoom = vi.fn(),
    hover = vi.fn();
  gestures(canvas, { hover, tap, zoom, drag: vi.fn(), reset: vi.fn() });
  pointer('pointerdown', 100);
  pointer('pointerdown', 150, 2);
  pointer('pointermove', 200, 2);
  expect(zoom).toHaveBeenCalledWith({ x: 150, y: 80 }, 2);
  pointer('pointerup', 200, 2);
  pointer('pointerup', 100);
  pointer('pointerdown', 100);
  pointer('pointercancel', 100);
  expect(tap).not.toHaveBeenCalled();
  pointer('pointerdown', 100);
  pointer('pointerup', 100);
  expect(tap).toHaveBeenCalledOnce();
  pointer('pointermove', 100);
  pointer('pointerleave', 100);
  expect(hover).toHaveBeenLastCalledWith(null);
});
it('describes gaps, individual and multiple sites while retaining the group caption', () => {
  const { now } = setup();
  expect(worldCaption(now.data, -1, 70, 'All')).toBe('All');
  expect(worldCaption(now.data, 0, 70, 'All')).toBe('All');
  expect(worldCaption(now.data, now.picked, 75, 'All')).toContain('No recorded finds');
  expect(worldCaption(now.data, now.picked, 70, 'All')).toContain('sites in');
  expect(worldCaption(now.data, now.picked, 80, 'All')).toContain('site');
  expect(focusLongitude({ ...now, picked: -1 })).toBe(0);
});
function mockTerrain() {
  const pixels = (width: number, height: number) => ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  });
  const pen = {
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    createImageData: pixels,
    getImageData: () => pixels(4, 2),
    putImageData: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    pen as unknown as CanvasRenderingContext2D,
  );
  vi.stubGlobal(
    'Image',
    class {
      naturalWidth = 4;
      naturalHeight = 2;
      decode = () => Promise.resolve();
    },
  );
  return pen;
}
it('caches native terrain, discards superseded requests and retries failed loads', async () => {
  const pen = mockTerrain();
  const load = reliefCache();
  const first = load('a');
  expect(load('a')).toBe(first);
  const later = ['b', 'c', 'd'].map(load);
  await expect(first).rejects.toThrow('Relief unavailable');
  await Promise.all(later);
  const result = await load('a');
  expect(result.width).toBe(4);
  expect(pen.putImageData).toHaveBeenCalledTimes(4);
  expect(await load('a')).toBe(result);
});
it('caches projected terrain separately from markers and handles a missing surface', () => {
  const pen = mockTerrain(),
    paint = terrainPainter();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('missing pen');
  for (const flat of [1, 0.6, 0.25, 0, 0]) paint(ctx, canvas, { flat, longitude: 15 }, 50, 40);
  expect(pen.putImageData).toHaveBeenCalledTimes(3);
  expect(pen.clip).toHaveBeenCalledOnce();
  paint(ctx, null, { flat: 0, longitude: 0 }, 50, 40);
  expect(pen.drawImage).toHaveBeenCalledTimes(5);
  vi.restoreAllMocks();
  terrainPainter()(ctx, canvas, { flat: 0, longitude: 0 }, 50, 40);
  expect(pen.drawImage).toHaveBeenCalledTimes(5);
});

it.each([true, false])(
  'reveals an offscreen globe on a phone with reduced motion %s',
  (reduced) => {
    vi.useFakeTimers();
    const { stage, click, view } = setup();
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (q) => ({ matches: q.includes('max-width') || reduced }) as MediaQueryList,
    );
    const root = stage.querySelector<HTMLElement>('.world-switch');
    if (!root) throw new Error('Missing projection switch');
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, window.innerHeight, 400, 40),
    );
    const scroll = vi.spyOn(root, 'scrollIntoView').mockImplementation(() => undefined);
    click('.world-switch button:last-child');
    expect(scroll).toHaveBeenCalledWith({
      block: 'start',
      behavior: reduced ? 'instant' : 'smooth',
    });
    expect(view.camera.flat).toBe(reduced ? 0 : 1);
    vi.advanceTimersByTime(800);
    expect(view.camera.flat).toBe(0);
  },
);
it('opens a shared globe directly and skips terrain when the source canvas cannot be read', () => {
  const { canvas, now } = setup();
  const view = worldControls(canvas, vi.fn(), vi.fn(), () => now);
  view.show(true, now);
  expect(view.camera.flat).toBe(0);
  const pen = mockTerrain();
  const paint = terrainPainter();
  const source = document.createElement('canvas');
  vi.spyOn(source, 'getContext').mockReturnValue(null);
  paint(pen as unknown as CanvasRenderingContext2D, source, view.camera, 50, 40);
  expect(pen.drawImage).not.toHaveBeenCalled();
});
it('drops work evicted while relief shading yields to the browser', async () => {
  const pen = mockTerrain();
  let time = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (time += 10));
  const load = reliefCache();
  const old = load('old');
  await Promise.resolve();
  const next = ['one', 'two', 'three'].map(load);
  await expect(old).rejects.toThrow('Relief superseded');
  await Promise.all(next);
  expect(pen.putImageData).toHaveBeenCalledTimes(3);
});
it('retries a grid after temporary canvas unavailability', async () => {
  const pen = mockTerrain();
  const load = reliefCache();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValueOnce(null);
  await expect(load('grid')).rejects.toThrow('Relief unavailable');
  await load('grid');
  expect(pen.putImageData).toHaveBeenCalledOnce();
});

it('turns through both poles, zooms by pinch and resets to the selected fossil', () => {
  const { view, now, canvas, key, click, pointer } = setup();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  view.show(true, now);
  const initial = view.camera.latitude;
  for (let n = 0; n < 14; n++) key('ArrowUp');
  expect(view.camera.latitude).toBe(90);
  for (let n = 0; n < 14; n++) key('ArrowDown');
  expect(view.camera.latitude).toBe(-90);
  click('[aria-label="Rotate globe north"]');
  expect(view.camera.latitude).toBe(-75);
  pointer('pointerdown', 100);
  pointer('pointerdown', 150, 2);
  pointer('pointermove', 200, 2);
  pointer('pointerup', 100);
  pointer('pointerup', 200, 2);
  expect(view.camera.zoom).toBe(2);
  key('-');
  key('=');
  expect(view.camera.zoom).toBeCloseTo(2);
  key('Home');
  expect(view.camera.zoom).toBe(1);
  expect(view.camera.latitude).toBe(initial);
  canvas.dispatchEvent(new MouseEvent('dblclick'));
});

it('keeps the main camera target through map, globe, and a second visit', () => {
  vi.useFakeTimers();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  const { canvas, now } = setup();
  const incoming = vi
    .fn<() => (Place & { zoom: number }) | undefined>()
    .mockReturnValueOnce({ latitude: 63, longitude: 120, zoom: 2 });
  const current = vi.fn<() => Moment | null>(() => now);
  const view = worldControls(canvas, vi.fn(), vi.fn(), current, incoming);
  view.show(true, now);
  expect(view.target()).toEqual({ latitude: 63, longitude: 120, zoom: 2 });
  view.show(false, now);
  expect(view.camera.crop?.zoom).toBeCloseTo(5.78, 1);
  expect(view.target()?.latitude).toBeCloseTo(63);
  view.show(true, now);
  expect(view.target()?.longitude).toBeCloseTo(120);
  expect(view.camera.zoom).toBeCloseTo(2);
  view.show(false, now);
  delete view.camera.crop;
  expect(view.target()?.longitude).toBe(focusLongitude(now));
  current.mockReturnValue(null);
  expect(view.target()).toBeUndefined();
  view.show(true, { ...now, picked: -1 });
  expect(view.target()?.latitude).toBe(0);
});
it('restores full resolution after vertical dragging and samples detailed globe relief', () => {
  vi.useFakeTimers();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  const { canvas, view, now, pointer } = setup();
  view.show(true, now);
  const before = view.camera.latitude ?? 0;
  pointer('pointerdown', 140);
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { pointerId: 1, clientX: 140, clientY: 45 }),
  );
  pointer('pointerup', 140);
  expect(view.camera.latitude).toBeLessThan(before);
  expect(view.camera.moving).toBe(true);
  const pen = mockTerrain();
  const paint = terrainPainter();
  const image = new Image();
  paint(pen as unknown as CanvasRenderingContext2D, canvas, view.camera, 80, 80, image);
  vi.advanceTimersByTime(160);
  expect(view.camera.moving).toBe(false);
  expect(pen.putImageData).toHaveBeenCalledOnce();
});

it('skips collapsed terrain and paints again when layout restores the canvas', () => {
  const pen = mockTerrain();
  const allocate = vi.spyOn(pen, 'createImageData');
  const paint = terrainPainter();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('missing pen');
  const camera = { flat: 0, longitude: 0 };
  paint(ctx, canvas, camera, 0, 40);
  paint(ctx, canvas, camera, 50, 0);
  expect(allocate).not.toHaveBeenCalled();
  paint(ctx, canvas, camera, 50, 40);
  expect(pen.putImageData).toHaveBeenCalledOnce();
});

it('leaves vertical touch swipes to the page and keeps taps and sideways drags distinct', () => {
  const canvas = document.createElement('canvas');
  Object.defineProperty(canvas, 'setPointerCapture', { value: vi.fn() });
  const drag = vi.fn(),
    tap = vi.fn();
  gestures(canvas, { pageScroll: true, drag, tap, zoom: vi.fn(), reset: vi.fn() });
  function touch(type: string, x: number, y: number, id = 1) {
    canvas.dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, pointerType: 'touch', pointerId: id }),
    );
  }
  touch('pointerdown', 10, 10);
  touch('pointermove', 13, 11);
  touch('pointermove', 14, 22);
  touch('pointermove', 45, 30);
  touch('pointercancel', 45, 30);
  expect(drag).not.toHaveBeenCalled();
  expect(tap).not.toHaveBeenCalled();
  touch('pointerdown', 10, 10);
  touch('pointerup', 10, 10);
  expect(tap).toHaveBeenCalledOnce();
  touch('pointerdown', 10, 10);
  touch('pointermove', 13, 10);
  touch('pointermove', 22, 11);
  expect(drag).toHaveBeenCalledExactlyOnceWith(12, 1);
  touch('pointerdown', 40, 20, 2);
  touch('pointermove', 40, 40, 2);
  expect(drag).toHaveBeenLastCalledWith(0, 10);
  touch('pointerup', 40, 40, 2);
  touch('pointerup', 22, 11);
  expect(tap).toHaveBeenCalledOnce();
});
