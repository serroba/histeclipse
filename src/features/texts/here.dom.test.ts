// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import periods from '../../../public/data/periods.json';
import { createStore } from '../../state/store';
import { defaultViewState, layerTurned, type ViewState } from '../../state/viewState';
import type { Passage } from '../../text/passages';
import { mountHere, periodsPlace } from './here';

const today = defaultViewState(new Date('2026-06-01T00:00:00Z'));
const ATHENS = { latitude: 37.98, longitude: 23.73 };
const over: ViewState = {
  ...today,
  location: ATHENS,
  camera: { ...today.camera, target: { latitude: 30, longitude: 10 }, distance: 3 },
};
const at = (change: Partial<ViewState>): ViewState => ({ ...over, ...change });
const far = (distance: number) => at({ camera: { ...over.camera, distance } });

describe('whose periods About here says', () => {
  it('is the place picked while it is in view, else the middle of the view', () => {
    expect(periodsPlace(over)).toEqual({ place: ATHENS, year: 2026 });
    expect(periodsPlace(at({ location: null }))?.place).toEqual(over.camera.target);
    const pacific = { latitude: 0, longitude: -160 };
    const away = at({ camera: { ...over.camera, target: pacific } });
    expect(periodsPlace(away)?.place).toEqual(pacific);
    expect(periodsPlace(at({ mode: 'sky' }))?.place).toEqual(ATHENS);
  });

  it('is nobody’s in deep time, on another body or too far out', () => {
    expect(periodsPlace(at({ ma: 66 }))).toBeNull();
    expect(periodsPlace(at({ focus: 'moon' }))).toBeNull();
    expect(periodsPlace(far(60_000))).toBeNull();
  });
});

describe('About here', () => {
  const passage: Passage = {
    id: 'story:athens',
    kind: 'story',
    title: 'A story of Athens',
    text: 'Told here.',
    anchors: [{ body: 'earth', at: [37.98, 23.73] }],
  } as unknown as Passage;

  function mounted(state: ViewState) {
    const store = createStore<ViewState>(state);
    const passages = vi.fn(() => Promise.resolve([passage]));
    const openAnchor = vi.fn();
    const here = mountHere({
      base: '/',
      fetchJson: () => Promise.resolve(new Response(JSON.stringify(periods))),
      notify: vi.fn(),
      why: () => document.createElement('button'),
      store,
      passages,
      openAnchor,
    });
    store.subscribe(here.show);
    document.body.replaceChildren(here.root);
    here.show(store.get());
    const turn = (on: boolean) => {
      store.set((now) => layerTurned(now, 'periods', on));
    };
    /** The reader opens or folds it; the browser then says so. */
    const fold = (open: boolean) => {
      here.root.open = open;
      here.root.dispatchEvent(new Event('toggle'));
    };
    const section = here.root.querySelector<HTMLElement>('.here-periods');
    return { store, here, passages, openAnchor, turn, fold, section };
  }

  it('says the texts and the periods of a place once opened, the layer left off', async () => {
    const { store, here, passages, openAnchor, fold, section } = mounted(over);
    expect(here.root.open).toBe(false);
    expect(passages).not.toHaveBeenCalled();
    fold(true);
    await vi.waitFor(() => {
      expect(here.root.textContent).toContain('A story of Athens');
      expect(section?.textContent).toContain('Greece in 2026 CE');
    });
    here.root.querySelector<HTMLButtonElement>('.here-item')?.click();
    expect(openAnchor).toHaveBeenCalledWith(passage.anchors[0]);
    expect(store.get().layers.has('periods')).toBe(false);
    store.set((now) => ({ ...now, ma: 66 }));
    expect(section?.hidden).toBe(true);
    expect(here.root.open).toBe(true);
  });

  it('opens with the Named periods layer and folds with it', () => {
    const { here, turn } = mounted(over);
    turn(true);
    expect(here.root.open).toBe(true);
    turn(false);
    expect(here.root.open).toBe(false);
  });

  it('turns the layer off when the reader folds it, and leaves it alone in deep time', () => {
    const { store, here, fold } = mounted(layerTurned(over, 'periods', true));
    expect(here.root.open).toBe(true);
    // Deep time has none to say: it folds, and opens again on the way back.
    store.set((now) => ({ ...now, ma: 66 }));
    fold(false);
    expect(store.get().layers.has('periods')).toBe(true);
    store.set((now) => ({ ...now, ma: null }));
    expect(here.root.open).toBe(true);
    fold(false);
    expect(store.get().layers.has('periods')).toBe(false);
  });
});
