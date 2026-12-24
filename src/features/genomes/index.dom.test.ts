// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person } from '../../data/genomePeople';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { GlobeCamera } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import type { GenomesDrawn } from './genomeLayer';
import { genomesFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'genomes', true) };
/** The Bronze Age: many genomes sequenced. */
const bronzeAge: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(-2499)) };
const JD = 2451545;

const CARBON = 'radiocarbon on the remains';
const CONTEXT = 'archaeological context';

/** A region with a cave and a mound, one with a shore alone, and one of another time. */
const genomes: AncientGenomes = {
  schemaVersion: 1,
  credit: 'AADR',
  source: 'https://doi.org/10.7910/DVN/FFIDCW',
  version: 'v66.p1',
  cellDegrees: 2,
  peopleChunk: 1000,
  cells: [
    [48, 14],
    [-54, -72],
    [10, 10],
  ],
  groups: ['Lab_label'],
  papers: [
    { name: 'AuthorNature2020', doi: 'https://doi.org/10.1/a', cite: 'Author 2020, Nature' },
  ],
  datings: [CARBON, CONTEXT],
  places: [
    ['A cave, Austria', 48.5, 14.2],
    ['A mound, Austria', 49.9, 15.8],
    ['A shore, Chile', -53.4, -70.9],
    ['A lake, Chad', 11, 11],
  ],
  genomes: [
    [0, 4450, 0, 0, 0, 0],
    [0, 4450, 0, 0, 1, 1],
    [0, 4460, 0, 0, 0, 1],
    [1, 4450, 0, 0, 1, 2],
    [2, 900, 0, 0, 0, 3],
  ],
};
const people: readonly Person[] = genomes.genomes.map(([, , , , dating, place], row) => [
  `I${String(row)}`,
  genomes.places[place]?.[0] ?? '',
  null,
  dating === 0 ? '2560-2460 calBCE (3990±30 BP, Lab-1)' : '2600-2400 BCE',
  genomes.datings[dating] ?? null,
  'female',
  null,
  'H1',
  null,
  null,
  null,
  null,
  null,
  null,
  null,
]);

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(
  options: {
    readonly failing?: boolean;
    readonly travelling?: boolean;
    readonly noPeople?: boolean;
  } = {},
) {
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const calibrated = vi.fn();
  const setCamera = vi.fn<(camera: GlobeCamera) => void>();
  let moved: (camera: { distance: number }, focus: string) => void = () => undefined;
  let view: ViewState = on;
  const change = vi.fn((next: (state: ViewState) => ViewState) => {
    view = next(view);
  });
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      if (options.failing === true) return Promise.reject(new Error('offline'));
      if (!url.includes('people/')) return Promise.resolve(Response.json(genomes));
      if (options.noPeople === true) return Promise.reject(new Error('offline'));
      return Promise.resolve(Response.json({ schemaVersion: 1, first: 0, people }));
    },
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify,
    cards: { show: (card: MarkerCardContent) => cards.push(card) },
    camera: {
      setCamera,
      onCameraChange: (listener: typeof moved) => {
        moved = listener;
      },
    },
    timeline: { travelling: () => options.travelling === true },
    radiocarbon: {
      curves: () => Promise.resolve({ curves: { intcal20: 'north', shcal20: 'south' } }),
    },
    datingCard: { open: calibrated },
    refresh,
    change,
  } as unknown as FeatureContext<Capability>;
  return {
    context,
    drawn,
    cards,
    refresh,
    notify,
    calibrated,
    change,
    setCamera,
    zoomed: (distance: number, focus = 'earth') => {
      moved({ distance }, focus);
    },
    view: () => view,
  };
}

