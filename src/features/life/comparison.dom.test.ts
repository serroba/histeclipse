// @vitest-environment happy-dom
import { drawTracks } from './comparisonView';
import { expect, it, vi } from 'vitest';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { parseViewState, serializeViewState } from '../../state/url';
import { beginComparison, createComparison, mammalRecords } from './comparison';
import { HORSES_STORY } from '../horses';
import { GRASSLANDS_STORY } from '../grasslands';
import { DINOSAURS_STORY } from '../dinosaurs';
import type { LifeContext } from './index';
import { FossilsSchema, fossilsAt } from '../../data/fossils';
import { parse } from 'valibot';
import fossilFile from '../../../public/data/fossils.json';

const now = new Date('2026-01-01T00:00:00Z');
function setup(withStories = true) {
  const store = createStore<ViewState>(defaultViewState(now));
  const slot = document.createElement('div');
  const stopPlay = vi.fn();
  const notify = vi.fn();
  const context = {
    store,
    base: '/',
    notify,
    fetchJson: vi.fn().mockRejectedValue(new Error('offline')),
    ...(withStories ? { stories: [HORSES_STORY, GRASSLANDS_STORY, DINOSAURS_STORY] } : {}),
    deepTime: {
      chartSlot: slot,
      stopPlay,
      enterDeepTime: (ma: number) => {
        store.set((s) => ({ ...s, ma }));
      },
    },
  } as unknown as LifeContext;
  const comparison = createComparison(context);
  store.subscribe(comparison.render);
  const click = (label: string) => {
    const control = slot.querySelector<HTMLButtonElement>('button[aria-label="' + label + '"]');
    expect(control).not.toBeNull();
    control?.click();
  };
  return { notify, slot, store, context, comparison, stopPlay, click };
}

it('keeps ordered tracks, exact find IDs and unrelated layers through a shared link', () => {
  const { store, context, comparison, click, slot, stopPlay } = setup();
  store.set((s) => ({ ...s, layers: new Set(['dinosaurs', 'impacts'] as const) }));
  beginComparison(context, (s) => s, 'grass');
  const inspect = vi.fn();
  comparison.report('horses', [
    { id: 'horse-a', ma: 20, title: 'Horse A', place: 'Site A', inspect },
  ]);
  comparison.report('grasslands', [
    { id: 'soil-b', ma: 20, title: 'Soil B', place: 'Site B', inspect },
  ]);
  click('20 Ma · Horse A · Site A');
  click('Inspect Horse A');
  expect(inspect).toHaveBeenCalledOnce();
  click('Move Horses down');
  const read = parseViewState(serializeViewState(store.get()), now);
  expect(read.warnings).toEqual([]);
  expect(read.state.comparison).toEqual({
    tracks: ['grasslands', 'horses'],
    selected: { track: 'horses', id: 'horse-a' },
  });
  expect(read.state.ma).toBe(20);
  expect(read.state.layers).toEqual(new Set(['horses', 'grasslands', 'impacts']));
  expect(slot.querySelectorAll('.comparison-cursor')).toHaveLength(2);
  click('Remove Horses');
  expect(store.get().comparison).toEqual({ tracks: ['grasslands'], selected: null });
  click('Remove Grasses and grasslands');
  expect(store.get().comparison).toBeNull();
  expect(slot.classList.contains('is-comparing')).toBe(false);
  expect(stopPlay).toHaveBeenCalled();
});

it('leaves an unavailable track separate from a working one, with no fabricated occurrences', async () => {
  const { context, slot, comparison, click, store } = setup();
  beginComparison(context, (s) => s, 'boundary');
  comparison.report('dinosaurs', [
    { id: 'd', ma: 66, title: 'D', place: 'Site', inspect: vi.fn() },
  ]);
  await vi.waitFor(() => {
    expect(slot.textContent).toContain('Unavailable');
  });
  expect(slot.querySelector('[data-track="mammals"] [data-record]')).toBeNull();
  click('66 Ma · D · Site');
  expect(store.get().comparison?.selected?.id).toBe('d');
  click('End comparison');
  expect(store.get().layers.has('dinosaurs')).toBe(true);
});

it('uses the same mammal intervals as the fossil globe, preserving the gap at 72 Ma', () => {
  const data = parse(FossilsSchema, fossilFile);
  const records = mammalRecords(data);
  const count = fossilsAt(data, 66).totals.find((t) => t.id === 'mammals')?.count;
  expect(records.find((r) => r.id === 'bin-65')).toMatchObject({
    from: 70,
    to: 65,
    ma: 67.5,
    title: String(count?.toLocaleString('en')) + ' mammal occurrences',
  });
  expect(records.find((r) => r.id === 'bin-70')).toBeUndefined();
});

it('rejects repeated or unknown tracks and selections outside the comparison', () => {
  for (const query of [
    'horses,horses',
    'missing',
    'horses:dinosaurs:find',
    'horses:horses:',
    'horses:horses:a:b',
  ]) {
    const result = parseViewState('compare=' + query, now);
    expect(result.state.comparison).toBeNull();
    expect(result.warnings).toHaveLength(1);
  }
});

