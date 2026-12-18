// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { createStore } from '../state/store';
import { defaultViewState, type ViewState } from '../state/viewState';
import { mountEarthProjection } from './mountEarthProjection';

function setup(projection: ViewState['projection']) {
  const store = createStore<ViewState>({ ...defaultViewState(new Date()), projection });
  const change = vi.fn();
  const watch = vi.fn();
  const root = mountEarthProjection(store, { change, watch });
  const slider = root.querySelector('input');
  const map = root.querySelector<HTMLButtonElement>('[aria-label="Map"]');
  if (!slider || !map) throw new Error('Missing controls');
  return { store, change, root, slider, map };
}

it('restores shared links at once and remembers the map when returning to Earth', () => {
  const { store, change, root } = setup('map');
  const earth = store.get();
  expect(change).toHaveBeenCalledWith(1, true);
  expect(root.hidden).toBe(false);
  store.set({ ...earth, focus: 'moon' });
  expect(root.hidden).toBe(true);
  expect(change).toHaveBeenLastCalledWith(0, true);
  store.set(earth);
  expect(change).toHaveBeenLastCalledWith(1, false);
  store.set({ ...earth, camera: { ...earth.camera, distance: 15 } });
  expect(root.hidden).toBe(true);
  expect(store.get().projection).toBe('map');
});

it('keeps intermediate curvature local and settles even when returning to the current side', () => {
  const { store, change, slider, map } = setup('globe');
  expect(change).toHaveBeenLastCalledWith(0, true);
  slider.value = '35';
  slider.dispatchEvent(new Event('input'));
  expect(change).toHaveBeenLastCalledWith(0.35, true);
  const initial = store.get();
  slider.dispatchEvent(new Event('change'));
  expect(change).toHaveBeenLastCalledWith(0, false);
  expect(store.get()).toBe(initial);
  map.click();
  expect(change).toHaveBeenLastCalledWith(1, false);
  expect(store.get().projection).toBe('map');
  change.mockClear();
  store.set({ ...store.get(), ma: 150 });
  expect(change).not.toHaveBeenCalled();
});
