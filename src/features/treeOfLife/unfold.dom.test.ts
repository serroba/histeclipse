// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages, type Place } from '../../data/lineages';
import { geoToVector } from '../../globe/geo';
import type { LayerCapability } from '../../globe/layerCapabilities';
import type { LayerHost } from '../../globe/layerHost';
import { createStore } from '../../state/store';
import { defaultViewState, type FossilFinds, type ViewState } from '../../state/viewState';
import type { EntryGlobe } from './fossilEntry';
import { unfoldTree } from './unfold';

const lines = parseLineages(dinosaurs);
const rex: FossilFinds = { group: 'dinosaurs', pbdb: 38613 };
const montana = { latitude: 53, longitude: -77.8 };

afterEach(() => {
  vi.unstubAllGlobals();
});

function scene(reduce = true) {
  vi.stubGlobal('matchMedia', () => ({ matches: reduce }));
  const root = document.createElement('div');
  const container = document.createElement('div');
  Object.defineProperties(container, { clientWidth: { value: 800 }, clientHeight: { value: 600 } });
  const camera = new PerspectiveCamera(40, 800 / 600, 0.1, 100);
  let afterRender: () => void;
  const render = () => {
    afterRender();
  };
  const setHorizon = vi.fn<(depth: number) => void>(render);
  const host = {
    setHorizon,
    camera,
    container,
    requestRender: render,
    afterRender(draw: () => void) {
      afterRender = draw;
    },
  } as unknown as LayerHost<LayerCapability>;
  function face(target: Place) {
    camera.position.set(...geoToVector(target, 3));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    render();
  }
  const setCamera = vi.fn<EntryGlobe['setCamera']>(({ target }) => {
    face(target);
  });
  const globe: EntryGlobe = {
    addLayer: (make) => make(host),
    setCamera,
    zoomTo: vi.fn(),
  };
  const store = createStore<ViewState>({
    ...defaultViewState(new Date('2026-01-01T00:00:00Z')),
    camera: { target: montana, distance: 3 },
    ma: 69.1,
    finds: rex,
  });
  const hold = vi.fn();
  const slot = document.createElement('div');
  const tree = unfoldTree(root, globe, store, hold, slot);
  face(montana);
  store.subscribe(({ ma, finds }) => {
    if (finds && ma !== null) tree.show(lines, finds, ma, false);
  });
  function button(label: string) {
    const b = root.querySelector<HTMLButtonElement>('button[aria-label="' + label + '"]');
    if (!b) throw new Error('Missing ' + label);
    return b;
  }
  return { slot, root, camera, tree, store, hold, setCamera, setHorizon, face, button, render };
}

it('unfolds the projected bead, follows a different site at the same age, and lands on Escape', () => {
  const { root, tree, button, hold, setCamera, setHorizon, store } = scene();
  tree.show(lines, rex, 69.1, false);
  const pin = button('Unfold Tyrannosaurus');
  expect(parseFloat(pin.style.left)).toBeCloseTo(400);
  expect(parseFloat(pin.style.top)).toBeCloseTo(300);
  expect(button('Follow Carnotaurus').hidden).toBe(true);
  pin.click();
  expect(hold).toHaveBeenCalledOnce();
  expect(setHorizon).toHaveBeenCalledWith(1);
  expect(root.classList.contains('is-raised')).toBe(true);
  expect(root.textContent).toContain('Cretaceous · 69.1 Ma');
  expect(root.textContent).toContain('Averostra');
  expect(root.textContent).toContain('53 finds');
  expect(button('Follow Carnotaurus').hidden).toBe(false);
  button('Follow Carnotaurus').click();
  expect(store.get()).toMatchObject({
    ma: 69.1,
    finds: { group: 'dinosaurs', pbdb: 54533, site: 0 },
  });
  expect(setCamera).toHaveBeenLastCalledWith(
    { target: { latitude: -45.2, longitude: -56.3 }, distance: 3 },
    'instant',
  );
  expect(root.textContent).toContain('1 find · 72.5–67.5 Ma');
  expect(root.querySelector<HTMLButtonElement>('.unfold-next')?.hidden).toBe(true);
  expect(button('Land at Carnotaurus').hidden).toBe(false);
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  expect(root.dataset['depth']).toBe('1.000');
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(root.dataset['depth']).toBe('0.000');
  const keyboard = vi.fn();
  window.addEventListener('keydown', keyboard, { once: true });
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(keyboard).toHaveBeenCalledOnce();
  expect(button('Unfold Carnotaurus').hidden).toBe(false);
  expect(setHorizon).toHaveBeenLastCalledWith(0);
  tree.clear();
});

