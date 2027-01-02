import { describe, expect, it, vi } from 'vitest';

import { parseLineages } from '../../data/lineages';
import pictures from '../../../public/data/fossil-pictures.json';
import fossils from '../../../public/data/fossils.json';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { RecordPin } from '../../atlas/world';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { Capability, FeatureContext } from '../feature';
import { fossilsFeature } from '.';

const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
/** The 540 Myr span, with Fossils on, in the Jurassic. */
const on: ViewState = {
  ...base,
  ma: 150,
  deepScale: 'all',
  layers: withLayer(base.layers, 'fossils', true),
};
const JURASSIC = { ma: 150, scale: 'all' } as const;

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(
  options: { readonly failing?: boolean; data?: unknown; unfold?: () => void } = {},
) {
  const drawn: unknown[] = [];
  // The second layer: one genus's finds, ringed (#309).
  const ringed: unknown[] = [];
  let layers = 0;
  // Told in the corner of the view, and read in the fossil explorer.
  const cards: MarkerCardContent[] = [];
  const reader: MarkerCardContent[] = [];
  let told = false;
  let reading = false;
  const setCamera = vi.fn();
  const refresh = vi.fn();
  const notify = vi.fn();
  const openLineages = vi.fn();
  const change = vi.fn<(update: (state: ViewState) => ViewState, history?: 'step') => void>();
  let records: RecordPin[] = [];
  const atlas = {
    select: vi.fn(),
    offer: (_layer: string, read: (() => RecordPin[]) | null) => {
      records = read?.() ?? [];
    },
  };
  const context = {
    base: '/',
    fetchJson: (url: string) =>
      options.failing === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(
            new Response(
              JSON.stringify(url.endsWith('pictures.json') ? pictures : (options.data ?? fossils)),
            ),
          ),
    globe: {
      addLayer: () => {
        const into = layers++ === 0 ? drawn : ringed;
        return { update: (input: unknown) => into.push(input) };
      },
    },
    notify,
    cards: {
      atlas,
      unfold: options.unfold,
      tell: (_by: string, thing: Thing | null) => {
        told = thing !== null;
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
      show: (card: MarkerCardContent) => {
        reading = true;
        reader.push(card);
      },
      open: () => reading,
    },
    camera: { setCamera },
    timeline: { playing: () => false },
    tree: { openLineages, loadGroup: () => Promise.resolve(parseLineages(dinosaurs)) },
    change,
    refresh,
  } as unknown as FeatureContext<Capability>;
  return {
    atlas,
    records: () => records,
    context,
    drawn,
    ringed,
    cards,
    reader,
    told: () => told,
    refresh,
    notify,
    openLineages,
    change,
    setCamera,
    /** What was asked of the view besides the flights to what is told of. */
    asked: () => change.mock.calls.flatMap(([update, step]) => (step === 'step' ? [] : [update])),
  };
}

describe('the fossils as a feature', () => {
  it('has its chip in the deep-time bar', () => {
    expect(fossilsFeature.deepChip).toEqual({ label: 'Fossils', why: 'fossils' });
  });

  it('offers its chip on the 540 Myr span only, off until turned on', () => {
    const { context, drawn } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    const off = { ...on, layers: base.layers };
    expect(shown.deep?.(off, JURASSIC)).toEqual({ offered: true, on: false, note: null });
    expect(shown.deep?.(off, { ma: 0.02, scale: 'ice' })).toEqual({
      offered: false,
      on: false,
      note: null,
    });
    expect(shown.deep?.(on, null)).toBeNull();
    expect(drawn).toEqual([null, null, null]);
  });

  it('Given the fossils do not load, Then its chip says so, deep time playing does not fetch them again, and Try again does (#762)', async () => {
    const { context, notify } = fakeContext({ failing: true });
    const shown = fossilsFeature.mount(context, context);
    expect(shown.load?.()).toBeNull();
    shown.deep?.(on, JURASSIC);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the fossils: offline');
    });
    expect(shown.deep?.(on, { ma: 149, scale: 'all' })?.note).toEqual(['Fossils: could not load.']);
    expect(notify).toHaveBeenCalledOnce();
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledTimes(2);
    });
    shown.deep?.(on, null);
    expect(shown.load?.()).toBeNull();
  });

  it('says it is loading, then marks the finds of the moment, with a key and the source', async () => {
    const { context, drawn, refresh } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    expect(shown.deep?.(on, JURASSIC)?.note).toEqual(['Fossils: loading…']);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    const chip = shown.deep?.(on, JURASSIC);
    expect(chip?.on).toBe(true);
    const text = (chip?.note ?? [])
      .map((part) => (typeof part === 'string' ? part : 'text' in part ? part.text : ''))
      .join('');
    expect(text).toMatch(/million years ago/);
    expect(text).toMatch(/Paleobiology Database/);
    const cells = drawn[0] as readonly { group: string; latitude: number; longitude: number }[];
    expect(cells.length).toBeGreaterThan(0);
  });

  it('flies to a cell and tells of it, again with its pictures, and leads to its lineage through time', async () => {
    const { context, drawn, cards, refresh, openLineages, change, asked } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.deep?.(on, JURASSIC);
    const cell = (
      drawn[0] as readonly { group: string; latitude: number; longitude: number }[]
    ).find(({ group }) => !group.endsWith('-plants'));
    if (cell === undefined) throw new Error('no cell');
    shown.pick?.(`${cell.group}:${String(cell.latitude)}:${String(cell.longitude)}`);
    expect(cards).toHaveLength(1);
    await vi.waitFor(() => {
      expect(cards).toHaveLength(2);
    });
    cards[1]?.action?.run();
    expect(openLineages).toHaveBeenCalledWith(cell.group, expect.any(String));
    // Related (#731): the climate then, at the same moment.
    expect(cards[1]?.related?.map((step) => step.label)).toEqual([
      'How was this dated? Fossils in their layers',
      'The climate then',
      expect.stringMatching(/^Search fossil collections for /),
    ]);
    cards[1]?.related?.[1]?.run();
    const [fly, step] = change.mock.calls[0] ?? [];
    expect(step).toBe('step');
    expect(fly?.(on)).toMatchObject({ ma: on.ma, camera: { target: cell, distance: 1.5 } });
    const [warmer] = asked();
    expect(warmer?.(on).layers.has('temperature')).toBe(true);
    expect(warmer?.(on).ma).toBe(on.ma);
    shown.pick?.('no:such:cell');
    expect(cards).toHaveLength(2);
  });

  it('gives a mapped genus a direct entrance and keeps its full tree link', async () => {
    const unfold = vi.fn();
    const { context, drawn, refresh, cards, openLineages } = fakeContext({ unfold });
    const feature = fossilsFeature.mount(context, context);
    const age = { ma: 69.1, scale: 'all' } as const;
    const rex = { ...on, ma: 69.1, finds: { group: 'dinosaurs', pbdb: 38613 } as const };
    feature.deep?.(rex, age);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    feature.deep?.(rex, age);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    feature.deep?.(rex, age);
    const cells = drawn[0] as readonly {
      group: string;
      latitude: number;
      longitude: number;
      genera: string[][];
    }[];
    const site = cells.find((c) => c.group === 'dinosaurs' && c.genera.length > 0);
    if (!site) throw new Error('No dinosaur cell');
    feature.pick?.([site.group, site.latitude, site.longitude].join(':'));
    const shown = cards[0];
    expect(shown?.action?.label).toContain('Enter the tree through');
    shown?.action?.run();
    expect(unfold).toHaveBeenCalledWith('dinosaurs', site.genera[0]?.[0], site);
    shown?.related?.find((item) => item.label.endsWith('on the tree through time'))?.run();
    expect(openLineages).toHaveBeenCalledOnce();
    feature.pick?.('lineage:38613:70:53:-77.8');
    cards.at(-1)?.action?.run();
    expect(unfold).toHaveBeenLastCalledWith(
      'dinosaurs',
      'Tyrannosaurus',
      expect.objectContaining({ latitude: 53 }),
    );
  });

  it('Given a cell of fossils, Then its card says they were dated by the rock they lay in, with the database, and leads back (#1485)', async () => {
    const { context, drawn, cards, refresh } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.deep?.(on, JURASSIC);
    const cell = (drawn[0] as readonly { group: string; latitude: number; longitude: number }[])[0];
    if (cell === undefined) throw new Error('no cell');
    shown.pick?.(`${cell.group}:${String(cell.latitude)}:${String(cell.longitude)}`);
    const card = cards[0];
    card?.related?.[0]?.run();
    const method = cards.at(-1);
    expect(method?.title).toBe('How was this dated? Fossils in their layers');
    expect(method?.facts[0]?.[1]).toMatch(/finds? here, (each )?by the rock it lay in$/);
    expect(method?.links[0]?.label).toBe('Paleobiology Database');
    // The pictures coming now leave the method's card open; back, the cell's has them.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(cards.at(-1)?.title).toBe(method?.title);
    method?.related?.at(-1)?.run();
    expect(cards.at(-1)?.title).toBe(card?.title);
  });

  it('watches where the view is while it shows, and not otherwise', () => {
    const near = { ...on, camera: { ...on.camera, distance: 1.4 } };
    expect(fossilsFeature.watches(near)).toEqual([near.camera]);
    expect(fossilsFeature.watches({ ...near, deepScale: 'ice' })).toEqual([null]);
    expect(fossilsFeature.watches({ ...near, ma: null })).toEqual([null]);
  });

  it('Given the view brought near by hand, Then the group found most there is told of', async () => {
    const { context, drawn, cards, refresh } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.deep?.(on, JURASSIC);
    const cells = drawn.at(-1) as readonly {
      group: string;
      latitude: number;
      longitude: number;
      count: number;
    }[];
    const here = cells
      .map((cell) =>
        cells
          .filter((each) => each.latitude === cell.latitude && each.longitude === cell.longitude)
          .map(({ count }) => count),
      )
      .find((counts) => counts.length > 1 && Math.max(...counts) > Math.min(...counts));
    const most = Math.max(...(here ?? []));
    const [cell] = cells.filter(({ count }) => count === most);
    if (cell === undefined) throw new Error('no place with two groups');
    const target = { latitude: cell.latitude, longitude: cell.longitude };
    shown.show?.({ ...on, camera: { target, distance: 1.5 } }, 2451545);
    await vi.waitFor(() => {
      expect(cards.at(-1)?.facts[0]).toEqual(['Finds', most.toLocaleString('en')]);
    });
  });

  it('Given a cell told of, Then it is told again as its finds change with time, and let go where none are', async () => {
    const { context, drawn, cards, refresh, told } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    const keysAt = (ma: number): string[] => {
      shown.deep?.(on, { ma, scale: 'all' });
      return (
        drawn.at(-1) as readonly { group: string; latitude: number; longitude: number }[]
      ).map(({ group, latitude, longitude }) => [group, latitude, longitude].join(':'));
    };
    const later = keysAt(144);
    const both = keysAt(149).find((key) => later.includes(key));
    expect(shown.pick?.(both ?? '')).toBe(true);
    const title = cards.at(-1)?.title;
    keysAt(144);
    expect(told()).toBe(true);
    expect(cards.at(-1)?.title).not.toBe(title);
    shown.show?.(on, 2451545);
    expect(told()).toBe(true);
    shown.deep?.({ ...on, layers: base.layers }, JURASSIC);
    expect(told()).toBe(false);
  });

  it('Given a dating method picked, Then by fossils in their layers every cell shows, by any other none, each said so (#1485)', async () => {
    const { context, drawn, cards, refresh, asked, told } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.deep?.(on, JURASSIC);
    const cell = (
      drawn.at(-1) as readonly { group: string; latitude: number; longitude: number }[]
    )[0];
    if (cell === undefined) throw new Error('no cell');
    shown.pick?.(`${cell.group}:${String(cell.latitude)}:${String(cell.longitude)}`);
    cards[0]?.related?.[0]?.run();
    const only = cards.at(-1)?.related?.[0];
    expect(only?.label).toBe('Show only what Fossils in their layers dated');
    only?.run();
    expect(asked()[0]?.(on).dated).toBe('biostratigraphy');
    // Seen from above, among the others.
    expect(told()).toBe(false);
    const text = (note: readonly unknown[] | null | undefined): string =>
      (note ?? [])
        .map((part) =>
          typeof part === 'string'
            ? part
            : typeof part === 'object' && part !== null && 'text' in part
              ? String(part.text)
              : '',
        )
        .join('');
    const all = shown.deep?.({ ...on, dated: 'biostratigraphy' }, JURASSIC);
    expect((drawn.at(-1) as readonly unknown[]).length).toBeGreaterThan(0);
    expect(text(all?.note)).toMatch(/Every fossil is dated by the rock it lay in/);
    const none = shown.deep?.({ ...on, dated: 'u-th' }, JURASSIC);
    expect(drawn.at(-1)).toBeNull();
    expect(text(none?.note)).toMatch(/^Fossils: None of the fossils is dated by Uranium-series/);
    expect(text(none?.note)).toMatch(/Show every fossil$/);
  });

  it('explains spores and pollen without offering a tree for plants (#1522)', async () => {
    const { context, drawn, cards, refresh } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.deep?.(on, JURASSIC);
    const cell = (
      drawn[0] as readonly { group: string; latitude: number; longitude: number }[]
    ).find(({ group }) => group === 'seed-plants');
    if (cell === undefined) throw new Error('no seed-plant cell in the Jurassic');
    shown.pick?.(`${cell.group}:${String(cell.latitude)}:${String(cell.longitude)}`);
    expect(cards[0]?.action).toBeUndefined();
    expect(cards[0]?.note).toMatch(/spores and pollen/);
  });

  it('offers the dinosaurs’ lines through time from its row in the Layers panel', () => {
    const { context, change } = fakeContext();
    const action = fossilsFeature.mount(context, context).action?.();
    expect(action?.label).toBe('Their tree through time');
    action?.run();
    const update = change.mock.calls[0]?.[0] as (state: ViewState) => ViewState;
    expect(update(on).lineages).toEqual({ group: 'dinosaurs', pick: null });
  });

  it('rings a genus’s finds where the link names one, and says where its nearest are (#309)', async () => {
    const { context, ringed, refresh, asked, records, cards, reader } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    const rex: ViewState = { ...on, ma: 68, finds: { group: 'dinosaurs', pbdb: 38613 } };
    const text = (): string =>
      (shown.deep?.(rex, { ma: rex.ma ?? 0, scale: 'all' })?.note ?? [])
        .map((part) => (typeof part === 'string' ? part : 'text' in part ? part.text : ''))
        .join('');
    text();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    expect(text()).toContain('Its finds: loading…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    // Near 70 Ma: its North American sites.
    expect(text()).toMatch(/Tyrannosaurus, ringed: found at \d+ sites within 2\.5 million years/);
    const sites = ringed.at(-1) as { group: string; sites: readonly unknown[] };
    expect(sites.group).toBe('dinosaurs');
    expect(sites.sites.length).toBeGreaterThan(1);
    const site = records()[0];
    site?.inspect();
    expect(reader.at(-1)?.title).toBe('Tyrannosaurus');
    expect(cards).toHaveLength(0);
    shown.pick?.(site?.id ?? '');
    expect(cards).toEqual(reader);
    // Long before it: none, a way to its nearest, and a way to stop.
    const early = { ...rex, ma: 150 };
    const note = shown.deep?.(early, { ma: 150, scale: 'all' })?.note ?? [];
    const runs = note.flatMap((part) => (typeof part === 'object' && 'run' in part ? [part] : []));
    expect(runs.map((part) => part.text)).toEqual([
      'Browse fossil collections',
      'Go to its nearest finds, 80 million years ago',
      'View on the map through time',
      'Stop marking Tyrannosaurus',
    ]);
    expect(ringed.at(-1)).toEqual({ group: 'dinosaurs', sites: [] });
    runs.at(-3)?.run();
    runs.at(-2)?.run();
    runs.at(-1)?.run();
    const [go, map, stop] = asked();
    expect(go?.(early).ma).toBe(80);
    expect(map?.(early).lineages).toEqual({ group: 'dinosaurs', pick: 38613, at: 150 });
    expect(stop?.(early).finds).toBeNull();
  });

  it('reuses cells and branch pins until their separate boundaries, including on reverse seeks', async () => {
    const { context, drawn, ringed, records, refresh } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    const seek = (ma: number, pbdb = 38613) =>
      shown.deep?.({ ...on, ma, finds: { group: 'dinosaurs', pbdb } }, { ma, scale: 'all' });
    seek(69);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
    });
    seek(69);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    seek(69);
    const pin = records()[0];
    expect(pin?.name).toBe('Tyrannosaurus');
    const updates = ringed.length;
    seek(69.9);
    expect(drawn).toHaveLength(1);
    seek(70);
    expect(drawn).toHaveLength(2);
    seek(72.4);
    expect(ringed).toHaveLength(updates);
    expect(records()[0]).toBe(pin);
    seek(72.5);
    expect(drawn).toHaveLength(2);
    expect(ringed.at(-1)).toEqual({ group: 'dinosaurs', sites: [] });
    expect(records().some((record) => record.lineage === true)).toBe(false);

    const nearest = (ma: number) =>
      seek(ma)?.note?.flatMap((part) =>
        typeof part === 'object' && 'text' in part && part.text.startsWith('Go to its')
          ? [part.text]
          : [],
      );
    expect(nearest(74.9)).toEqual(['Go to its nearest finds, 70 million years ago']);
    expect(nearest(75)).toEqual(['Go to its nearest finds, 80 million years ago']);
    seek(70);
    expect(records()[0]?.name).toBe('Tyrannosaurus');
    seek(70, 38862);
    expect(records()[0]?.name).toBe('Triceratops');
    seek(70, 52775);
    expect(records()[0]?.name).toBe('Dinosauria');
    expect(records().filter((p) => p.lineage === true).length).toBeGreaterThan(5);
    const groupPin = records()[0];
    seek(69.9, 52775);
    expect(records()[0]).toBe(groupPin);
    expect(drawn).toHaveLength(5);
    shown.deep?.({ ...on, dated: 'u-th' }, { ma: 69.9, scale: 'all' });
    expect(records()).toHaveLength(0);
    seek(69.9, 52775);
    expect(records()[0]?.name).toBe('Dinosauria');
    expect(drawn.at(-1)).toEqual(drawn[0]);
  });

  it('says so when the genus to mark is not in its group’s lines', async () => {
    const { context, refresh } = fakeContext();
    const shown = fossilsFeature.mount(context, context);
    const lost: ViewState = { ...on, finds: { group: 'dinosaurs', pbdb: 1 } };
    shown.deep?.(lost, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    // The fossils first, then the genus's group.
    shown.deep?.(lost, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    const note = shown.deep?.(lost, JURASSIC)?.note ?? [];
    expect(note).toContain(' The genus to mark is not among the lines through time.');
    expect(note.some((part) => typeof part === 'object' && 'run' in part)).toBe(true);
  });

  it('says so when the fossils cannot be loaded', async () => {
    const { context, notify } = fakeContext({ failing: true });
    fossilsFeature.mount(context, context).deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the fossils: offline');
    });
  });
});