it('places the boundary, selects real bins, retries a failed load and edits tracks', async () => {
  const { notify, context, slot, store, click, comparison } = setup();
  document.body.append(slot);
  const choose = (name: string, value: string) => {
    const select = slot.querySelector<HTMLSelectElement>('select[aria-label="' + name + '"]');
    if (!select) throw new Error(name);
    select.value = value;
    select.dispatchEvent(new Event('change'));
  };
  beginComparison(context, (s) => s, 'boundary');
  comparison.report('dinosaurs', []);
  await vi.waitFor(() => {
    expect(slot.textContent).toContain('Unavailable');
  });
  const retry = notify.mock.calls[0]?.[1] as (() => void) | undefined;
  vi.mocked(context.fetchJson).mockResolvedValue(Response.json(fossilFile));
  retry?.();
  await vi.waitFor(() => {
    expect(slot.querySelector('.comparison-bin')).not.toBeNull();
  });
  expect(slot.textContent).toContain('No records');
  choose('Choose evidence for Mammal fossil counts', 'bin-65');
  expect(store.get().ma).toBe(67.5);
  expect(slot.querySelector('a')?.href).toContain('paleobiodb.org');
  store.set((s) => ({ ...s, ma: 72 }));
  expect(slot.textContent).toContain('No mammal records in this interval');
  click('Go to the end-Cretaceous boundary');
  expect(store.get().ma).toBe(66);
  click('Remove Mammal fossil counts');
  choose('Add story', 'mammals');
  choose('Add story', 'horses');
  expect(store.get().layers.has('horses')).toBe(true);
  const records = [
    { id: 'a', title: 'Older', ma: 79, place: 'A', inspect: vi.fn() },
    { id: 'b', title: 'Younger', ma: 65, place: 'B', inspect: vi.fn() },
  ];
  comparison.report('horses', records);
  comparison.report('horses', records);
  comparison.report('grasslands', []);
  expect(slot.textContent).toContain('Nearest · 65 Ma');
  click('Nearest · 65 Ma · Younger');
  expect(store.get().comparison?.selected?.id).toBe('b');
  slot.querySelector<HTMLElement>('[data-track="horses"] summary')?.focus();
  click('Move Horses up');
  expect(document.activeElement?.tagName).toBe('SELECT');
  click('Remove Mammal fossil counts');
  expect(store.get().comparison?.selected?.id).toBe('b');
  slot.remove();
});

it('keeps missing evidence explicit and restores focus when a track disappears', () => {
  const { slot, context, store, comparison, click } = setup();
  document.body.append(slot);
  beginComparison(context, (s) => s, 'grass');
  comparison.report('horses', [
    { id: 'old', title: 'Outside', ma: 100, place: 'A', inspect: vi.fn() },
  ]);
  expect(slot.textContent).toContain('No records in view');
  store.set((s) => ({
    ...s,
    comparison: { tracks: ['horses', 'grasslands'], selected: { track: 'horses', id: 'lost' } },
  }));
  expect(slot.textContent).toContain('This record is unavailable');
  const details = slot.querySelector('details');
  if (!details) throw new Error('Missing evidence panel');
  details.open = true;
  details.dispatchEvent(new Event('toggle'));
  details.open = false;
  details.dispatchEvent(new Event('toggle'));
  details.querySelector('summary')?.focus();
  click('Move Horses down');
  expect(document.activeElement?.tagName).toBe('SUMMARY');
  click('Remove Horses');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Add story');
  slot.remove();
});

it('handles a missing story registry and ignores stale controls after closing', () => {
  const { context, slot, store } = setup(false);
  beginComparison(context, (s) => s, 'grass');
  expect(mammalRecords({ ...parse(FossilsSchema, fossilFile), groups: [] })).toEqual([]);
  const remove = slot.querySelector<HTMLButtonElement>('[aria-label="Remove Horses"]');
  expect(remove).not.toBeNull();
  store.set((s) => ({ ...s, comparison: null }));
  remove?.click();
  expect(store.get().layers.has('horses')).toBe(true);
});
it('keeps the nearest date stable on ties and ignores blank picker choices', () => {
  const root = document.createElement('div');
  const actions = {
    add: vi.fn(),
    choose: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
    boundary: vi.fn(),
    finish: vi.fn(),
  };
  const update = drawTracks(
    root,
    {
      tracks: ['horses'],
      names: new Map(),
      available: ['grasslands'],
      expanded: new Set(),
      selected: null,
      span: { oldest: 20, youngest: 0 },
      data: new Map([
        [
          'horses',
          [
            { ma: 8, title: 'First', id: 'a', place: 'A' },
            { ma: 12, title: 'Second', id: 'b', place: 'B' },
          ],
        ],
      ]),
    },
    actions,
  );
  update(10);
  expect(root.textContent).toContain('Nearest · 8 Ma · First');
  for (const select of root.querySelectorAll('select')) select.dispatchEvent(new Event('change'));
  root.querySelector('details')?.dispatchEvent(new Event('toggle'));
  expect(actions.add).not.toHaveBeenCalled();
  expect(actions.choose).not.toHaveBeenCalled();
});