it('cycles only the current interval’s sites, wraps, and recentres at the current zoom', () => {
  const { root, tree, store, setCamera, face } = scene(false);
  tree.show(lines, { ...rex, site: 6 }, 69.1, false);
  const next = root.querySelector<HTMLButtonElement>('.unfold-next');
  if (!next) throw new Error('Missing site switch');
  expect(next.textContent).toContain('Site 5 of 5');
  next.click();
  expect(store.get().finds).toEqual({ ...rex, site: 2 });
  expect(next.textContent).toContain('Site 1 of 5');
  next.click();
  expect(store.get().finds).toEqual({ ...rex, site: 3 });
  face({ latitude: 0, longitude: 0 });
  root.querySelector<HTMLButtonElement>('.unfold-place')?.click();
  expect(setCamera).toHaveBeenCalledTimes(3);
  expect(setCamera).toHaveBeenLastCalledWith(
    { target: { latitude: 48.7, longitude: -80.9 }, distance: 3 },
    'glide',
  );
  tree.clear();
});

it('offers only real finds, preserves the options within a bin and refreshes across bins', () => {
  const { root, tree, store, setCamera, button } = scene();
  tree.show(lines, rex, 69.1, true);
  const select = root.querySelector('select');
  if (!select) throw new Error('Missing genus selector');
  expect(select.options).toHaveLength(1);
  select.dispatchEvent(new Event('focus'));
  const first = select.firstElementChild;
  select.dispatchEvent(new PointerEvent('pointerdown'));
  const oldTip = button('Follow Carnotaurus');
  const choose = (text: string) => {
    const option = Array.from(select.options).find((o) => o.textContent === text);
    if (!option) throw new Error('Missing option ' + text);
    select.value = option.value;
    select.dispatchEvent(new Event('change'));
  };
  expect(select.textContent).not.toContain('Diplodocus');
  choose('Tarbosaurus');
  expect(store.get().finds).toMatchObject({ pbdb: 53224 });
  expect(select.firstElementChild).toBe(first);
  expect(root.textContent).toContain('41.0° N  89.1° E');
  expect(setCamera).toHaveBeenLastCalledWith(
    { target: { latitude: 41, longitude: 89.1 }, distance: 3 },
    'instant',
  );
  choose('Tyrannosaurus');
  expect(button('Follow Carnotaurus').hidden).toBe(false);
  store.set((s) => ({ ...s, ma: 80 }));
  expect(select.firstElementChild).not.toBe(first);
  expect(select.options).toHaveLength(1);
  select.dispatchEvent(new PointerEvent('pointerdown'));
  expect(select.textContent).toContain('Albertosaurus');
  expect(select.textContent).not.toContain('Carnotaurus');
  expect(root.textContent).toContain('44.8° N  80.4° W');
  expect(root.textContent).toContain('82.5–77.5 Ma');
  // Pending input from the previous bin must not move the camera to an older find.
  const at80 = store.get();
  oldTip.click();
  select.selectedIndex = -1;
  select.dispatchEvent(new Event('change'));
  expect(store.get()).toBe(at80);
  tree.clear();
});

it('defers the picker during a scrub, then offers the latest interval on a partial pull', () => {
  const { root, tree, button, store } = scene();
  tree.show(lines, rex, 69.1, true);
  const select = root.querySelector('.unfold-heading select');
  if (!select) throw new Error('Missing genus selector');
  store.set((s) => ({ ...s, ma: 75 }));
  store.set((s) => ({ ...s, ma: 80 }));
  expect(select.textContent).toBe('Tyrannosaurus');
  const bead = button('Land at Tyrannosaurus');
  vi.spyOn(bead, 'setPointerCapture').mockImplementation(() => undefined);
  const drag = (event: string, clientY: number) =>
    bead.dispatchEvent(
      new PointerEvent(event, { pointerId: 1, isPrimary: true, clientY, bubbles: true }),
    );
  const y = 200 + 0.4 * Math.max(92, window.innerHeight * 0.23);
  drag('pointerdown', 200);
  drag('pointermove', y);
  expect(select.textContent).toBe('Tyrannosaurus');
  drag('lostpointercapture', y);
  expect(select.textContent).toContain('Albertosaurus');
  expect(select.textContent).not.toContain('Carnotaurus');
  expect(root.querySelector('.unfold-heading strong')?.textContent).toContain('80 Ma');
  tree.clear();
});

it('hides the resting bead off screen or behind Earth, but keeps an open tree without a false tether', () => {
  const { tree, root, button, face, camera, render } = scene();
  tree.show(lines, rex, 69.1, false);
  const pin = button('Unfold Tyrannosaurus');
  camera.setViewOffset(800, 600, 600, 0, 800, 600);
  render();
  expect(pin.hidden).toBe(true);
  camera.clearViewOffset();
  face({ latitude: -53, longitude: 102.2 });
  expect(pin.hidden).toBe(true);
  expect(root.querySelector('.fossil-thread')).toBeNull();
  tree.show(lines, rex, 69.1, true);
  expect(root.querySelector('.fossil-thread')).not.toBeNull();
  face({ latitude: -53, longitude: 102.2 });
  expect(root.querySelector('.fossil-thread')).toBeNull();
  expect(pin.hidden).toBe(false);
  tree.clear();
});

