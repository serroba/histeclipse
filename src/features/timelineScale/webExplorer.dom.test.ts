// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import type * as Three from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { momentAt } from './journeyTime';
import { webExplorer } from './webExplorer';

const gpu = vi.hoisted(() => ({
  render: vi.fn(),
  dispose: vi.fn(),
  forceContextLoss: vi.fn(),
  setSize: vi.fn(),
  setClearColor: vi.fn(),
}));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: function () {
    return gpu;
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function setup(status = 200) {
  const request = vi.fn((url: string) => {
    const bytes = new Uint8Array(readFileSync('public/' + url.slice(url.indexOf('textures/'))));
    return Promise.resolve(new Response(bytes, { status }));
  });
  vi.stubGlobal('fetch', request);
  const field = document.createElement('div');
  const heading = document.createElement('div');
  const pause = vi.fn();
  const refresh = vi.fn(() => {
    show(time);
  });
  const web = webExplorer(field, heading, refresh, pause);
  const canvas = field.querySelector('canvas');
  const [follow, reset] = heading.querySelectorAll('button');
  if (!canvas || !follow || !reset) throw new Error('Missing controls');
  Object.defineProperty(canvas, 'setPointerCapture', { value: vi.fn() });
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 600));
  const key = (key: string, ctrlKey = false) =>
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, cancelable: true }));
  const pointer = (type: string, pointerId = 1, clientX = 400, button = 0) =>
    canvas.dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY: 300, button }));
  const wheel = (deltaY: number, deltaMode = 0) =>
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY, deltaMode, cancelable: true }));
  let time = 0;
  function show(t: number, visible = true) {
    time = t;
    return web.paint(momentAt(t, web.presentWidth), visible);
  }
  async function load() {
    show(20);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
  }
  return {
    field,
    heading,
    web,
    pause,
    refresh,
    canvas,
    request,
    follow,
    reset,
    key,
    pointer,
    wheel,
    show,
    load,
  };
}

it('loads once during the journey and releases this canvas on exit', async () => {
  const { field, heading, web, canvas, request, show, load, key } = setup();
  show(4);
  show(39, false);
  expect(request).not.toHaveBeenCalled();
  await load();
  expect(gpu.setSize).toHaveBeenCalledWith(1, 1, false);
  canvas.width = canvas.height = 1;
  gpu.setSize.mockClear();
  expect(show(12).alpha).toBeGreaterThan(0);
  expect(gpu.setSize).not.toHaveBeenCalled();
  expect(show(12).alpha).toBeLessThan(1);
  expect(show(13).alpha).toBe(1);
  expect(canvas.tabIndex).toBe(0);
  expect(show(30).width).toBeCloseTo(4);
  expect(canvas.tabIndex).toBe(-1);
  expect(key('ArrowRight')).toBe(true);
  expect(show(38, false).alpha).toBe(0);
  expect(canvas.hidden).toBe(true);
  expect(request).toHaveBeenCalledTimes(3);
  expect(gpu.render).toHaveBeenCalled();
  web.dispose();
  expect(gpu.dispose).toHaveBeenCalledOnce();
  expect(gpu.forceContextLoss).toHaveBeenCalledOnce();
  expect(field.children.length + heading.children.length).toBe(0);
});

it('ignores a late download after closing, and falls back after request or context failure', async () => {
  const stale = setup();
  stale.show(12);
  stale.web.dispose();
  const cancelled = setup(404);
  cancelled.show(12);
  cancelled.web.dispose();
  const missing = setup(404);
  await missing.load();
  expect(missing.show(20).alpha).toBe(0);
  expect(missing.canvas.hidden).toBe(true);
  expect(stale.refresh).not.toHaveBeenCalled();
  expect(cancelled.refresh).not.toHaveBeenCalled();
  expect(gpu.render).not.toHaveBeenCalled();
  const live = setup();
  await live.load();
  live.canvas.dispatchEvent(new Event('webglcontextlost'));
  expect(live.show(20).alpha).toBe(0);
  expect(live.web.presentWidth).toBe(4);
  expect(gpu.dispose).toHaveBeenCalledOnce();
});

it('zooms from the current crop at either limit and returns to expansion without jumping', async () => {
  const { show, load, reset, follow, key, wheel, pause } = setup();
  await load();
  expect(key('Tab')).toBe(true);
  expect(key('ArrowLeft', true)).toBe(true);
  expect(pause).not.toHaveBeenCalled();
  for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'])
    expect(key(k)).toBe(false);
  expect(pause).toHaveBeenCalledTimes(7);
  expect(reset.hidden).toBe(false);
  key('Home');
  expect(reset.hidden).toBe(true);
  expect(wheel(-20000)).toBe(false);
  expect(show(20).width).toBeCloseTo(12);
  key('-');
  expect(show(20).width).toBeCloseTo(9.6);
  expect(wheel(1000, 1)).toBe(false);
  expect(show(20).width).toBeCloseTo(1.18);
  key('+');
  const { width } = show(20);
  expect(width).toBeCloseTo(1.18 * 1.25);
  follow.click();
  expect(show(25).width).toBeCloseTo(width);
  expect(follow.getAttribute('aria-pressed')).toBe('true');
  follow.click();
  expect(show(25).width).toBeCloseTo(width);
  expect(show(29).width).toBeGreaterThan(width);
  reset.click();
  expect(show(20).width).toBe(momentAt(20).boxWidth);
});

it('distinguishes tap, drag, cancellation and pinch, tracking across a rewind', async () => {
  const { pointer, reset, pause, field, load, show } = setup();
  await load();
  pointer('pointerdown', 1, 400, 2);
  pointer('pointermove');
  pointer('pointerup');
  expect(pause).not.toHaveBeenCalled();
  pointer('pointerdown');
  pointer('pointermove', 1, 421);
  pointer('pointerup');
  pointer('lostpointercapture');
  pointer('pointerdown', 1, 1200);
  pointer('pointerup', 1, 1200);
  expect(reset.hidden).toBe(false);
  expect(field.hasAttribute('data-tracking')).toBe(false);
  reset.click();
  const before = show(20).width;
  pointer('pointerdown');
  pointer('pointerdown', 2, 450);
  pointer('pointermove', 2, 500);
  pointer('pointercancel', 2);
  pointer('pointerup');
  expect(show(20).width).toBeCloseTo(before * 2);
  expect(field.hasAttribute('data-tracking')).toBe(false);
  pointer('pointerdown');
  pointer('pointermove', 1, 401);
  pointer('pointerup');
  expect(field.hasAttribute('data-tracking')).toBe(true);
  show(8);
  expect(field.hasAttribute('data-tracking')).toBe(false);
  show(13);
  expect(field.hasAttribute('data-tracking')).toBe(true);
  reset.click();
  expect(field.hasAttribute('data-tracking')).toBe(false);
});
