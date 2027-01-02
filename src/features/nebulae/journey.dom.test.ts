// @vitest-environment happy-dom
import { PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { travel } from './focus';
import { centred, journey, type Approach } from './journey';

let frames: FrameRequestCallback[] = [];
let now = 0;

beforeEach(() => {
  frames = [];
  now = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => {
    frames.push(f);
    return frames.length;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** Run animation frames until none is asked for, `step` ms apart. */
function play(step = 50) {
  for (let i = 0; i < 200 && frames.length; i++) {
    const next = frames.splice(0);
    now += step;
    for (const f of next) f(now);
  }
}

function reduced(matches: boolean) {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches } as MediaQueryList);
}

function setup(farthest = true) {
  reduced(false);
  const dialog = document.createElement('dialog');
  const field = document.createElement('div');
  dialog.append(field);
  document.body.append(dialog);
  dialog.showModal();
  const way = { at: vi.fn(), end: vi.fn() };
  const view: Approach = { at: vi.fn(), farthest: () => farthest };
  const trip = journey(dialog, way, () => view);
  const wheel = (deltaY: number, deltaMode = 0) => {
    const event = new WheelEvent('wheel', { deltaY, deltaMode, bubbles: true, cancelable: true });
    field.dispatchEvent(event);
    return event;
  };
  const progress = () => Number(way.at.mock.calls.at(-1)?.[0] ?? 1);
  return { dialog, field, way, view, trip, wheel, progress };
}

it('keeps flying halfway to a tapped nebula feature and stops on arrival (#2520)', () => {
  reduced(false);
  const camera = new PerspectiveCamera();
  camera.position.z = 3;
  const controls = new OrbitControls(camera);
  now = 100;
  travel(camera, controls).focus(new Vector3(2, 0, 0));

  now += 325;
  frames.shift()?.(now);
  expect(controls.target.x).toBeCloseTo(1);
  expect(camera.position.z).toBeCloseTo(2);
  expect(frames).toHaveLength(1);

  now += 325;
  frames.shift()?.(now);
  expect(controls.target.x).toBeCloseTo(2);
  expect(camera.position.z).toBeCloseTo(1);
  expect(frames).toHaveLength(0);
});

describe('the way into a nebula and back as one zoom (#1919)', () => {
  it('flies in from the marker once the model is ready, then the stage is simply open', async () => {
    const { dialog, way, view, trip, progress } = setup();
    trip.arrive(Promise.resolve());
    expect(way.at).toHaveBeenLastCalledWith(0);
    expect(dialog.classList.contains('neb-passage')).toBe(true);
    expect(dialog.classList.contains('neb-flying')).toBe(true);
    await Promise.resolve();
    play();
    expect(progress()).toBe(1);
    expect(view.at).toHaveBeenLastCalledWith(1);
    expect(dialog.className).not.toMatch(/neb-(passage|flying)/);
  });

  it('opens at once when the model fails, and with reduced motion never flies', async () => {
    const { way, trip } = setup();
    trip.arrive(Promise.reject(new Error('no WebGL')));
    await Promise.resolve();
    await Promise.resolve();
    expect(way.at).toHaveBeenLastCalledWith(1);
    const still = setup();
    reduced(true);
    still.trip.arrive(Promise.resolve());
    expect(still.way.at).not.toHaveBeenCalled();
  });

  it('leaves the orbit to the 3D view until it is at its farthest', () => {
    const { wheel, way } = setup(false);
    expect(wheel(100).defaultPrevented).toBe(false);
    expect(way.at).not.toHaveBeenCalled();
  });

  it('scrolls out past the farthest orbit along the way, and back in when let go early', () => {
    const { dialog, wheel, progress, view } = setup();
    // Zooming in while inside is the orbit's.
    expect(wheel(-100).defaultPrevented).toBe(false);
    expect(wheel(100).defaultPrevented).toBe(true);
    expect(progress()).toBeCloseTo(0.88);
    expect(dialog.classList.contains('neb-passage')).toBe(true);
    // Lines rather than pixels count as much as a mouse notch.
    wheel(3, 1);
    expect(progress()).toBeCloseTo(0.8224);
    vi.advanceTimersByTime(500);
    play();
    expect(progress()).toBe(1);
    expect(view.at).toHaveBeenLastCalledWith(1);
    expect(dialog.open).toBe(true);
  });

  it('carries on out to the map when let go past the turn, and closes there', () => {
    const { dialog, wheel, way } = setup();
    wheel(400);
    vi.advanceTimersByTime(500);
    play();
    expect(dialog.open).toBe(false);
    expect(way.end).toHaveBeenCalledOnce();
  });

  it('closes as soon as a long scroll reaches the map', () => {
    const { dialog, wheel } = setup();
    wheel(5000);
    expect(dialog.open).toBe(false);
  });

  it('takes over from a settling flight, so slow notches one at a time still leave', () => {
    const { dialog, wheel, progress } = setup();
    for (let notch = 0; notch < 12 && dialog.open; notch++) {
      wheel(100);
      // A pause long enough to start settling back in, and a few frames of it.
      vi.advanceTimersByTime(500);
      for (let f = 0; f < 3; f++) {
        const next = frames.splice(0);
        now += 16;
        for (const run of next) run(now);
      }
    }
    play();
    expect(progress()).toBe(0);
    expect(dialog.open).toBe(false);
  });

  it('ignores scrolling while flying', () => {
    const { wheel, trip, way } = setup();
    trip.leave();
    const calls = way.at.mock.calls.length;
    expect(wheel(-100).defaultPrevented).toBe(true);
    expect(way.at.mock.calls.length).toBe(calls);
  });

  it('pinches out past the farthest orbit along the way', () => {
    const { field, progress } = setup();
    const touch = (type: string, pointerId: number, clientX: number) =>
      field.dispatchEvent(
        new PointerEvent(type, {
          pointerId,
          clientX,
          clientY: 0,
          pointerType: 'touch',
          bubbles: true,
        }),
      );
    touch('pointerdown', 1, 0);
    touch('pointerdown', 2, 200);
    // A mouse moving is not a finger.
    field.dispatchEvent(new PointerEvent('pointermove', { pointerId: 9, bubbles: true }));
    touch('pointermove', 2, 100);
    expect(progress()).toBeCloseTo(1 - Math.log(2) * 1.1);
    touch('pointerup', 2, 100);
    touch('pointermove', 1, 10);
    touch('pointercancel', 1, 10);
  });

  it('flies back out on Escape, or closes at once with reduced motion', () => {
    const { dialog } = setup();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(dialog.open).toBe(true);
    play();
    expect(dialog.open).toBe(false);
    const still = setup();
    reduced(true);
    still.dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(still.dialog.open).toBe(false);
  });

  it('closes on Escape while what it flies to is still loading', () => {
    const { dialog, trip } = setup();
    trip.arrive(new Promise(() => undefined));
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(dialog.open).toBe(false);
  });
});

describe('the way out of the middle of the stage, from Explore', () => {
  it('closes at once when left while what it flies to is still loading, which then opens nothing', async () => {
    const { dialog, trip, way } = setup();
    let loaded: () => void = () => undefined;
    trip.arrive(
      new Promise((resolve) => {
        loaded = resolve;
      }),
    );
    trip.leave();
    expect(dialog.open).toBe(false);
    loaded();
    await Promise.resolve();
    await Promise.resolve();
    play();
    expect(way.at).toHaveBeenCalledExactlyOnceWith(0);
  });

  it('grows the stage from the centre and leaves it whole at either end', () => {
    const dialog = document.createElement('dialog');
    const field = document.createElement('div');
    const way = centred(dialog, field);
    way.at(0.5);
    expect(field.style.transform).toMatch(/^scale\(0\.\d+\)$/);
    expect(dialog.style.getPropertyValue('--neb-ui')).toBe('0');
    way.at(1);
    expect(field.style.transform).toBe('');
    way.at(0.2);
    way.end();
    expect(field.style.transform).toBe('');
  });
});
