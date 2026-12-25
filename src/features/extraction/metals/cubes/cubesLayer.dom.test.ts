// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import world from '../../../../../public/data/extraction/minerals.json';
import { testHost } from '../../testHost';
import type { Minerals } from '../model';
import type { CubeView, CubeViewOptions } from './cubeView';
import { cubesLayer, type CubesDoor, type CubesInput } from './cubesLayer';

const minerals = world as unknown as Minerals;
const input = (open: boolean, over: Partial<CubesInput> = {}): CubesInput => ({
  minerals,
  metal: 'copper',
  year: 2025,
  open,
  ...over,
});

/** Those made in a test, let go after it: each listens for Escape on the page. */
const layers: { dispose?(): void }[] = [];

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  for (const each of layers.splice(0)) each.dispose?.();
  document.body.replaceChildren();
  document.documentElement.className = '';
});

function layer(over: Partial<Pick<CubesDoor, 'loadView'>> = {}) {
  const globe = testHost(1000, 800);
  const app = document.createElement('div');
  app.id = 'app';
  const hud = document.createElement('div');
  hud.className = 'hud';
  app.append(hud, globe.container);
  document.body.append(app);
  const coverEarth = vi.fn();
  const view = { show: vi.fn(), fit: vi.fn(), dispose: vi.fn() } satisfies CubeView;
  const mountCubeView = vi.fn((_: HTMLElement, options: CubeViewOptions) => {
    options.room();
    return view;
  });
  const door = {
    pick: vi.fn(),
    go: vi.fn(),
    busy: vi.fn(() => false),
    notify: vi.fn(),
    loadView: vi.fn(() => Promise.resolve({ mountCubeView })),
    ...over,
  };
  const made = cubesLayer(door)({
    ...globe.host,
    coverEarth,
  });
  layers.push(made);
  const find = (name: string) => globe.container.querySelector<HTMLElement>(name);
  return {
    made,
    door,
    view,
    mountCubeView,
    coverEarth,
    app,
    hud,
    container: globe.container,
    root: () => find('.cube-view'),
    down: () => find('.is-down'),
    back: () => find('.is-back'),
  };
}

const settled = () => new Promise((done) => setTimeout(done, 0));
const escape = () => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true });
  document.body.dispatchEvent(event);
  return event.defaultPrevented;
};

