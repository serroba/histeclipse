// @vitest-environment happy-dom
import { PerspectiveCamera, Points, Vector3 } from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { LayerHost } from '../../globe/layerHost';
import { takeStar } from '../../ui/starArrival';
import { starFlights } from './starFlights';
import { starUnder, zoomOnStars } from './starZoom';

const VEGA = 91262;
const PROXIMA = 70890;

let frames: FrameRequestCallback[] = [];
let now = 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  [frames, now] = [[], 1000];
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame));
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
});

afterEach(() => {
  takeStar(document)?.release();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** Let this much time go by, ms, at 60 frames a second. */
function pass(ms: number): void {
  for (const end = now + ms; now < end;) {
    now += 16;
    vi.advanceTimersByTime(16);
    for (const frame of frames.splice(0)) frame(now);
  }
}

/** Two stars named over a canvas, and the Sun: Vega's point at (600, 200), its name beside it. */
function setup() {
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  const map = vi.fn();
  for (const type of ['wheel', 'pointermove']) canvas.addEventListener(type, map);
  function named(hip: number, x: number, y: number) {
    const name = document.createElement('button');
    name.className = 'star-space-name';
    Object.assign(name.dataset, { host: `host-${String(hip)}`, mark: `${String(x)},${String(y)}` });
    name.getBoundingClientRect = () => new DOMRect(x + 8, y - 8, 40, 16);
    return name;
  }
  const vega = named(VEGA, 600, 200);
  const sun = document.createElement('div');
  sun.className = 'space-marker is-sun';
  sun.getBoundingClientRect = () => new DOMRect(490, 390, 20, 20);
  container.append(canvas, vega, named(PROXIMA, 480, 400), sun);
  document.body.append(container);
  const camera = new PerspectiveCamera(35, 1.25, 0.1, 1000);
  camera.position.set(0, 0, 100);
  camera.updateMatrixWorld();
  const cloud = new Points();
  const host = { camera, container, requestRender: vi.fn() } as unknown as LayerHost;
  const visit = vi.fn();
  const flights = starFlights(host, { colours: new Float32Array(6) }, cloud, visit);
  flights.add([
    { hip: VEGA, index: 0, name: 'Vega', position: new Vector3(10, 20, 30) },
    { hip: PROXIMA, index: 1, name: 'Proxima Cen', position: new Vector3(-2, 0, 1) },
  ]);
  zoomOnStars(container, flights);
  const wheel = (deltaY: number, x: number, y: number, on: Element = canvas, as = {}) => {
    // happy-dom's wheel does not say where it was turned.
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    const said = { clientX: x, clientY: y, ...as };
    for (const [key, value] of Object.entries(said)) Object.defineProperty(event, key, { value });
    on.dispatchEvent(event);
  };
  const touch = (type: string, ...at: readonly (readonly [number, number])[]) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const touches = at.map(([clientX, clientY]) => ({ clientX, clientY }));
    canvas.dispatchEvent(Object.assign(event, { touches }));
    return event;
  };
  const moved = () => cloud.matrix.elements.slice(12, 15).some((to) => to !== 0);
  return { container, canvas, vega, map, visit, flights, wheel, touch, moved };
}

it('finds the star by its point or its name, and leaves the Sun’s own place to the Sun', () => {
  const { container } = setup();
  expect(starUnder(container, 590, 210, 22)).toBe(VEGA);
  expect(starUnder(container, 660, 200, 22)).toBe(VEGA);
  expect(starUnder(container, 560, 200, 22)).toBeNull();
  // Proxima Centauri is the next star along, but the Sun is under the pointer.
  expect(starUnder(container, 495, 388, 22)).toBeNull();
  expect(starUnder(container, 470, 400, 22)).toBe(PROXIMA);
});

it('goes to the star once zoomed in on it far enough, by its name or beside its point', () => {
  const { vega, map, visit, wheel, moved } = setup();
  wheel(-100, 620, 200, vega);
  pass(100);
  expect(moved()).toBe(true);
  expect(document.querySelector('.star-approach')?.textContent).toBe('Vega');
  wheel(-100, 605, 205);
  pass(100);
  wheel(-100, 605, 205);
  pass(1200);
  expect(visit).toHaveBeenCalledExactlyOnceWith(VEGA);
  // What is left of the gesture moves nothing under the star's own view.
  wheel(-100, 605, 205);
  expect(map).not.toHaveBeenCalled();
  takeStar(document)?.release();
  expect(moved()).toBe(false);
});

it('puts the star back when the zoom stops short, and leaves the map as it was', () => {
  const { container, map, visit, flights, wheel, moved } = setup();
  wheel(-100, 605, 205);
  pass(100);
  expect(container.classList.contains('to-star')).toBe(true);
  pass(1500);
  expect([moved(), flights.active(), container.classList.contains('to-star')]).toEqual([
    false,
    false,
    false,
  ]);
  expect(visit).not.toHaveBeenCalled();
  expect(map).not.toHaveBeenCalled();
});

it('goes on from where the star is when zoomed in on again before it is back', () => {
  const { visit, wheel } = setup();
  wheel(-200, 605, 205);
  pass(530);
  // Short of halfway by itself, but not from there.
  wheel(-180, 605, 205);
  pass(1200);
  expect(visit).toHaveBeenCalledExactlyOnceWith(VEGA);
});

it('turns back from a flight when zoomed out of it', () => {
  const { vega, visit, flights, wheel, moved } = setup();
  vega.click();
  pass(300);
  expect(moved()).toBe(true);
  wheel(100, 605, 205);
  pass(1500);
  expect([moved(), flights.active()]).toEqual([false, false]);
  expect(visit).not.toHaveBeenCalled();
});

it('leaves the rest of the sky, and zooming out, to the map', () => {
  const { vega, map, flights, wheel } = setup();
  wheel(-100, 300, 300);
  wheel(100, 605, 205);
  expect(map).toHaveBeenCalledTimes(2);
  // A name lies over the map, which would never hear of it.
  wheel(100, 620, 200, vega);
  expect(map).toHaveBeenCalledTimes(3);
  expect(flights.active()).toBe(false);
});

it('goes to the star two fingers part round, and keeps their moves from the map', () => {
  const { canvas, map, visit, touch } = setup();
  const around = (gap: number) => [[600 - gap / 2, 210] as const, [600 + gap / 2, 210] as const];
  touch('touchstart', ...around(60));
  expect(touch('touchmove', ...around(62)).defaultPrevented).toBe(false);
  expect(touch('touchmove', ...around(80)).defaultPrevented).toBe(true);
  canvas.dispatchEvent(
    Object.assign(new Event('pointermove', { bubbles: true }), { pointerType: 'touch' }),
  );
  expect(map).not.toHaveBeenCalled();
  pass(50);
  touch('touchmove', ...around(140));
  touch('touchend');
  pass(1200);
  expect(visit).toHaveBeenCalledExactlyOnceWith(VEGA);
});

it('lets a small pinch go back, and a pinch elsewhere be the map’s', () => {
  const { visit, flights, touch } = setup();
  touch('touchstart', [570, 210], [630, 210]);
  touch('touchmove', [565, 210], [640, 210]);
  expect(flights.active()).toBe(true);
  pass(100);
  touch('touchend', [565, 210]);
  touch('touchend');
  pass(1000);
  expect(flights.active()).toBe(false);
  touch('touchstart', [170, 300], [230, 300]);
  expect(touch('touchmove', [100, 300], [300, 300]).defaultPrevented).toBe(false);
  expect(flights.active()).toBe(false);
  expect(visit).not.toHaveBeenCalled();
});

it('goes straight there with less motion, and only once zoomed in far enough', () => {
  const { visit, flights, wheel, moved } = setup();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  wheel(-100, 605, 205);
  expect(visit).not.toHaveBeenCalled();
  pass(600);
  expect(flights.active()).toBe(false);
  wheel(-300, 605, 205);
  expect(visit).toHaveBeenCalledExactlyOnceWith(VEGA);
  expect(moved()).toBe(false);
  expect(flights.active()).toBe(false);
});

it.each([
  ['lines', -16, { deltaMode: 1 }],
  ['pages', -3, { deltaMode: 2 }],
  ['a trackpad’s pinch', -25, { ctrlKey: true }],
])('takes a wheel that counts in %s as far as one in pixels', (_, deltaY, as) => {
  const { canvas, visit, wheel } = setup();
  wheel(deltaY, 605, 205, canvas, as);
  pass(1200);
  expect(visit).toHaveBeenCalledExactlyOnceWith(VEGA);
});

it('puts everything back at once when the stars leave the map, and hears nothing of other parts', () => {
  const { container, flights, vega, visit, wheel, touch, moved } = setup();
  vega.click();
  pass(200);
  flights.cancel();
  expect([moved(), flights.active()]).toEqual([false, false]);
  const panel = document.createElement('div');
  container.append(panel);
  wheel(-400, 605, 205, panel);
  touch('touchstart', [600, 210]);
  touch('touchmove', [600, 260]);
  pass(1500);
  expect(flights.active()).toBe(false);
  expect(visit).not.toHaveBeenCalled();
});
