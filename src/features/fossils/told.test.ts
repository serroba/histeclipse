import { describe, expect, it, vi } from 'vitest';

import fossilsFile from '../../../public/data/fossils.json';
import pictures from '../../../public/data/fossil-pictures.json';
import { fossilsAt, FossilsSchema } from '../../data/fossils';
import { parse } from 'valibot';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { FeatureContext } from '../feature';
import { lineageSites } from './mapRecords';
import { cellKey, fossilTeller, type FOSSIL_NEEDS, type FossilsNow } from './told';

const fossils = parse(FossilsSchema, fossilsFile);
const at = fossilsAt(fossils, 68);
const cell = at.cells.find(({ group, genera }) => group === 'dinosaurs' && genera.length > 0);
if (cell === undefined) throw new Error('no dinosaurs 68 million years ago');
const KEY = cellKey(cell);
const SPOTS = [{ id: KEY, point: cell }];

/** The teller over a view of its own, with what it says and where. */
function teller(options: { readonly offline?: boolean; readonly now?: Partial<FossilsNow> } = {}) {
  let view: ViewState = { ...defaultViewState(new Date('2026-01-01T00:00:00Z')), ma: 68 };
  const corner: MarkerCardContent[] = [];
  const reader: MarkerCardContent[] = [];
  const page = { told: false, reading: false };
  const unfold = vi.fn();
  const select = vi.fn();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: () =>
      options.offline === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(pictures))),
    notify,
    cards: {
      atlas: { select, offer: vi.fn() },
      unfold,
      tell: (_by: string, thing: Thing | null) => {
        page.told = thing !== null;
        if (thing !== null && 'card' in thing) corner.push(thing.card);
      },
      show: (card: MarkerCardContent) => {
        page.reading = true;
        reader.push(card);
      },
      open: () => page.reading,
    },
    tree: { openLineages: vi.fn() },
    camera: { setCamera: vi.fn() },
    timeline: { playing: () => false },
    change: (update: (state: ViewState) => ViewState) => {
      view = update(view);
    },
  } as unknown as FeatureContext<(typeof FOSSIL_NEEDS)[number]>;
  const now: FossilsNow = { fossils, at, sites: [], ma: 68, temperatureOn: false, ...options.now };
  const tells = fossilTeller(context, () => now);
  const camera = (): GlobeCamera => view.camera;
  tells.keep(camera(), SPOTS);
  return { ...tells, corner, reader, page, unfold, select, notify, camera };
}

describe('the fossils told of in the view', () => {
  it('Given a cell tapped, Then the view flies to it, and lets it go as it draws back', async () => {
    const { go, keep, corner, page, camera, select } = teller();
    expect(go(KEY)).toBe(true);
    expect(camera()).toMatchObject({ target: cell, distance: 1.5 });
    expect(select).toHaveBeenCalledWith(KEY);
    await vi.waitFor(() => {
      expect(corner.at(-1)?.image).toBeDefined();
    });
    keep(camera(), SPOTS);
    expect(page.told).toBe(true);
    keep({ ...camera(), distance: 3 }, SPOTS);
    expect(page.told).toBe(false);
    expect(go('no:such:cell')).toBe(false);
  });

  it('Given the tree entered from a cell, Then the corner is left to the tree', () => {
    const { go, corner, page, unfold } = teller();
    go(KEY);
    corner.at(-1)?.action?.run();
    expect(unfold).toHaveBeenCalledWith('dinosaurs', cell.genera[0]?.[0], cell);
    expect(page.told).toBe(false);
  });

  it('Given the fossil explorer, Then a cell is read in its own reader, and the view stays', async () => {
    const { read, unread, reader, corner, page, unfold, camera } = teller();
    const before = camera();
    read('no:such:cell');
    read(KEY);
    await vi.waitFor(() => {
      expect(reader).toHaveLength(2);
    });
    expect(reader[1]?.image).toBeDefined();
    expect(corner).toHaveLength(0);
    expect(camera()).toBe(before);
    // How it was dated, and back.
    reader[1]?.related?.[0]?.run();
    expect(reader.at(-1)?.title).toMatch(/^How was this dated/);
    reader.at(-1)?.related?.[0]?.run();
    expect(camera()).toBe(before);
    reader.at(-1)?.related?.at(-1)?.run();
    expect(reader.at(-1)?.title).toBe(reader[1]?.title);
    reader.at(-1)?.action?.run();
    expect(unfold).toHaveBeenCalledOnce();
    unread();
    expect(page.told).toBe(false);
  });

  it('Given its pictures come late, Then a step open in the explorer, or a reader closed, is left be', async () => {
    const aside = teller();
    aside.read(KEY);
    aside.reader[0]?.related?.[0]?.run();
    const closed = teller();
    closed.read(KEY);
    closed.unread();
    const shut = teller();
    shut.read(KEY);
    shut.page.reading = false;
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(aside.reader).toHaveLength(2);
    expect(closed.reader).toHaveLength(1);
    expect(shut.reader).toHaveLength(1);
  });

  it('Given its pictures do not load, Then it says so and offers them again, and the cell is told of', async () => {
    const { go, corner, notify } = teller({ offline: true });
    go(KEY);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(
        'Could not load the fossils’ pictures: offline',
        expect.any(Function),
      );
    });
    expect(corner.at(-1)?.title).toContain('70–65 million years ago');
  });

  it('tells of a site of the genus ringed, with its way into the tree', () => {
    const site = { ma: 70, latitude: 50, longitude: -80, finds: 1 };
    const sites = lineageSites(
      {
        name: 'Tyrannosaurus',
        genus: true,
        finds: { group: 'dinosaurs', sites: [site] },
        note: [],
      },
      { group: 'dinosaurs', pbdb: 38613 },
      vi.fn(),
    );
    const { go, keep, corner, camera, unfold } = teller({ now: { sites } });
    keep(camera(), sites);
    expect(go(sites[0]?.id ?? '')).toBe(true);
    expect(corner.at(-1)).toMatchObject({
      title: 'Tyrannosaurus',
      facts: [['Fossil record', '1 find'], {}, {}],
    });
    corner.at(-1)?.action?.run();
    expect(unfold).toHaveBeenCalledWith('dinosaurs', 'Tyrannosaurus', site);
  });

  it('has nothing to tell before the fossils load', () => {
    const { go, corner } = teller({ now: { at: null } });
    expect(go(KEY)).toBe(false);
    expect(corner).toHaveLength(0);
  });
});
