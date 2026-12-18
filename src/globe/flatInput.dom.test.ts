// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';

import type { GeoPoint, GlobeCamera } from '../state/viewState';
import { installFlatInput } from './flatInput';

afterEach(() => {
  document.body.replaceChildren();
});

function setup() {
  let enabled = true;
  // Two pixels per degree at the initial altitude, with the focus shifted by panels.
  let camera: GlobeCamera = { distance: 3, target: { latitude: 18, longitude: 170 } };
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  document.body.append(canvas);
  canvas.getBoundingClientRect = () => new DOMRect(15, 20, 880, 500);
  Object.defineProperty(canvas, 'clientHeight', { value: 500 });
  canvas.setPointerCapture = vi.fn();
  canvas.hasPointerCapture = () => true;
  const release = vi.fn();
  canvas.releasePointerCapture = release;
  const sphere = vi.fn();
  canvas.addEventListener('pointerdown', sphere);
  canvas.addEventListener('pointerup', sphere);
  canvas.addEventListener('wheel', sphere);
  const move = vi.fn((next: GlobeCamera) => {
    camera = next;
  });
  const pick = vi.fn<(place: GeoPoint | null) => void>();
  const dispose = installFlatInput(canvas, {
    view: () =>
      enabled
        ? {
            camera,
            pixelsPerRadian: (4 * 180) / Math.PI / (camera.distance - 1),
            minDistance: 1.5,
            maxDistance: 5,
            originX: 220,
            originY: 130,
          }
        : null,
    move,
    pick,
  });
  const at = (x: number, y: number) => ({ clientX: 235 + x, clientY: 150 + y, cancelable: true });
  function pointer(type: string, x = 0, y = 0, pointerId = 1, button = 0) {
    return canvas.dispatchEvent(new PointerEvent(type, { ...at(x, y), pointerId, button }));
  }
  function tap(x: number, y: number) {
    pointer('pointerdown', x, y);
    pointer('pointerup', x, y);
  }
  const key = (key: string, ctrlKey = false) =>
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey, cancelable: true }));
  // happy-dom's WheelEvent omits the inherited MouseEvent properties.
  const wheel = (init: WheelEventInit) =>
    canvas.dispatchEvent(
      Object.assign(new WheelEvent('wheel', { cancelable: true, ...init }), {
        clientX: 295,
        clientY: 110,
        ctrlKey: init.ctrlKey,
      }),
    );
  return {
    canvas,
    sphere,
    move,
    pick,
    dispose,
    pointer,
    tap,
    key,
    wheel,
    camera: () => camera,
    setEnabled: (value: boolean) => {
      enabled = value;
    },
    release,
  };
}

it('projects a tap from the inset focus and distinguishes open space from the mapped world', () => {
  const { canvas, pointer, tap, pick, move, sphere } = setup();
  expect(pointer('pointerdown', 60, -40)).toBe(false);
  expect(document.activeElement).toBe(canvas);
  pointer('pointermove', 61, -37);
  pointer('pointerup', 60, -40);
  expect(pick).toHaveBeenLastCalledWith({ latitude: 38, longitude: -160 });
  tap(20, 0);
  expect(pick).toHaveBeenLastCalledWith({ latitude: 18, longitude: 180 });
  tap(362, 0);
  tap(0, -146);
  tap(0, 218);
  expect(pick.mock.calls.slice(-3)).toEqual([[null], [null], [null]]);
  expect(move).not.toHaveBeenCalled();
  expect(sphere).not.toHaveBeenCalled();
});

it('pans across the date line and back, and retains the meridian at the poles', () => {
  const { pointer, camera, pick } = setup();
  pointer('pointerdown');
  pointer('pointermove', -80, -64);
  expect(camera()).toEqual({ distance: 3, target: { longitude: -150, latitude: -14 } });
  pointer('pointermove', 0, 0);
  expect(camera().target).toEqual({ longitude: 170, latitude: 18 });
  pointer('pointermove', 0, 300);
  expect(camera().target).toEqual({ longitude: 170, latitude: 89.9999 });
  pointer('pointermove', 0, -300);
  expect(camera().target.latitude).toBe(-89.9999);
  pointer('pointerup');
  expect(pick).not.toHaveBeenCalled();
});