it('keeps the tree over a gap with no false site, and clears it on landing', () => {
  const { root, tree, store, setHorizon, render, setCamera } = scene();
  tree.show(lines, { ...rex, pbdb: -1 }, 69.1, true);
  expect(root.hidden).toBe(true);
  tree.show(lines, rex, 69.1, true);
  expect(root.hidden).toBe(false);
  store.set((s) => ({ ...s, ma: 100 }));
  expect(root.hidden).toBe(false);
  expect(root.querySelector('.unfold-sites')?.hasAttribute('hidden')).toBe(true);
  expect(root.querySelector('.sky-gap')?.textContent).toContain('No mapped Tyrannosaurus');
  expect(setHorizon).toHaveBeenLastCalledWith(1);
  root.querySelector<HTMLButtonElement>('.unfold-next')?.click();
  expect(store.get().finds).toEqual(rex);
  root.querySelector<HTMLButtonElement>('.sky-gap button')?.click();
  expect(store.get().ma).toBe(69.1);
  expect(setCamera).toHaveBeenLastCalledWith({ target: montana, distance: 3 }, 'instant');
  store.set((s) => ({ ...s, ma: 100 }));
  root.querySelector<HTMLButtonElement>('.unfold-planet')?.click();
  expect(root.hidden).toBe(true);
  expect(setHorizon).toHaveBeenLastCalledWith(0);
  expect(store.get().ma).toBe(100);
  tree.show(lines, rex, 100, false);
  expect(root.hidden).toBe(true);
  tree.clear();
  render();
  expect(root.hidden).toBe(true);
});

it('frames the entire globe without retargeting it and resumes the time tree from partway', () => {
  const { root, tree, store, setCamera, button } = scene();
  tree.show(lines, rex, 69.1, true);
  const scope = root.querySelector<HTMLButtonElement>('.sky-scope');
  const title = root.querySelector('.depth-caption strong');
  expect(title?.textContent).toBe('Dinosauria');
  scope?.click();
  expect(title?.textContent).toBe('Tyrannosauridae');
  scope?.click();
  expect(title?.textContent).toBe('Dinosauria');
  const other = { latitude: 28, longitude: -3 };
  store.set((s) => ({ ...s, camera: { target: other, distance: 1.22 } }));
  root.querySelector<HTMLButtonElement>('.unfold-planet')?.click();
  expect(setCamera.mock.calls.at(-1)?.[0].target).toEqual(other);
  expect(setCamera.mock.calls.at(-1)?.[0].distance).toBeCloseTo(3.15, 2);
  expect(root.dataset['depth']).toBe('0.000');
  expect(root.querySelector('.fossil-sky')?.hasAttribute('hidden')).toBe(true);
  const bead = button('Unfold Tyrannosaurus');
  vi.spyOn(bead, 'setPointerCapture').mockImplementation(() => undefined);
  bead.dispatchEvent(
    new PointerEvent('pointerdown', { pointerId: 1, isPrimary: true, clientY: 200 }),
  );
  bead.dispatchEvent(
    new PointerEvent('pointermove', { pointerId: 1, isPrimary: true, clientY: 160 }),
  );
  root.querySelector<HTMLButtonElement>('.unfold-rise')?.click();
  expect(root.dataset['depth']).toBe('1.000');
  tree.clear();
});

it('handles a lone genus with no neighbouring finds', () => {
  const { root, tree } = scene();
  const solo = lines.nodes.find((n) => n.name === 'Emausaurus');
  if (!solo) throw new Error('Missing Emausaurus');
  tree.show(lines, { ...rex, pbdb: solo.pbdb }, 185, true);
  expect(root.querySelectorAll('.unfold-bead')).toHaveLength(1);
  expect(root.textContent).toContain('Jurassic');
  expect(root.querySelector('.fossil-diagram text')?.textContent).toBe('Dinosauria');
  tree.clear();
});

