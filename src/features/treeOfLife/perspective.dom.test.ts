// @vitest-environment happy-dom
import { it, expect, vi } from 'vitest';
import { createStore } from '../../state/store';
import { defaultViewState } from '../../state/viewState';
import { earthLife } from './perspective';
import { crossPerspective } from './perspectiveMotion';
import { paintSphere } from './globeSurface';

function setup() {
  const store = createStore(defaultViewState(new Date()));
  const goToDeepTime = vi.fn(),
    zoom = vi.fn();
  const view = earthLife({ store, goToDeepTime }, zoom);
  const life = view.root.querySelector<HTMLButtonElement>('button:last-child');
  if (!life) throw new Error('Life perspective unavailable');
  return { store, view, life, goToDeepTime, zoom };
}
it('keeps group browsing separate from a selected fossil’s family tree', () => {
  const store = createStore(defaultViewState(new Date()));
  const finds = { group: 'dinosaurs', pbdb: 119300, site: 0 } as const;
  store.set((state) => ({ ...state, ma: 122.5, finds }));
  const slot = document.createElement('div');
  const view = earthLife({ store, goToDeepTime: vi.fn() }, undefined, slot);
  expect(view.root.contains(slot)).toBe(true);
  view.root.querySelector<HTMLButtonElement>('.focus-browse')?.click();
  expect(store.get().lineages).toMatchObject({
    group: finds.group,
    pick: finds.pbdb,
    site: 0,
    at: 122.5,
  });
});

it('keeps the site, tree type and target while switching perspective', () => {
  const { store, view, life, goToDeepTime, zoom } = setup();
  const original = store.get();
  view.render(original);
  expect(view.root.hidden).toBe(true);
  life.click();
  expect(view.enter()).toBeUndefined();
  view.render({ ...original, ma: 688 });
  expect(view.root.hidden).toBe(true);
  view.render({ ...original, ma: 70, deepScale: 'ice' });
  expect(view.root.hidden).toBe(true);
  view.render({ ...original, ma: 70, deepScale: 'all' });
  expect(view.root.hidden).toBe(false);
  const branch = { group: 'dinosaurs', pick: 38613, site: 0, depth: true, at: 70.5 } as const;
  view.render({ ...original, lineages: branch });
  store.set((s) => ({ ...s, ma: 688 }));
  view.render(store.get());
  expect(view.root.hasAttribute('data-return-age')).toBe(true);
  expect(life.textContent).toBe('Life · 70.5 Ma');
  life.click();
  expect(store.get().lineages?.at).toBe(70.5);
  view.earth(branch, { latitude: 75, longitude: 161, zoom: 2 });
  expect(zoom).toHaveBeenCalledOnce();
  expect(goToDeepTime).toHaveBeenCalledWith(70.5, 'fossils', { latitude: 75, longitude: 161 });
  expect(store.get().finds).toEqual({ group: 'dinosaurs', pbdb: 38613, site: 0 });
  store.set((s) => ({
    ...s,
    ma: 70.5,
    camera: { distance: 3, target: { latitude: 75, longitude: 161 } },
  }));
  life.click();
  expect(store.get().lineages).toEqual({ ...branch, globe: true });
  expect(view.enter()).toMatchObject({ latitude: 75, longitude: 161 });
  expect(view.enter()).toBeUndefined();
  view.earth({ group: 'mammals', pick: null, at: 20 }, undefined);
  expect(store.get().finds).toBeNull();
  view.earth({ group: 'mammals', pick: null }, undefined);
  expect(goToDeepTime).toHaveBeenCalledTimes(2);
});
it.each([
  [500, 'trilobites'],
  [150, 'dinosaurs'],
  [45, 'mammals'],
] as const)('starts in a matching group at %s Ma', (ma, group) => {
  const { view, life, store } = setup();
  store.set((s) => ({ ...s, ma }));
  life.click();
  expect(store.get().lineages).toEqual({ group, pick: null, at: ma, globe: true });
  view.earth({ group, pick: null, at: ma }, { latitude: 0, longitude: 0, zoom: 1 });
  life.click();
  expect(store.get().lineages?.group).toBe(group);
});
it('resolves the transition when the destination is ready and releases the shared name', async () => {
  const change = vi.fn();
  let finished = Promise.resolve();
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: () => Promise<void>) => {
      finished = update();
      return { finished };
    },
  });
  const sheet = document.createElement('div');
  sheet.className = 'lineages-sheet';
  sheet.innerHTML = '<canvas class="lineages-map is-globe" data-terrain-ma="70"></canvas>';
  try {
    crossPerspective(true, () => {
      document.body.append(sheet);
      change();
    });
    await finished;
    crossPerspective(false, () => {
      sheet.remove();
      change();
    });
    await finished;
    expect(change).toHaveBeenCalledTimes(2);
    expect(document.documentElement.classList.contains('changing-perspective')).toBe(false);
  } finally {
    Reflect.deleteProperty(document, 'startViewTransition');
    sheet.remove();
  }
});
it('uses the same polar orientation for terrain as the marker projection', () => {
  const pixels = (width: number, height: number) =>
    ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) as ImageData;
  const source = pixels(360, 181);
  const output = pixels(11, 11);
  const input = new Uint32Array(source.data.buffer);
  input[15 * 360 + 350] = 42;
  paintSphere(source, output, { width: 11, height: 11, centre: 170, pitch: 75, radius: 5 });
  const out = new Uint32Array(output.data.buffer);
  expect(out[60]).toBe(42);
  expect(out[0]).toBe(0);
});
