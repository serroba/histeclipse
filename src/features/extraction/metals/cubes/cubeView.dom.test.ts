// @vitest-environment happy-dom
import type { Scene } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import world from '../../../../../public/data/extraction/minerals.json';
import type { Minerals } from '../model';
import { mountCubeView, type CubeRenderer } from './cubeView';
import type { Room } from './stand';

const minerals = world as unknown as Minerals;

let frames: ((now: number) => void)[] = [];
let resized: () => void = () => undefined;
const unobserved = vi.fn();
let now = 0;

beforeEach(() => {
  frames = [];
  now = 0;
  vi.stubGlobal('requestAnimationFrame', (draw: (now: number) => void) => frames.push(draw));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(told: () => void) {
        resized = told;
      }
      observe = vi.fn();
      disconnect = unobserved;
    },
  );
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(14);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function mounted(over: Partial<Room> = {}, still = true) {
  const root = document.createElement('div');
  const canvas = document.createElement('canvas');
  let room: Room = { width: 1000, height: 800, top: 0, bottom: 0, left: 0, panels: [], ...over };
  for (const each of [root, canvas]) {
    Object.defineProperty(each, 'clientWidth', { value: 1000 });
    Object.defineProperty(each, 'clientHeight', { value: 800 });
  }
  const renderer = {
    domElement: canvas,
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    // As WebGL's does, it places everything before drawing it.
    render: vi.fn((scene: Scene) => {
      scene.updateMatrixWorld();
    }),
    dispose: vi.fn(),
    forceContextLoss: vi.fn(),
  } satisfies CubeRenderer;
  const pick = vi.fn();
  const view = mountCubeView(root, {
    minerals,
    room: () => room,
    pick,
    still,
    renderer: () => renderer,
  });
  /** Every frame asked for, until none is; how many there were. */
  const settle = (): number => {
    let drawn = 0;
    while (frames.length > 0 && drawn < 200) {
      const asked = frames;
      frames = [];
      now += 16;
      for (const draw of asked) draw(now);
      drawn += 1;
    }
    return drawn;
  };
  const names = () =>
    [...root.querySelectorAll<HTMLElement>('.extraction-name')]
      .filter((name) => name.hidden === false)
      .map((name) => name.textContent);
  const tap = (x: number, y: number, moved = 0) => {
    const at = (offsetX: number) => ({ offsetX, offsetY: y });
    canvas.dispatchEvent(Object.assign(new Event('pointerdown'), at(x)));
    canvas.dispatchEvent(Object.assign(new Event('click'), at(x + moved)));
  };
  return {
    root,
    canvas,
    renderer,
    pick,
    view,
    settle,
    names,
    tap,
    setRoom: (next: Partial<Room>): void => {
      room = { ...room, ...next };
    },
  };
}

describe('the view of the cubes (#2075)', () => {
  it('draws only when something changed, and names the picked cube', () => {
    const { view, renderer, settle, names, canvas, root } = mounted();
    expect(root.contains(canvas)).toBe(true);
    expect(canvas.getAttribute('aria-label')).toContain('Arrow keys');
    view.show('copper', 2025);
    expect(settle()).toBeLessThan(5);
    expect(renderer.render).toHaveBeenCalled();
    expect(names()[0]).toBe('Copper: 460 m a side\nall mined 1900–2025');
    expect(names()).toContain('by 1975');
    // The same again asks for nothing; another year is drawn, from where the camera is.
    view.show('copper', 2025);
    expect(frames).toEqual([]);
    view.show('copper', 1960);
    expect(settle()).toBeGreaterThan(0);
    expect(names()[0]).toContain('all mined 1900–1960');
    expect(names()).not.toContain('by 1975');
  });

  it('goes on drawing for as long as the way down takes, then rests', () => {
    const { view, settle, renderer } = mounted({}, false);
    view.show('copper', 2025);
    // 1.6 seconds at a frame each 16 milliseconds, and the few that settle it.
    const drawn = settle();
    expect(drawn).toBeGreaterThan(95);
    expect(drawn).toBeLessThanOrEqual(105);
    expect(settle()).toBe(0);
    view.dispose();
    expect(renderer.dispose).toHaveBeenCalled();
  });

  it('picks the cube tapped, and not on a drag, on the plain or on the one it is at', () => {
    const { view, settle, tap, pick } = mounted();
    view.show('copper', 2025);
    settle();
    tap(500, 400);
    expect(pick).not.toHaveBeenCalled();
    tap(990, 200, 40);
    expect(pick).not.toHaveBeenCalled();
    tap(990, 790);
    expect(pick).not.toHaveBeenCalled();
    // The aluminium stands to copper's right, behind it.
    tap(990, 300);
    expect(pick).toHaveBeenCalledWith('aluminium');
  });

  it('follows the size of the page, blank for no frame, and keeps names off the panels', () => {
    const { view, renderer, settle, names, setRoom } = mounted();
    view.show('copper', 2025);
    settle();
    expect(renderer.setSize).toHaveBeenCalledTimes(1);
    const drawn = renderer.render.mock.calls.length;
    setRoom({ width: 900 });
    resized();
    expect(renderer.setSize).toHaveBeenLastCalledWith(900, 800, true);
    expect(renderer.render.mock.calls.length).toBe(drawn + 1);
    setRoom({ panels: [[0, 0, 1000, 800]] });
    view.fit();
    settle();
    expect(names()).toEqual([]);
    // No size yet, as before the page is laid out: nothing to fit.
    setRoom({ width: 0 });
    resized();
    expect(renderer.setSize).toHaveBeenCalledTimes(2);
  });

  it('draws again when the graphics card is given back, and lets go of it in the end', () => {
    const { view, renderer, settle, canvas, root } = mounted();
    view.show('gold', 2025);
    settle();
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(settle()).toBeGreaterThan(0);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    view.dispose();
    expect(frames).toEqual([]);
    expect(unobserved).toHaveBeenCalled();
    expect(renderer.dispose).toHaveBeenCalled();
    expect(renderer.forceContextLoss).toHaveBeenCalled();
    expect(root.childElementCount).toBe(0);
  });
});
