import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../state/store';
import { defaultViewState, type ViewState } from '../state/viewState';
import { viewOpener } from './open';

describe('opening an anchor', () => {
  it('Given a reader today, When an anchor opens, Then playing stops, a step is made, and the view is the anchor’s', () => {
    const store = createStore<ViewState>(defaultViewState(new Date('2026-11-15T00:00:00Z')));
    const calls: string[] = [];
    const step = vi.fn(() => calls.push('step'));
    const stopPlay = vi.fn(() => calls.push('stop'));
    store.subscribe(() => calls.push('set'));
    viewOpener({
      store,
      deepTime: { stopPlay },
      sync: () => ({ step }),
      globe: { setCamera: vi.fn() },
    }).anchor({
      body: 'earth',
      view: 'ma=100&explore=x1',
    });
    expect(calls).toEqual(['stop', 'step', 'set']);
    expect(store.get().ma).toBe(100);
    expect(store.get().explore).toBe('x1');
  });

  it('Given a reader looking elsewhere, When an anchor names a camera, Then the globe glides there (#942)', () => {
    const store = createStore<ViewState>(defaultViewState(new Date('2026-11-15T00:00:00Z')));
    const setCamera = vi.fn();
    viewOpener({
      store,
      deepTime: { stopPlay: vi.fn() },
      sync: () => ({ step: vi.fn() }),
      globe: { setCamera },
    }).anchor({
      body: 'earth',
      view: 'cam=37.9715,23.7257,3.00&sel=solar:-0430-08-03',
    });
    expect(setCamera).toHaveBeenCalledWith({
      target: { latitude: 37.9715, longitude: 23.7257 },
      distance: 3,
    });
  });

  it('Given an anchor that keeps the reader’s camera, When it opens, Then the globe is left alone', () => {
    const store = createStore<ViewState>(defaultViewState(new Date('2026-11-15T00:00:00Z')));
    const setCamera = vi.fn();
    viewOpener({
      store,
      deepTime: { stopPlay: vi.fn() },
      sync: () => ({ step: vi.fn() }),
      globe: { setCamera },
    }).anchor({
      body: 'earth',
      view: 'ma=100',
    });
    expect(setCamera).not.toHaveBeenCalled();
  });

  it('Given an anchor that names a marker, When it opens, Then those listening hear it after the view is set (#1233)', () => {
    const store = createStore<ViewState>(defaultViewState(new Date('2026-11-15T00:00:00Z')));
    const opener = viewOpener({
      store,
      deepTime: { stopPlay: vi.fn() },
      sync: () => ({ step: vi.fn() }),
      globe: { setCamera: vi.fn() },
    });
    const heard: [string, number | null][] = [];
    opener.onPick((key) => heard.push([key, store.get().ma]));
    opener.anchor({ body: 'earth', view: 'ma=100' });
    opener.anchor({ body: 'earth', view: 'ma=251.9', pick: 'extinction:meishan' });
    expect(heard).toEqual([['extinction:meishan', 251.9]]);
  });
});

it('leaves galaxy selections for new ages and bodies and honours explicit survey links', () => {
  const store = createStore<ViewState>({
    ...defaultViewState(new Date('2026-11-15T00:00:00Z')),
    cosmos: 'desi-4-2-39627854840859337',
  });
  const opener = viewOpener({
    store,
    deepTime: { stopPlay: vi.fn() },
    sync: () => ({ step: vi.fn() }),
    globe: { setCamera: vi.fn() },
  });
  opener.query((current) => current + '&ma=70');
  expect(store.get()).toMatchObject({ ma: 70, cosmos: null });
  opener.anchor({ body: 'earth', view: 'cosmos=galaxy-m31' });
  expect(store.get()).toMatchObject({ ma: null, cosmos: 'galaxy-m31' });
  opener.anchor({ body: 'moon', view: 'focus=moon' });
  expect(store.get()).toMatchObject({ focus: 'moon', cosmos: null });
});

it('puts back how the galaxies are lit, the age and the spacing after a light followed', () => {
  const store = createStore<ViewState>({
    ...defaultViewState(new Date('2026-11-15T00:00:00Z')),
    cosmos: 'mom-z14',
    ageGyr: 7,
    galaxies: 'observed',
    cosmicScale: 'comoving',
  });
  const opener = viewOpener({
    store,
    deepTime: { stopPlay: vi.fn() },
    sync: () => ({ step: vi.fn() }),
    globe: { setCamera: vi.fn() },
  });
  opener.query((current) => current + '&layers=feathers');
  expect(store.get()).toMatchObject({
    cosmos: null,
    ageGyr: null,
    galaxies: 'formed',
    cosmicScale: 'physical',
  });
});
