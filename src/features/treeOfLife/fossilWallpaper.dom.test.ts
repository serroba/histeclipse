// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createFossilWallpaper } from './fossilWallpaper';
import { createWallpaperTerrain } from './wallpaperTerrain';

vi.mock('./wallpaperTerrain', () => ({ createWallpaperTerrain: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const point = { latitude: 45, longitude: -90 };
const frame = { width: 360, height: 800, site: null, depth: 1 };

function setup() {
  let resize = vi.fn<() => void>();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = vi.fn(callback);
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  const terrain = { show: vi.fn(), reset: vi.fn() };
  vi.mocked(createWallpaperTerrain).mockReturnValue(terrain);
  const root = document.createElement('div');
  const sky = document.createElement('div');
  root.append(sky);
  const redraw = vi.fn();
  const wallpaper = createFossilWallpaper(root, sky, '/preview/', redraw);
  const canvas = root.querySelector('canvas');
  const strip = canvas?.parentElement;
  const flat = root.querySelector<HTMLButtonElement>('[aria-label="2D map"]');
  const globe = root.querySelector<HTMLButtonElement>('[aria-label="Globe"]');
  if (!canvas || !strip || !flat || !globe) throw new Error('Missing background controls');
  Object.defineProperty(canvas, 'clientWidth', { value: 1200 });
  Object.defineProperty(strip, 'clientWidth', { value: 360 });
  vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 360, 800));
  vi.spyOn(canvas, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(10 - strip.scrollLeft, 120, 1200, 600),
  );
  const scroll = vi.spyOn(strip, 'scrollTo');
  const load = () => {
    flat.click();
    const args = vi.mocked(createWallpaperTerrain).mock.calls[0];
    if (!args) throw new Error('Missing terrain');
    expect(args[1](70)).toBe('/preview/data/paleodem/70.webp');
    return args[2];
  };
  return { root, strip, wallpaper, terrain, globe, load, resize, scroll, redraw };
}

it('waits for relief, follows the flat projection across scroll and never projects a gap', () => {
  const { root, strip, wallpaper, terrain, load, resize, scroll, globe, redraw } = setup();
  wallpaper.show(69.1, point);
  wallpaper.recentre();
  expect(createWallpaperTerrain).not.toHaveBeenCalled();
  expect(wallpaper.project(frame)).toBe(frame);
  const loaded = load();
  expect(terrain.show).toHaveBeenCalledWith(69.1);
  expect(root.textContent).toContain('Loading map');
  expect(wallpaper.project(frame)).toBe(frame);
  loaded('ready');
  expect(root.classList.contains('has-wallpaper')).toBe(true);
  expect(globe.getAttribute('aria-pressed')).toBe('false');
  resize();
  expect(scroll).toHaveBeenLastCalledWith({ left: 180, behavior: 'instant' });
  strip.scrollLeft = 180;
  expect(wallpaper.project(frame).site).toEqual({ x: 120, y: 250 });
  strip.scrollLeft = 320;
  strip.dispatchEvent(new Event('scroll'));
  expect(redraw).toHaveBeenCalledTimes(3);
  expect(wallpaper.project(frame).site).toBeNull();
  wallpaper.recentre();
  expect(scroll).toHaveBeenLastCalledWith({ left: 120, behavior: 'smooth' });
  scroll.mockClear();
  wallpaper.show(69, point);
  wallpaper.show(201.4, null);
  expect(scroll).not.toHaveBeenCalled();
  expect(wallpaper.project(frame)).toBe(frame);
  expect(terrain.show).toHaveBeenLastCalledWith(201.4);
  loaded('ready');
  wallpaper.show(70, point);
  expect(scroll).toHaveBeenCalledOnce();
  globe.click();
  expect(terrain.reset).toHaveBeenCalledOnce();
  expect(wallpaper.project(frame)).toBe(frame);
});

it('discards pending visits, offers a retry on failure and respects reduced motion', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { root, wallpaper, terrain, load, globe, scroll } = setup();
  wallpaper.show(150, null);
  const loaded = load();
  expect(scroll).toHaveBeenCalledWith({ left: 420, behavior: 'instant' });
  load();
  expect(terrain.show).toHaveBeenCalledOnce();
  wallpaper.leave();
  wallpaper.leave();
  loaded('ready');
  expect(root.classList.contains('has-wallpaper')).toBe(false);
  load()('failed');
  expect(globe.getAttribute('aria-pressed')).toBe('true');
  expect(root.textContent).toContain('Map unavailable');
  vi.advanceTimersByTime(5100);
  expect(root.textContent).not.toContain('Map unavailable');
  load()('ready');
  expect(root.classList.contains('has-wallpaper')).toBe(true);
  wallpaper.show(70, point);
  expect(scroll).toHaveBeenLastCalledWith({ left: 180, behavior: 'instant' });
  wallpaper.leave();
});

it('supports mouse dragging alongside native touch scrolling', () => {
  const { strip, load } = setup();
  load()('ready');
  const mouse = { pointerId: 7, pointerType: 'mouse', movementX: -24 };
  const capture = vi.spyOn(strip, 'setPointerCapture').mockImplementation(() => undefined);
  const captured = vi.spyOn(strip, 'hasPointerCapture').mockReturnValue(false);
  strip.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' }));
  strip.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch' }));
  strip.dispatchEvent(new PointerEvent('pointerdown', { ...mouse, button: 2 }));
  strip.dispatchEvent(new PointerEvent('pointermove', mouse));
  expect(capture).not.toHaveBeenCalled();
  strip.dispatchEvent(new PointerEvent('pointerdown', mouse));
  expect(capture).toHaveBeenCalledWith(7);
  captured.mockReturnValue(true);
  strip.scrollLeft = 0;
  strip.dispatchEvent(new PointerEvent('pointermove', mouse));
  expect(strip.scrollLeft).toBe(24);
});
