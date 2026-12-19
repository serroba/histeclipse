// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { Galaxy } from '../../data/survey';
import { nearest, plot, projection, type Tile } from './webPlot';

const tile = (sky: number, depth: number): Tile => ({
  id: `sky-${String(sky)}-${String(depth)}`,
  sky,
  depth,
  count: 1,
});

it('centres the observer and uses measured redshift as the overview radius', () => {
  const project = projection(360, 300);
  const observer = project(180, 0);
  const left = project(130, 0.4);
  const right = project(230, 0.4);
  expect(observer.x).toBe(180);
  expect(left.y).toBeCloseTo(right.y);
  expect(left.x).toBeGreaterThan(0);
  expect(left.x + right.x).toBeCloseTo(360);
  expect(project(180, 0.4).y).toBeGreaterThan(0);
  expect(project(180, 0.4).y).toBeLessThan(left.y);
  const radius = (ra: number, z: number) => {
    const p = project(ra, z);
    return Math.hypot(p.x - observer.x, p.y - observer.y);
  };
  expect(radius(130, 0.4)).toBeCloseTo(2 * radius(180, 0.2));
});

it('maps the sky and depth seams to opposite edges of adjacent detail plots', () => {
  const panel = (sky: number, depth: number) => projection(540, 320, tile(sky, depth));
  const nearLeft = panel(0, 0)(130, 0.1);
  const farRight = panel(4, 2)(230, 0.4);
  expect(nearLeft.x).toBeLessThan(farRight.x);
  expect(nearLeft.y).toBeGreaterThan(farRight.y);
  for (let sky = 1; sky < 5; sky++) {
    const ra = 130 + 20 * sky;
    expect(panel(sky - 1, 0)(ra, 0.1).x).toBeCloseTo(farRight.x);
    expect(panel(sky, 0)(ra, 0.1).x).toBeCloseTo(nearLeft.x);
  }
  for (const depth of [1, 2]) {
    const z = (depth + 1) / 10;
    expect(panel(0, depth - 1)(130, z).y).toBeCloseTo(farRight.y);
    expect(panel(0, depth)(130, z).y).toBeCloseTo(nearLeft.y);
  }
});

it('picks the closest galaxy in a circular hit area and breaks ties in row order', () => {
  const points = [
    { x: 1, y: 5 },
    { x: 5, y: 1 },
    { x: 5, y: 1 },
  ];
  expect(nearest(points, 4, 1, 10)).toBe(1);
  expect(nearest(points, 3, 3, 10)).toBe(0);
  expect(nearest(points, 1, 1, 3)).toBe(-1);
  expect(nearest([], 1, 1, 16)).toBe(-1);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const disconnect = vi.fn();
  const observe = vi.fn();
  let resize: () => void = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
  vi.stubGlobal('devicePixelRatio', 3);
  const pick = vi.fn();
  const view = plot(pick);
  const { canvas } = view;
  const pen = {
    canvas,
    scale: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    fillRect: vi.fn(),
    arc: vi.fn(),
  };
  const getContext = vi
    .spyOn(canvas, 'getContext')
    .mockReturnValue(pen as unknown as CanvasRenderingContext2D);
  const box = new DOMRect(54, 120, 340, 300);
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(box);
  Object.defineProperties(canvas, {
    clientWidth: { get: () => box.width },
    clientHeight: { get: () => box.height },
  });
  function click({ x, y }: { x: number; y: number }) {
    canvas.dispatchEvent(new MouseEvent('click', { clientX: box.left + x, clientY: box.top + y }));
  }
  return { view, canvas, pen, observe, disconnect, resize, pick, box, click, getContext };
}

const rows: Galaxy[] = [
  ['39627854840859337', 219, 2.8, 0.38],
  ['39627812465803521', 160, -2, 0.25],
  ['39628000000000000', 176, 1, 0.11],
];

it('picks in CSS pixels, redraws the active view on resize and releases the observer', () => {
  const { view, canvas, pen, observe, disconnect, resize, pick, box, click } = setup();
  expect(observe).toHaveBeenCalledWith(canvas);
  resize();
  view.show(rows, undefined, 1);
  expect(canvas.width).toBe(2 * box.width);
  expect(pen.scale).toHaveBeenCalledWith(2, 2);
  expect(pen.fillRect).toHaveBeenCalledTimes(rows.length + 1);
  const selected = projection(box.width, box.height)(160, 0.25);
  expect(pen.arc).toHaveBeenCalledWith(selected.x, selected.y, 9, 0, 2 * Math.PI);
  click({ x: 0, y: 0 });
  expect(pick).not.toHaveBeenCalled();
  click(selected);
  expect(pick).toHaveBeenLastCalledWith(1);
  const detail = tile(1, 1);
  view.show(rows.slice(1, 2), detail, -1);
  box.width = 640;
  pen.fillRect.mockClear();
  pen.arc.mockClear();
  resize();
  expect(pen.fillRect).toHaveBeenCalledOnce();
  expect(pen.arc).not.toHaveBeenCalled();
  click(selected);
  expect(pick).toHaveBeenCalledOnce();
  const latest = projection(box.width, box.height, detail)(160, 0.25);
  click(latest);
  expect(pick).toHaveBeenLastCalledWith(0);
  view.dispose();
  expect(disconnect).toHaveBeenCalledOnce();
  resize();
  click(latest);
  expect(pick).toHaveBeenCalledTimes(2);
  expect(pen.fillRect).toHaveBeenCalledOnce();
});

it('skips unavailable or collapsed canvases and recovers when the frame is measurable', () => {
  const { view, box, getContext, click, pick, pen, resize } = setup();
  getContext.mockReturnValueOnce(null);
  view.show(rows, undefined, -1);
  box.width = 0;
  resize();
  expect(pen.fillRect).not.toHaveBeenCalled();
  box.width = 340;
  resize();
  expect(pen.fillRect).toHaveBeenCalledTimes(rows.length);
  getContext.mockReturnValueOnce(null);
  resize();
  click(projection(340, 300)(160, 0.25));
  expect(pick).not.toHaveBeenCalled();
  resize();
  box.height = 0;
  resize();
  click(projection(340, 300)(160, 0.25));
  expect(pick).not.toHaveBeenCalled();
  view.dispose();
});