it('updates the nearest fossil in the middle of a cached empty interval', async () => {
  const group = fossils.groups.find((g) => g.id === 'dinosaurs');
  const counts = [65, 75].map((ma) => [ma, 10, 20, 1, []]);
  const data = { ...fossils, groups: [{ ...group, counts }] };
  const { context, drawn, refresh } = fakeContext({ data });
  const shown = fossilsFeature.mount(context, context);
  const read = (ma: number) => shown.deep?.(on, { ...JURASSIC, ma })?.note;
  read(72);
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledOnce();
  });
  expect(read(72)).toContainEqual(
    expect.objectContaining({ text: 'Go to the nearest finds, 67.5 million years ago' }),
  );
  expect(read(72.5)).toContainEqual(
    expect.objectContaining({ text: 'Go to the nearest finds, 77.5 million years ago' }),
  );
  expect(drawn).toEqual([[]]);
});

it.each([true, false])(
  'handles an empty interval and only offers a jump if there are records elsewhere (%s)',
  async (hasFinds) => {
    const group = fossils.groups.find((g) => g.id === 'dinosaurs');
    const data = {
      ...fossils,
      groups: [{ ...group, counts: hasFinds ? [[70, 10, 20, 1, []]] : [] }],
    };
    const { context, refresh, cards, change, drawn } = fakeContext({ data });
    const shown = fossilsFeature.mount(context, context);
    shown.pick?.('dinosaurs:12.5:22.5');
    expect(cards).toHaveLength(0);
    shown.deep?.(on, JURASSIC);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    const note = shown.deep?.(on, JURASSIC)?.note;
    const jump = note?.find(
      (p) => typeof p === 'object' && 'run' in p && p.text.startsWith('Go to the nearest'),
    );
    if (!hasFinds) {
      expect(jump).toBeUndefined();
      return;
    }
    if (typeof jump !== 'object' || !('run' in jump)) throw new Error('Missing nearest find');
    jump.run();
    const update = change.mock.calls[0]?.[0] as (state: ViewState) => ViewState;
    expect(update(on).ma).toBe(72.5);
    shown.deep?.(on, { ...JURASSIC, ma: 72.5 });
    const [cell] = drawn.at(-1) as { latitude: number; longitude: number }[];
    if (!cell) throw new Error('Missing fossil cell');
    const key = 'dinosaurs:' + String(cell.latitude) + ':' + String(cell.longitude);
    shown.pick?.(key);
    shown.pick?.(key);
    expect(cards).toHaveLength(2);
    expect(cards[0]?.action).toBeUndefined();
    shown.unpick?.();
  },
);
