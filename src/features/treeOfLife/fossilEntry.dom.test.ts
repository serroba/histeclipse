// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import { createStore } from '../../state/store';
import { defaultViewState, layerTurned, type ViewState } from '../../state/viewState';
import type { PartContext } from '../part';
import { fossilEntry, type EntryGlobe } from './fossilEntry';

const view = vi.hoisted(() => ({ clear: vi.fn(), show: vi.fn(), fit: vi.fn<() => void>() }));
vi.mock('./unfold', () => ({
  unfoldTree: (
    _root: HTMLElement,
    _globe: EntryGlobe,
    _store: unknown,
    _hold: unknown,
    fit: () => void,
  ) => {
    view.fit.mockImplementation(fit);
    return view;
  },
}));
const lines = parseLineages(dinosaurs);
const base: ViewState = { ...defaultViewState(new Date()), ma: 69.1 };
const here = { latitude: 48.7, longitude: -80.9 };
const finds = { group: 'dinosaurs', pbdb: 38613, site: 3 } as const;
const marked = { ...layerTurned(base, 'fossils', true), finds };
beforeEach(() => {
  vi.clearAllMocks();
});
function setup() {
  const store = createStore(base),
    notify = vi.fn(),
    hold = vi.fn();
  const load = vi.fn().mockResolvedValue(lines);
  const entry = fossilEntry(
    { store, notify } as unknown as PartContext,
    {} as EntryGlobe,
    load,
    hold,
  );
  return { store, notify, hold, entry, load };
}
it('enters the closest matching site only once and releases the lens on changing context', async () => {
  const { store, hold, entry } = setup();
  entry.unfold('dinosaurs', 'Tyrannosaurus', here);
  await vi.waitFor(() => {
    expect(store.get().finds).toEqual(finds);
  });
  expect(hold).toHaveBeenCalledOnce();
  expect(entry.key(store.get())).toBe(69.1);
  entry.render(store.get());
  await vi.waitFor(() => {
    expect(view.show).toHaveBeenCalledWith(lines, finds, 69.1, true);
  });
  entry.render({ ...marked, dated: 'biostratigraphy' });
  await vi.waitFor(() => {
    expect(view.show).toHaveBeenLastCalledWith(lines, finds, 69.1, false);
  });
  entry.render({ ...marked, mode: 'sky' });
  expect(view.clear).toHaveBeenCalledOnce();
  expect(entry.key({ ...base, finds })).toBeNull();
  expect(entry.key({ ...marked, tree: 'all' })).toBeNull();
  expect(entry.key({ ...marked, lineages: { group: 'dinosaurs', pick: null } })).toBeNull();
  expect(entry.key({ ...marked, deepScale: 'ice' })).toBeNull();
  expect(entry.key({ ...marked, focus: 'moon' })).toBeNull();
  expect(entry.key({ ...marked, view: 'earthrise' })).toBeNull();
});
it('presents every seek synchronously once the selected tree has loaded', async () => {
  const { entry, load } = setup();
  entry.render(marked);
  await vi.waitFor(() => {
    expect(view.show).toHaveBeenCalledOnce();
  });
  for (const ma of [100, 113, 145, 129, 108]) {
    entry.render({ ...marked, ma });
    expect(view.show).toHaveBeenLastCalledWith(lines, finds, ma, false);
  }
  expect(load).toHaveBeenCalledOnce();
});

it('never moves to a different interval or revives a dismissed request', async () => {
  const { store, entry, notify, load } = setup();
  entry.unfold('dinosaurs', 'No such genus', here);
  await vi.waitFor(() => {
    expect(notify).toHaveBeenCalledOnce();
  });
  entry.unfold('dinosaurs', 'Tyrannosaurus', here);
  store.set({ ...base, ma: 150 });
  await Promise.resolve();
  expect(store.get().finds).toBeNull();
  entry.unfold('dinosaurs', 'Tyrannosaurus', here);
  await vi.waitFor(() => {
    expect(notify).toHaveBeenCalledTimes(2);
  });
  entry.unfold('dinosaurs', 'Tyrannosaurus', here);
  entry.render(marked);
  entry.render(base);
  store.set({ ...base, ma: null });
  entry.unfold('dinosaurs', 'Tyrannosaurus', here);
  expect(load).toHaveBeenCalledTimes(5);
  expect(view.show).not.toHaveBeenCalled();
});
it('ignores obsolete failures and can retry a missing group', async () => {
  const { entry, load, notify } = setup();
  load.mockRejectedValueOnce(new Error('late')).mockRejectedValueOnce(new Error('offline'));
  entry.render(marked);
  entry.render(marked);
  await vi.waitFor(() => {
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('offline'));
  });
  expect(notify).toHaveBeenCalledOnce();
  entry.render(marked);
  await vi.waitFor(() => {
    expect(view.show).toHaveBeenCalledOnce();
  });
});

it('resumes only the fossil that was left with Whole planet, even after scrubbing away from its finds', async () => {
  const { entry, store } = setup();
  store.set(marked);
  expect(entry.resume()).toBe(false);
  entry.render(marked);
  await vi.waitFor(() => {
    expect(view.show).toHaveBeenCalledOnce();
  });
  view.fit();
  store.set({ ...marked, ma: 150 });
  expect(entry.resume()).toBe(true);
  await vi.waitFor(() => {
    expect(view.show).toHaveBeenLastCalledWith(lines, finds, 150, true);
  });
  store.set({ ...marked, finds: { ...finds, pbdb: 54533 } });
  expect(entry.resume()).toBe(false);
  store.set({ ...marked, mode: 'sky' });
  expect(entry.resume()).toBe(false);
  entry.render(store.get());
  store.set(marked);
  expect(entry.resume()).toBe(false);
});