it('keeps a partial drag on its projected path and reverses without a jump', () => {
  const { root, tree, button } = scene(false);
  tree.show(lines, rex, 69.1, false);
  const bead = button('Unfold Tyrannosaurus');
  vi.spyOn(bead, 'setPointerCapture').mockImplementation(() => undefined);
  const drag = (event: string, y: number) =>
    bead.dispatchEvent(new PointerEvent(event, { pointerId: 1, isPrimary: true, clientY: y }));
  drag('pointerdown', 200);
  const range = Math.max(92, window.innerHeight * 0.23);
  drag('pointermove', 200 - 0.15 * range);
  const initial = bead.style.top;
  expect(button('Follow Carnotaurus').hidden).toBe(true);
  drag('pointermove', 200 - 0.42 * range);
  expect(button('Follow Carnotaurus').disabled).toBe(true);
  drag('pointermove', 200 - 0.15 * range);
  expect(bead.style.top).toBe(initial);
  drag('pointermove', 200);
  expect(root.classList.contains('in-flight')).toBe(false);
  expect(bead.style.top).toBe('300px');
  tree.clear();
});

it('keeps the globe clock running across a gap and follows dated 3D beads independently of the horizon', () => {
  const { root, tree, store, setCamera } = scene();
  tree.show(lines, rex, 69.1, true);
  const clock = root.querySelector<HTMLInputElement>('.sky-clock input');
  const pick = root.querySelector<HTMLSelectElement>('.depth-foot select');
  if (!clock || !pick) throw new Error('Missing 3D controls');
  clock.value = '-150';
  clock.dispatchEvent(new Event('input'));
  expect(store.get().ma).toBe(150);
  expect(root.querySelector('.sky-when')?.textContent).toContain('Jurassic');
  expect(root.querySelector('.unfold-sites')?.hasAttribute('hidden')).toBe(true);
  const before = store.get();
  clock.dispatchEvent(new Event('input'));
  expect(store.get()).toBe(before);
  root.querySelector<HTMLButtonElement>('.depth-foot button[data-bin="70"]')?.click();
  expect(store.get().ma).toBe(70);
  expect(setCamera).toHaveBeenLastCalledWith({ target: montana, distance: 3 }, 'instant');
  const group = lines.nodes.find((n) => n.name === 'Tyrannosauridae');
  if (!group) throw new Error('Missing group');
  store.set((s) => ({ ...s, finds: { ...rex, pbdb: group.pbdb } }));
  expect(root.querySelector('.sky-gap')?.textContent).toContain('Select a genus');
  expect(root.querySelector('.sky-gap button')?.hasAttribute('hidden')).toBe(true);
  const scope = root.querySelector<HTMLButtonElement>('.sky-scope');
  scope?.click();
  expect(root.querySelector('.depth-caption strong')?.textContent).toBe('Tyrannosauridae');
  const rexOption = Array.from(pick.options).find((o) => o.textContent === 'Tyrannosaurus');
  if (!rexOption) throw new Error('Genus not represented in the selection');
  pick.value = rexOption.value;
  pick.dispatchEvent(new Event('change'));
  expect(store.get().finds).toEqual(rex);
  expect(root.querySelector('.unfold-sites')?.hasAttribute('hidden')).toBe(false);
  tree.clear();
  const prior = store.get();
  pick.dispatchEvent(new Event('change'));
  expect(store.get()).toBe(prior);
});

it('opens the same tree from Earth and returns to the last mapped site and exact age', () => {
  const { slot, root, tree, store, setCamera } = scene();
  const finds = { ...rex, site: 3 };
  store.set((s) => ({ ...s, finds }));
  expect(slot.textContent).toContain('Tyrannosaurus');
  const open = slot.querySelector<HTMLButtonElement>('.focus-tree');
  open?.click();
  expect(root.dataset['depth']).toBe('1.000');
  store.set((s) => ({ ...s, ma: 100 }));
  root.querySelector<HTMLButtonElement>('.unfold-planet')?.click();
  expect(slot.textContent).toContain('No mapped finds');
  expect(root.hidden).toBe(true);
  open?.click();
  expect(root.hidden).toBe(false);
  expect(root.querySelector('.sky-gap')?.textContent).toContain('Return to 69.1 Ma');
  root.querySelector<HTMLButtonElement>('.unfold-planet')?.click();
  slot.querySelector<HTMLButtonElement>('.focus-return')?.click();
  expect(store.get()).toMatchObject({ ma: 69.1, finds });
  expect(setCamera).toHaveBeenLastCalledWith(
    { target: { latitude: 48.7, longitude: -80.9 }, distance: 3 },
    'instant',
  );
  slot.querySelector<HTMLButtonElement>('.focus-clear')?.click();
  expect(store.get().finds).toBeNull();
  tree.clear();
  expect(slot.firstElementChild?.hasAttribute('hidden')).toBe(true);
});
it('offers the nearest real find for a fresh link outside the fossil record', () => {
  const { slot, tree, store } = scene();
  tree.show(lines, rex, 150, false);
  expect(slot.textContent).toContain('Visit 80 Ma');
  slot.querySelector<HTMLButtonElement>('.focus-return')?.click();
  expect(store.get().ma).toBe(80);
  tree.clear();
});