it('keeps the moving pinch centre anchored through zoom and a one-finger handoff', () => {
  const { pointer, tap, pick, camera } = setup();
  pointer('pointerdown', 20, -40);
  pointer('pointerdown', 100, -40, 2);
  pointer('pointermove', 180, -40, 2);
  expect(camera().distance).toBe(2);
  // The old midpoint (60, -40) lay over 38° N, 160° W. It is now at (100, -40).
  expect(camera().target).toEqual({ latitude: 28, longitude: 175 });
  pointer('pointerup', 180, -40, 2);
  pointer('pointermove', 40, -40);
  pointer('pointerup', 40, -40);
  expect(pick).not.toHaveBeenCalled();
  tap(120, -40);
  expect(pick).toHaveBeenLastCalledWith({ latitude: 38, longitude: -160 });
});

it('zooms towards the wheel cursor up to both distance limits and pans sideways on a trackpad', () => {
  const { wheel, camera, tap, pick, sphere } = setup();
  expect(wheel({ deltaY: -10 })).toBe(false);
  expect(camera().distance).toBeCloseTo(1 + 2 * Math.exp(-0.015));
  wheel({ deltaY: -25, deltaMode: 1, ctrlKey: true });
  expect(camera().distance).toBe(1.5);
  wheel({ deltaY: 12, deltaMode: 2 });
  expect(camera().distance).toBe(5);
  tap(60, -40);
  const [point] = pick.mock.calls[0] ?? [];
  expect(point?.latitude).toBeCloseTo(38);
  expect(point?.longitude).toBeCloseTo(-160);
  wheel({ deltaX: 40, deltaY: 1 });
  expect(camera().target.longitude).toBeCloseTo(180);
  expect(sphere).not.toHaveBeenCalled();
});

it('takes only map keys, leaving space and browser shortcuts alone', () => {
  const { key, camera } = setup();
  expect(key('ArrowRight')).toBe(false);
  key('ArrowUp');
  expect(camera().target).toEqual({ latitude: 48, longitude: -160 });
  key('ArrowDown');
  key('ArrowLeft');
  key('+');
  expect(camera().distance).toBeCloseTo(1 + 2 / 1.5);
  key('-');
  expect(camera().distance).toBeCloseTo(3);
  expect(camera().target).toEqual({ longitude: 170, latitude: 18 });
  expect(key(' ')).toBe(true);
  expect(key('=', true)).toBe(true);
});

it('leaves orbit gestures alone and releases a cancelled map drag without picking', () => {
  const { setEnabled, pointer, sphere, key, wheel, pick, move } = setup();
  setEnabled(false);
  expect(pointer('pointerdown')).toBe(true);
  expect(wheel({ deltaY: 5 })).toBe(true);
  expect(key('ArrowUp')).toBe(true);
  setEnabled(true);
  pointer('pointerup');
  expect(sphere).toHaveBeenCalledTimes(3);
  pointer('pointerdown', 0, 0, 1, 2);
  pointer('pointermove', 42);
  pointer('pointerdown');
  pointer('pointercancel');
  pointer('pointerdown');
  pointer('lostpointercapture');
  pointer('pointerdown');
  pointer('pointerup', 42);
  pointer('pointerdown');
  setEnabled(false);
  pointer('pointermove', 42);
  pointer('pointerup');
  expect(pick).not.toHaveBeenCalled();
  expect(move).not.toHaveBeenCalled();
});

it('removes capture listeners and releases any remaining touches on disposal', () => {
  const { release, pointer, dispose, move, sphere, wheel, tap, key } = setup();
  pointer('pointerdown');
  dispose();
  expect(release).toHaveBeenCalledWith(1);
  expect(wheel({ deltaY: 10 })).toBe(true);
  tap(20, 10);
  expect(key('ArrowRight')).toBe(true);
  expect(move).not.toHaveBeenCalled();
  expect(sphere).toHaveBeenCalledTimes(3);
});
