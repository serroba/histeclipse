// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import type { Thing } from '../../ui/told/things';
import { mountTelescopeList, type TelescopeListContext } from './listPart';

// From the repository's root: in this environment the module's own URL is the page's.
const record = readFileSync('public/data/telescopes.json', 'utf8');
const settled = (): Promise<unknown> => new Promise((resolve) => setTimeout(resolve, 0));

function mount(failing = false) {
  const store = createStore<ViewState>(defaultViewState(new Date('2026-01-01T00:00:00Z')));
  const told: (Thing | null)[] = [];
  const shown = document.createElement('div');
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: () =>
      failing ? Promise.reject(new Error('offline')) : Promise.resolve(new Response(record)),
    store,
    notify,
    tell: (_: string, thing: Thing | null) => {
      told.push(thing);
      shown.replaceChildren(...(thing && 'body' in thing ? thing.body : []));
    },
  } as unknown as TelescopeListContext;
  const part = mountTelescopeList(context);
  store.subscribe((state) => {
    part.render(state);
  });
  return { store, told, notify, part, shown };
}

const rows = (shown: HTMLElement): HTMLButtonElement[] => [
  ...shown.querySelectorAll<HTMLButtonElement>('[data-telescope]'),
];
const choice = (shown: HTMLElement, text: string): HTMLButtonElement | undefined =>
  [...shown.querySelectorAll<HTMLButtonElement>('.telescope-choice')].find(
    (button) => button.textContent === text,
  );

describe('the telescopes’ list, as a part of the page (#850)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Given the view names it, Then it opens, says it is loading, then lists them all, Webb first', async () => {
    const { store, shown, part, told } = mount();
    expect(part.watches({ list: 'telescopes' } as ViewState)).toEqual(['telescopes']);
    store.set((state) => ({ ...state, list: 'telescopes' }));
    expect(told.at(-1)).toMatchObject({ title: 'Telescopes' });
    expect(shown.textContent).toContain('Loading the telescopes…');
    await settled();
    expect(rows(shown).length).toBeGreaterThan(35);
    expect(rows(shown)[0]?.dataset['telescope']).toBe('webb');
  });

  it('Given a filter, Then only those show: on Earth, in X-rays, or none for both', async () => {
    const { store, shown } = mount();
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    choice(shown, 'On Earth')?.click();
    expect(rows(shown).some((row) => row.dataset['telescope'] === 'webb')).toBe(false);
    expect(choice(shown, 'On Earth')?.getAttribute('aria-pressed')).toBe('true');
    choice(shown, 'X-rays')?.click();
    expect(rows(shown)).toHaveLength(0);
    expect(shown.textContent).toContain('None of these telescopes sees that.');
    choice(shown, 'All')?.click();
    expect(rows(shown).map((row) => row.dataset['telescope'])).toContain('chandra');
  });

  it('Given a tap on one, Then the view goes to its site, its layer on, and the list shuts', async () => {
    const { store, shown } = mount();
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    rows(shown)
      .find((row) => row.dataset['telescope'] === 'arecibo')
      ?.click();
    expect(store.get().layers.has('telescopes')).toBe(true);
    expect(store.get().list).toBeNull();
    expect(store.get().time.date.year).toBe(1963);
    expect(store.get().on).toEqual({ kind: 'site', id: 'arecibo' });
    expect(shown.childElementCount).toBe(0);
  });

  it('Given it put away, Then the view no longer names it; reopened, it lists at once', async () => {
    const { store, shown, told } = mount();
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    told.at(-1)?.away?.();
    expect(store.get().list).toBeNull();
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    expect(rows(shown).length).toBeGreaterThan(35);
  });

  it('Given the telescopes cannot load, Then the reader is told and the list shuts', async () => {
    const { store, shown, notify } = mount(true);
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    expect(notify).toHaveBeenCalledWith('Could not load the telescopes: offline');
    expect(shown.childElementCount).toBe(0);
    expect(store.get().list).toBeNull();
  });

  it('Given it shut before the telescopes came, Then it stays shut, loaded or not', async () => {
    for (const failing of [false, true]) {
      const { store, shown } = mount(failing);
      store.set((state) => ({ ...state, list: 'telescopes' }));
      store.set((state) => ({ ...state, list: null }));
      await settled();
      expect(shown.childElementCount).toBe(0);
      expect(rows(shown)).toHaveLength(0);
      document.body.replaceChildren();
    }
  });

  it('Given a space telescope picked, Then the camera goes to its model; one on the ground, to its site (#863, #864)', async () => {
    const { store, shown } = mount();
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    rows(shown)
      .find((row) => row.dataset['telescope'] === 'chandra')
      ?.click();
    expect(store.get().on).toEqual({ kind: 'craft', id: 's25867' });
    expect(store.get().focus).toBe('earth');
    store.set((state) => ({ ...state, list: 'telescopes' }));
    await settled();
    rows(shown)
      .find((row) => row.dataset['telescope'] === 'alma')
      ?.click();
    // One on the ground goes to its site, its model standing there (#864).
    expect(store.get().on).toEqual({ kind: 'site', id: 'alma' });
  });
});