describe('stepping down to the cubes, and back (#2075)', () => {
  it('offers the way down on the globe, and loads the view only once it is taken', async () => {
    const { made, door, root, down, back, coverEarth, view, mountCubeView } = layer();
    expect([down()?.hidden, back()?.hidden, root()?.hidden]).toEqual([true, true, true]);
    made.update(input(false));
    expect([down()?.hidden, back()?.hidden, root()?.hidden]).toEqual([false, true, true]);
    expect(door.loadView).not.toHaveBeenCalled();
    down()?.click();
    expect(door.go).toHaveBeenLastCalledWith(true);
    made.update(input(true));
    expect([down()?.hidden, back()?.hidden, root()?.hidden]).toEqual([true, false, false]);
    expect(document.activeElement).toBe(back());
    expect(coverEarth).toHaveBeenLastCalledWith(true, 'cubes');
    expect(document.documentElement.classList.contains('is-among-cubes')).toBe(true);
    // Another year before the view has loaded: loaded once, and shown at the latest.
    made.update(input(true, { year: 1990 }));
    await settled();
    expect(door.loadView).toHaveBeenCalledTimes(1);
    expect(mountCubeView.mock.calls[0]?.[1].still).toBe(true);
    expect(view.show).toHaveBeenLastCalledWith('copper', 1990);
    made.update(input(true, { metal: 'gold' }));
    expect(view.show).toHaveBeenLastCalledWith('gold', 2025);
    back()?.click();
    expect(door.go).toHaveBeenLastCalledWith(false);
    made.update(input(false));
    expect(view.dispose).toHaveBeenCalledTimes(1);
    expect(coverEarth).toHaveBeenLastCalledWith(false, 'cubes');
    expect(document.documentElement.classList.contains('is-among-cubes')).toBe(false);
    expect(document.activeElement).toBe(down());
  });

  it('goes back on Escape, unless a card is open to close first', () => {
    const { made, door } = layer();
    made.update(input(false));
    expect(escape()).toBe(false);
    made.update(input(true));
    door.busy.mockReturnValue(true);
    expect(escape()).toBe(false);
    door.busy.mockReturnValue(false);
    expect(escape()).toBe(true);
    expect(door.go).toHaveBeenCalledWith(false);
    made.update(null);
    expect(escape()).toBe(false);
  });

  it('gives the keyboard back to the list’s own way down, where there is a list', () => {
    const { made, container, back } = layer();
    const list = document.createElement('div');
    list.className = 'halo-list';
    const listed = document.createElement('button');
    listed.className = 'halo-door';
    list.append(listed);
    container.append(list);
    made.update(input(true));
    // Opened by a link: the keyboard is left where it was.
    expect(document.activeElement).not.toBe(back());
    made.update(input(false));
    expect(document.activeElement).toBe(listed);
  });

  it('leaves the view unmade if the reader has gone back before it loads', async () => {
    const { made, mountCubeView } = layer();
    made.update(input(true));
    made.update(input(false));
    await settled();
    expect(mountCubeView).not.toHaveBeenCalled();
  });

  it('says so, and goes back to the globe, where the view cannot be had', async () => {
    const loadView = () => Promise.reject(new Error('no WebGL'));
    const { made, door } = layer({ loadView });
    made.update(input(true));
    await settled();
    expect(door.notify).toHaveBeenCalledWith('Could not show the cubes: no WebGL');
    expect(door.go).toHaveBeenCalledWith(false);
  });

  it('tells the view what the panels take: beside a list, or over the cubes on a phone', async () => {
    const { made, mountCubeView, view, app, hud, container, back } = layer();
    const box = (of: HTMLElement | null, rect: readonly [number, number, number, number]) => {
      const [left, top, right, bottom] = rect;
      const full = { left, top, right, bottom, width: right - left, height: bottom - top };
      if (of !== null) of.getBoundingClientRect = () => full as DOMRect;
    };
    app.style.setProperty('--free-top', '200px');
    app.style.setProperty('--free-bottom', '150px');
    box(hud, [10, 10, 400, 200]);
    box(back(), [10, 210, 160, 250]);
    made.update(input(true));
    await settled();
    const room = mountCubeView.mock.calls[0]?.[1].room;
    expect(room?.()).toEqual({
      width: 1000,
      height: 800,
      top: 250,
      bottom: 150,
      left: 0,
      panels: [
        [10, 10, 400, 200],
        [10, 210, 160, 250],
      ],
    });
    const list = document.createElement('div');
    list.className = 'halo-list';
    box(list, [10, 300, 310, 600]);
    container.append(list);
    expect(room?.()).toMatchObject({ top: 200, left: 400 });
    box(hud, [10, 10, 900, 200]);
    expect(room?.()).toMatchObject({ left: 470 });
    // The page says when they change; not once the reader is back on the globe.
    app.style.setProperty('--free-bottom', '300px');
    await settled();
    expect(view.fit).toHaveBeenCalledTimes(1);
    made.update(input(false));
    app.style.setProperty('--free-bottom', '100px');
    await settled();
    expect(view.fit).toHaveBeenCalledTimes(1);
  });

  it('takes everything away when it is let go', async () => {
    const { made, view, container, coverEarth } = layer();
    made.update(input(true));
    await settled();
    made.dispose?.();
    expect(view.dispose).toHaveBeenCalled();
    expect(coverEarth).toHaveBeenLastCalledWith(false, 'cubes');
    expect(container.childElementCount).toBe(0);
    expect(escape()).toBe(false);
  });
});
