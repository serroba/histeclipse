// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as Lineage from '../../data/lineages';
import type { Lineages } from '../../data/lineages';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import type { PartContext } from '../part';
import { mountTreeOfLife } from '.';

type OnGlobe = (ma: number, where: unknown, finds: unknown, play?: boolean) => void;
const sheet = vi.hoisted(() => ({
  dialog: document.createElement('dialog'),
  show: vi.fn(),
  onGlobe: null as OnGlobe | null,
}));
const loadGroup = vi.hoisted(() => vi.fn());
vi.mock('./lineagesSheet', () => ({
  createLineagesSheet: (
    _request: unknown,
    _load: unknown,
    floor: (ma: number) => string,
    onGlobe: OnGlobe,
  ) => {
    sheet.onGlobe = onGlobe;
    expect(floor(250)).toBe('/data/paleodem/250.webp');
    return { dialog: sheet.dialog, show: sheet.show };
  },
}));
vi.mock('../../data/lineages', async (actual) => ({
  ...(await actual<typeof Lineage>()),
  loadLineages: loadGroup,
}));

const genus = (index: number, name: string, pbdb: number, first: number) => ({
  index,
  name,
  pbdb,
  first,
  parent: -1,
  children: [],
  track: [{ ma: first, latitude: 40, longitude: -100, finds: 3 }],
});
const dinosaurs = {
  nodes: [genus(0, 'Tyrannosaurus', 7, 70), genus(1, 'Velociraptor', 9, 75)],
} as unknown as Lineages;

function mount(playback?: () => { hold(): boolean; resume(): void }) {
  const store = createStore<ViewState>(defaultViewState(new Date('2026-01-01T00:00:00Z')));
  const notify = vi.fn();
  const goToDeepTime = vi.fn();
  const context: PartContext = {
    base: '/',
    fetchJson: () => Promise.reject(new Error('no fetching in tests')),
    store,
    notify,
    why: (id) => ({ id }) as unknown as HTMLElement,
    goToDeepTime,
    timeline: {
      travelling: () => false,
      playing: () => false,
      paused: () => false,
      oldest: () => 540,
      earthFace: (jd) => jd,
    },
    deltaT: () => {
      throw new Error('no ΔT here');
    },
    ephemerides: {
      moon: () => null,
      moonAt: () => null,
      planets: () => null,
      loadPlanets: () => Promise.reject(new Error('none')),
      planetPositions: () => null,
      planetsSeen: () => [],
    },
  };
  return { part: mountTreeOfLife(context, playback), store, notify, goToDeepTime };
}

/** Let the loads' promises settle. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('Life through time', () => {
  beforeEach(() => {
    loadGroup.mockReset();
    sheet.show.mockReset();
    sheet.onGlobe = null;
  });

  it('loads the lineage sheet only when first opened', async () => {
    const { part, store } = mount();
    const page = document.createElement('div');
    page.append(...part.elements);
    part.render(store.get());
    expect(part.elements.every((element) => element.hidden === true)).toBe(true);
    expect(sheet.show).not.toHaveBeenCalled();
    const lineages = { group: 'dinosaurs', pick: null } as const;
    const state = { ...store.get(), lineages };
    expect(part.watches(state)).toContain(lineages);
    part.render(state);
    await vi.waitFor(() => {
      expect(sheet.show).toHaveBeenCalledWith(lineages);
    });
    expect(page.firstElementChild).toBe(sheet.dialog);
  });

  it("opens a group's lines at a genus by name, or the group when there is none such", async () => {
    loadGroup.mockResolvedValue(dinosaurs);
    const { part, store } = mount();
    part.openLineagesAt('dinosaurs', 'Velociraptor');
    await settled();
    expect(store.get().lineages).toEqual({ group: 'dinosaurs', pick: 9 });
    part.openLineagesAt('dinosaurs', 'Unicornis');
    await settled();
    expect(store.get().lineages).toEqual({ group: 'dinosaurs', pick: null });
    expect(loadGroup).toHaveBeenCalledTimes(1);
  });

  it('keeps the age of a fossil cell when entering the fan', async () => {
    loadGroup.mockResolvedValue(dinosaurs);
    const { part, store } = mount();
    store.set((state) => ({ ...state, ma: 70.5 }));
    part.openLineagesAt('dinosaurs', 'Tyrannosaurus');
    await settled();
    expect(store.get().lineages).toEqual({ group: 'dinosaurs', pick: 7, at: 70.5 });
  });

  it('says when the lines fail to load, and tries again next time', async () => {
    loadGroup.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(dinosaurs);
    const { part, store, notify } = mount();
    part.openLineagesAt('dinosaurs', 'Tyrannosaurus');
    await settled();
    expect(notify).toHaveBeenCalledWith('Could not load the lines through time: offline');
    part.openLineagesAt('dinosaurs', 'Tyrannosaurus');
    await settled();
    expect(store.get().lineages).toEqual({ group: 'dinosaurs', pick: 7 });
  });

  it('closes the lines and goes to deep time with the fossils on', async () => {
    const { part, store, goToDeepTime } = mount();
    store.set((state) => ({ ...state, lineages: { group: 'dinosaurs', pick: 7 } }));
    part.render(store.get());
    await vi.waitFor(() => {
      expect(sheet.onGlobe).not.toBeNull();
    });
    const where = { lat: 10, lon: 20 };
    sheet.onGlobe?.(150, where, { group: 'dinosaurs', pbdb: 7 });
    expect(store.get().lineages).toBeNull();
    expect(goToDeepTime).toHaveBeenCalledWith(150, 'fossils', where);
    // Its finds ringed there (#309).
    expect(store.get().finds).toEqual({ group: 'dinosaurs', pbdb: 7 });
  });

  it('hands playback to the map once and keeps the globe framing when returning at the same date', async () => {
    const clock = { hold: vi.fn(() => true), resume: vi.fn() };
    const { part, store, goToDeepTime } = mount(() => clock);
    const finds = { group: 'dinosaurs' as const, pbdb: 7 };
    const lineages = { group: finds.group, pick: 7, at: 70 };
    const deepWindow = { oldest: 85, youngest: 65 };
    store.set((state) => ({ ...state, ma: 70, deepScale: 'all', deepWindow, finds, lineages }));
    part.render(store.get());
    await vi.waitFor(() => {
      expect(sheet.show).toHaveBeenCalledWith({ ...lineages, resume: true });
    });
    part.render({ ...store.get(), lineages: { ...lineages, at: 69 } });
    expect(clock.hold).toHaveBeenCalledOnce();
    sheet.onGlobe?.(70, { latitude: 0, longitude: 0 }, finds, true);
    expect(goToDeepTime).toHaveBeenCalledWith(70, 'fossils', store.get().camera.target);
    expect(clock.resume).toHaveBeenCalledOnce();
    expect(store.get().deepWindow).toEqual(deepWindow);
  });
});
