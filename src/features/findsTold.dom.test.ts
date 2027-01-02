// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createStore } from '../state/store';
import { defaultViewState, type ViewState } from '../state/viewState';
import type { Thing } from '../ui/told/things';
import { AT_FIND, mountFinds, rememberedFind, type FindView } from './findsTold';

const card = (title: string) => ({ title, facts: [], links: [] });
const solnhofen: FindView = {
  ma: 150.0412,
  scales: ['all'],
  point: { latitude: 41, longitude: 16 },
};

function page() {
  const store = createStore<ViewState>({
    ...defaultViewState(new Date()),
    ma: 147,
    deepScale: 'all',
    layers: new Set(['feathers'] as const),
  });
  let shown: Thing | null = null;
  const parts = {
    host: window,
    store,
    step: vi.fn(),
    globe: { setCamera: vi.fn() },
    // As the corner does: what another replaces is not told it is gone, what is put away is.
    tell: vi.fn((_: string, thing: Thing | null) => {
      shown = thing;
    }),
    features: [{ id: 'feathers' as const, picks: 'feather' }],
    pick: vi.fn(() => true),
  };
  const finds = mountFinds(parts);
  return {
    ...parts,
    finds,
    shown: () => shown,
    putAway: () => {
      const thing = shown;
      shown = null;
      thing?.away?.();
    },
  };
}

beforeEach(() => {
  history.replaceState(null, '', '/?ma=147');
});

describe('going to a find', () => {
  it('flies near its place at its moment, in one step of the reader’s own', () => {
    const { finds, store, step, globe } = page();
    finds.go(solnhofen);
    const { ma, camera } = store.get();
    expect(ma).toBe(150.041);
    expect(camera).toEqual({ target: solnhofen.point, distance: AT_FIND });
    expect(globe.setCamera).toHaveBeenCalledWith(camera);
    expect(step).toHaveBeenCalledOnce();
    // Already there: nothing moves, and Back has nothing more to undo.
    finds.go(solnhofen);
    expect(step).toHaveBeenCalledOnce();
  });

  it('comes no farther out than the reader was, and makes no step for a link', () => {
    const { finds, store, step } = page();
    store.set((state) => ({ ...state, camera: { ...state.camera, distance: 1.3 } }));
    finds.go(solnhofen, false);
    expect(store.get().camera.distance).toBe(1.3);
    expect(step).not.toHaveBeenCalled();
  });

  it('keeps the camera where the plates have no place, and the span only if it reaches', () => {
    const { finds, store } = page();
    const { camera } = store.get();
    const deepWindow = { oldest: 160, youngest: 140 };
    store.set((state) => ({ ...state, deepWindow }));
    finds.go({ ...solnhofen, point: null });
    expect(store.get()).toMatchObject({ camera, deepWindow, deepScale: 'all' });
    finds.go({ ma: 1000, scales: ['eons'], point: null });
    expect(store.get()).toMatchObject({ ma: 1000, deepWindow: null, deepScale: 'eons' });
  });
});

describe('telling of a find', () => {
  it('remembers it on its entry of history, and forgets it once put away', () => {
    const { finds, shown, putAway, pick } = page();
    finds.tell('feathers:berlin', card('Berlin'));
    expect(shown()).toMatchObject({ key: 'feathers:berlin' });
    expect(finds.told()).toBe('feathers:berlin');
    expect(rememberedFind(history.state)).toEqual({ pick: 'feather:berlin', title: 'Berlin' });
    putAway();
    expect(finds.told()).toBeNull();
    expect(rememberedFind(history.state)).toBeNull();
    expect(pick).toHaveBeenCalledWith('');
  });

  it('gives a second find on the same view an entry of its own, once', () => {
    const { finds } = page();
    finds.tell('feathers:berlin', card('Berlin'));
    const before = history.length;
    finds.wait('feathers:sciurumimus', 'Sciurumimus');
    expect(history.length).toBe(before + 1);
    finds.tell('feathers:sciurumimus', card('Sciurumimus'));
    expect(history.length).toBe(before + 1);
    expect(location.search).toBe('?ma=147');
  });

  it('says a find is on its way, under what leads to it and its name', () => {
    const { finds, shown } = page();
    const reason = document.createElement('p');
    finds.wait('feathers:berlin', 'Could it fly?', [reason]);
    const thing = shown();
    const guide = thing !== null && 'card' in thing ? (thing.card.guide ?? []) : [];
    expect(guide[0]).toBe(reason);
    expect(guide[1]?.dataset['layer']).toBe('feathers');
    expect(guide[1]?.textContent).toBe('Loading evidence…');
    finds.restore({ pick: 'feather:sciurumimus', title: 'Sciurumimus' });
    expect(shown()).toMatchObject({ key: 'feathers:sciurumimus', card: { title: 'Sciurumimus' } });
  });
});

describe('leaving a find', () => {
  it('puts it away, and its entry forgets it', async () => {
    const { finds, shown } = page();
    finds.leave();
    finds.tell('feathers:berlin', card('Berlin'));
    finds.leave();
    await Promise.resolve();
    expect(shown()).toBeNull();
    expect(rememberedFind(history.state)).toBeNull();
  });

  it('keeps the corner, and the entry left, for another told of at once', async () => {
    const { finds, shown, tell } = page();
    finds.tell('feathers:berlin', card('Berlin'));
    finds.leave();
    finds.wait('flight:wings', 'Wings');
    await Promise.resolve();
    expect(tell).not.toHaveBeenCalledWith('find', null);
    expect(shown()).toMatchObject({ key: 'flight:wings' });
    history.back();
    await vi.waitFor(() => {
      expect(rememberedFind(history.state)?.pick).toBe('feather:berlin');
    });
  });
});

it('reads only what an entry of history holds of a find', () => {
  for (const state of [null, 42, {}, { storyFind: false }])
    expect(rememberedFind(state)).toBeNull();
  expect(rememberedFind({ storyFind: 'flight:x' })).toEqual({ pick: 'flight:x', title: '' });
});