describe('the ancient genomes as a feature', () => {
  it('is shown again when the layers or deep time change', () => {
    expect(genomesFeature.watches(on)).toEqual([on.layers, on.ma, on.dated, on.genomeRegion]);
  });

  it('draws nothing and says nothing while its layer is off, or in deep time', () => {
    const { context, drawn } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(off, JD);
    shown.show?.({ ...on, ma: 100 }, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
  });

  it('stays on the globe while the reader travels through the years, not resting', async () => {
    const { context, drawn, refresh } = fakeContext({ travelling: true });
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(bronzeAge, JD);
    expect((drawn.at(-1) as GenomesDrawn).cells).toHaveLength(2);
    expect(shown.said?.()).toMatch(/genomes dated/);
    // The next year, at once, waits for its turn rather than drawing every frame.
    const before = drawn.length;
    shown.show?.({ ...bronzeAge, time: moveToYear(bronzeAge.time, astronomicalYear(-2400)) }, JD);
    expect(drawn).toHaveLength(before);
  });

  /** The feature shown in the Bronze Age, its file come. */
  async function inTheBronzeAge(options: Parameters<typeof fakeContext>[0] = {}) {
    const fake = fakeContext(options);
    const shown = genomesFeature.mount(fake.context, fake.context);
    shown.show?.(bronzeAge, JD);
    expect(shown.said?.()).toBe('Loading the ancient genomes…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(bronzeAge, JD);
    const last = () => fake.drawn.at(-1) as GenomesDrawn;
    const card = async (count: number): Promise<MarkerCardContent> => {
      await vi.waitFor(() => {
        expect(fake.cards).toHaveLength(count);
      });
      const newest = fake.cards.at(-1);
      if (newest === undefined) throw new Error('no card');
      return newest;
    };
    return { ...fake, shown, last, card };
  }

  it('loads once, then counts the genomes near the year by region', async () => {
    const { shown, drawn, last } = await inTheBronzeAge();
    expect(last().cells.map((cell) => [cell.cell, cell.count])).toEqual([
      [0, 3],
      [1, 1],
    ]);
    expect(last().places).toEqual([]);
    expect(shown.said?.()).toMatch(/genomes dated/);
    // Another moment of the same year draws nothing new.
    shown.show?.(bronzeAge, JD + 0.5);
    expect(drawn).toHaveLength(1);
  });

  it('Given a region with several places, When tapped, Then the globe goes in, marks each, and offers them (#2209)', async () => {
    const { shown, last, card, change, setCamera, view } = await inTheBronzeAge();
    shown.pick?.('0');
    expect((await card(1)).title).toBe('2 places in Austria');
    // A step of its own, so Back returns to the view before.
    expect(change).toHaveBeenCalledWith(expect.anything(), 'step');
    expect(view().genomeRegion).toBe('48,14');
    expect(setCamera).toHaveBeenCalledWith(view().camera);
    expect(view().camera.target.latitude).toBeLessThanOrEqual(49.3);
    shown.show?.({ ...bronzeAge, genomeRegion: '48,14' }, JD);
    expect(last().places.map((place) => place.name)).toEqual([
      'A mound, Austria',
      'A cave, Austria',
    ]);
    // The others are still counted about it.
    expect(last().cells.map((cell) => cell.cell)).toEqual([1]);
    // A place tapped opens its people, with no further step.
    const steps = change.mock.calls.length;
    shown.pick?.('place-0');
    expect((await card(2)).title).toBe('A cave, Austria');
    expect(change).toHaveBeenCalledTimes(steps);
  });

  it('Given a region with one place, When tapped, Then the globe goes in straight to its people', async () => {
    const { shown, card, view } = await inTheBronzeAge();
    shown.pick?.('1');
    expect((await card(1)).title).toBe('A shore, Chile');
    expect(view().genomeRegion).toBe('-54,-72');
  });

  it('Given a region gone in to, When zoomed out past it, Then it is counted again, but not on the way in', async () => {
    const { shown, zoomed, view, last } = await inTheBronzeAge();
    zoomed(3);
    shown.pick?.('0');
    shown.show?.({ ...bronzeAge, genomeRegion: '48,14' }, JD);
    zoomed(2.5);
    expect(view().genomeRegion).toBe('48,14');
    zoomed(1.16);
    zoomed(1.5);
    expect(view().genomeRegion).toBe('48,14');
    zoomed(1.8);
    expect(view().genomeRegion).toBeNull();
    shown.show?.(bronzeAge, JD);
    expect(last().places).toEqual([]);
    expect(last().cells).toHaveLength(2);
  });

  it('Given two places tapped at once, or another marker, Then only the last opens', async () => {
    const { shown, cards, card } = await inTheBronzeAge();
    shown.show?.({ ...bronzeAge, genomeRegion: '48,14' }, JD);
    shown.pick?.('place-0');
    shown.pick?.('place-1');
    expect((await card(1)).title).toBe('A mound, Austria');
    shown.pick?.('place-0');
    shown.unpick?.();
    await Promise.resolve();
    await Promise.resolve();
    expect(cards).toHaveLength(1);
  });

  it('Given nothing there at the year, or a place of no region, Then nothing opens', async () => {
    const { shown, cards, change } = await inTheBronzeAge();
    shown.pick?.('2');
    shown.pick?.('99999');
    shown.pick?.('place-0');
    await Promise.resolve();
    expect(cards).toEqual([]);
    expect(change).not.toHaveBeenCalled();
  });

  it('Given a place, Then its card says how its people were dated, radiocarbon carrying an age across the curve (#1485)', async () => {
    const { shown, cards, card, calibrated } = await inTheBronzeAge();
    shown.show?.({ ...bronzeAge, genomeRegion: '48,14' }, JD);
    shown.pick?.('place-1');
    const steps = (await card(1)).related ?? [];
    expect(steps.map((step) => step.explain)).toEqual([
      '1 of the 2 people here',
      '1 of the 2 people here',
    ]);
    steps.find((step) => step.label.endsWith('Radiocarbon'))?.run();
    const method = cards.at(-1);
    expect(method?.facts.find(([label]) => label === 'As the source puts it')?.[1]).toBe(
      'radiocarbon on the remains (Allen Ancient DNA Resource)',
    );
    method?.action?.run();
    await vi.waitFor(() => {
      expect(calibrated).toHaveBeenCalledOnce();
    });
    method?.related?.find((step) => step.label.startsWith('Carry I2'))?.run();
    await vi.waitFor(() => {
      expect(calibrated).toHaveBeenCalledTimes(2);
    });
  });

  it('Given radiocarbon picked from a method card, Then only the genomes it dated are counted and carded, said so, with every genome again (#1485)', async () => {
    const { shown, cards, card, last, view } = await inTheBronzeAge();
    expect(shown.action?.()).toBeNull();
    shown.show?.({ ...bronzeAge, genomeRegion: '48,14' }, JD);
    shown.pick?.('place-1');
    (await card(1)).related?.find((step) => step.label.endsWith('Radiocarbon'))?.run();
    cards
      .at(-1)
      ?.related?.find((step) => step.label === 'Show only what Radiocarbon dated')
      ?.run();
    expect(view().dated).toBe('radiocarbon');
    shown.show?.({ ...bronzeAge, dated: 'radiocarbon', genomeRegion: '48,14' }, JD);
    expect(last().cells).toEqual([]);
    expect(last().places.map((place) => place.rows)).toEqual([[0], [2]]);
    expect(shown.said?.()).toMatch(/ Only the genomes dated by Radiocarbon: 3 in all\.$/);
    // And every genome again, from the Layers panel.
    const again = shown.action?.();
    expect(again?.label).toBe('Show every genome again');
    again?.run();
    expect(view().dated).toBeNull();
  });

  it('opens a place’s card without its people when they cannot be had', async () => {
    const { shown, card } = await inTheBronzeAge({ noPeople: true });
    shown.pick?.('1');
    const opened = await card(1);
    expect(opened.title).toBe('A shore, Chile');
    expect(opened.related).toBeUndefined();
  });

  it('opens no card before the genomes load', () => {
    const { context, cards } = fakeContext();
    genomesFeature.mount(context, context).pick?.('1');
    expect(cards).toEqual([]);
  });

  it('says so when the genomes cannot be loaded, waits on its chip, and tries again from there (#762)', async () => {
    const { context, notify } = fakeContext({ failing: true });
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the ancient genomes: offline');
    });
    shown.show?.(bronzeAge, JD);
    expect(shown.said?.()).toBe('Could not load the ancient genomes.');
    expect(notify).toHaveBeenCalledOnce();
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledTimes(2);
    });
  });
});
