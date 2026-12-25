// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import genomes from '../../../public/data/genomes/aadr.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { genomesFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'genomes', true) };
/** The Bronze Age: many genomes sequenced. */
const bronzeAge: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(-2499)) };
const JD = 2451545;

/** The whole of what a card says in its own part, in the page. */
function read(card: MarkerCardContent | undefined): HTMLElement {
  const body = document.createElement('div');
  body.append(...(card?.guide ?? []));
  return body;
}

/** From a region's card to its first place's, or the card itself where it has one place. */
function toPlace(cards: readonly MarkerCardContent[]): MarkerCardContent {
  read(cards.at(-1)).querySelector<HTMLButtonElement>('.genome-places button')?.click();
  const card = cards.at(-1);
  if (card === undefined) throw new Error('no card');
  return card;
}

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(
  options: {
    readonly failing?: boolean;
    readonly travelling?: boolean;
    readonly noPeople?: boolean;
  } = {},
) {
  const drawn: unknown[] = [];
  const keys: HTMLElement[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const calibrated = vi.fn();
  let view: ViewState = on;
  const change = vi.fn((next: (state: ViewState) => ViewState) => {
    view = next(view);
  });
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      if (options.failing === true) return Promise.reject(new Error('offline'));
      const people = /people\/(\d+)\.json$/.exec(url)?.[1];
      if (people === undefined) return Promise.resolve(new Response(JSON.stringify(genomes)));
      if (options.noPeople === true) return Promise.reject(new Error('offline'));
      const file = join('public/data/genomes/people', `${people}.json`);
      return Promise.resolve(new Response(readFileSync(file, 'utf8')));
    },
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify,
    overPage: { add: (element: HTMLElement) => keys.push(element) },
    cards: { show: (card: MarkerCardContent) => cards.push(card) },
    timeline: { travelling: () => options.travelling === true },
    radiocarbon: {
      curves: () => Promise.resolve({ curves: { intcal20: 'north', shcal20: 'south' } }),
    },
    datingCard: { open: calibrated },
    refresh,
    change,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, keys, cards, refresh, notify, calibrated, change, view: () => view };
}

describe('the ancient genomes as a feature', () => {
  it('is shown again when the layers or deep time change', () => {
    expect(genomesFeature.watches(on)).toEqual([on.layers, on.ma, on.dated, on.mode, on.focus]);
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
    const cells = drawn.at(-1) as readonly unknown[] | null;
    expect(cells?.length).toBeGreaterThan(10);
    expect(shown.said?.()).toMatch(/DNA read from [\d,]+ people, dated/);
    // The next year, at once, waits for its turn rather than drawing every frame.
    const before = drawn.length;
    shown.show?.({ ...bronzeAge, time: moveToYear(bronzeAge.time, astronomicalYear(-2400)) }, JD);
    expect(drawn).toHaveLength(before);
  });

  it('loads once, then counts the genomes near the year by region, each to tap', async () => {
    const { context, drawn, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    expect(shown.said?.()).toBe('Loading the ancient genomes…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(bronzeAge, JD);
    const cells = drawn[0] as readonly { cell: number; count: number }[];
    expect(cells.length).toBeGreaterThan(10);
    expect(shown.said?.()).toMatch(/DNA read from [\d,]+ people, dated/);
    // Another moment of the same year draws nothing new.
    shown.show?.(bronzeAge, JD + 0.5);
    expect(drawn).toHaveLength(1);

    const first = cells[0];
    if (first === undefined) throw new Error('no cell');
    shown.pick?.(String(first.cell));
    // The card waits for the people of the region, then lists them.
    await vi.waitFor(() => {
      expect(cards).toHaveLength(1);
    });
    // Its places to choose from, each its people; and the way back.
    const region = cards[0];
    expect(region?.title).toMatch(/^\d+ places in /);
    const place = toPlace(cards);
    expect(cards).toHaveLength(2);
    expect(read(place).textContent).toMatch(/whose DNA has been read/);
    read(place).querySelector<HTMLButtonElement>('.genome-back')?.click();
    expect(cards.at(-1)).toBe(region);
    // Tapped twice at once, only the last opens; again later, from the files kept.
    const second = cells[1];
    if (second === undefined) throw new Error('no second cell');
    shown.pick?.(String(first.cell));
    shown.pick?.(String(second.cell));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(4);
    });
    expect(cards[3]?.title).not.toBe(region?.title);
    // Another marker picked meanwhile: the card still loading does not open.
    shown.pick?.(String(first.cell));
    shown.unpick?.();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(cards).toHaveLength(4);
    // A region with nothing near the year opens nothing.
    shown.pick?.('99999');
  });

  it('Given a Bronze Age region, Then its card says how its people were dated, radiocarbon carrying an age across the curve (#1485)', async () => {
    const { context, drawn, cards, refresh, calibrated } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(bronzeAge, JD);
    // The region with the most genomes: some dated by radiocarbon on the remains, surely.
    const cells = [...(drawn[0] as readonly { cell: number; count: number }[])].sort(
      (a, b) => b.count - a.count,
    );
    shown.pick?.(String(cells[0]?.cell));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(1);
    });
    const steps = toPlace(cards).related ?? [];
    expect(steps.map((step) => step.label)).toContain('How was this dated? Radiocarbon');
    const how = steps.filter((step) => step.label.startsWith('How was this dated?'));
    expect(how.every((step) => step.explain.endsWith('people here'))).toBe(true);
    steps.find((step) => step.label.endsWith('Radiocarbon'))?.run();
    const method = cards.at(-1);
    expect(method?.facts.find(([label]) => label === 'As the source puts it')?.[1]).toMatch(
      /radiocarbon on the remains.*\(Allen Ancient DNA Resource\)$/,
    );
    method?.action?.run();
    await vi.waitFor(() => {
      expect(calibrated).toHaveBeenCalledOnce();
    });
  });

  it('Given radiocarbon picked from a method card, Then only the genomes it dated are counted and carded, said so, with every genome again (#1485)', async () => {
    const { context, drawn, cards, refresh, view } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(bronzeAge, JD);
    const every = drawn.at(-1) as readonly { cell: number; count: number }[];
    expect(shown.action?.()).toBeNull();
    // From a region's card, radiocarbon's method card, and its step.
    const top = [...every].sort((a, b) => b.count - a.count)[0];
    shown.pick?.(String(top?.cell));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(1);
    });
    toPlace(cards)
      .related?.find((step) => step.label.endsWith('Radiocarbon'))
      ?.run();
    const only = cards.at(-1)?.related?.find((step) => step.label.startsWith('Show only'));
    expect(only?.label).toBe('Show only what Radiocarbon dated');
    only?.run();
    expect(view().dated).toBe('radiocarbon');
    shown.show?.({ ...bronzeAge, dated: 'radiocarbon' }, JD);
    const dated = drawn.at(-1) as readonly { cell: number; count: number }[];
    const total = (cells: readonly { count: number }[]) =>
      cells.reduce((sum, cell) => sum + cell.count, 0);
    expect(total(dated)).toBeGreaterThan(0);
    expect(total(dated)).toBeLessThan(total(every));
    expect(shown.said?.()).toMatch(/ Only the genomes dated by Radiocarbon: [\d,]+ in all\.$/);
    // A region's card then holds only the people radiocarbon dated.
    const opened = cards.length;
    shown.pick?.(String(dated[0]?.cell));
    await vi.waitFor(() => {
      expect(cards.length).toBeGreaterThan(opened);
    });
    const steps = toPlace(cards).related ?? [];
    expect(steps.map((step) => step.label)).not.toContain(
      'How was this dated? Archaeological context',
    );
    // And every genome again, from the Layers panel.
    const again = shown.action?.();
    expect(again?.label).toBe('Show every genome again');
    again?.run();
    expect(view().dated).toBeNull();
  });

  it('opens a region’s card without its people when they cannot be had', async () => {
    const { context, drawn, cards, refresh } = fakeContext({ noPeople: true });
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(bronzeAge, JD);
    const cells = drawn[0] as readonly { cell: number }[];
    shown.pick?.(String(cells[0]?.cell));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(1);
    });
    expect(read(cards[0]).textContent).toContain('could not be loaded');
    expect(cards[0]?.links.at(-1)?.label).toBe('Allen Ancient DNA Resource');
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

  it('Given a region’s card, When who was here earlier is asked, Then the globe goes there and its card opens (#2213)', async () => {
    const { context, drawn, cards, refresh, change, view } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(bronzeAge, JD);
    const cells = drawn[0] as readonly { cell: number }[];
    shown.pick?.(String(cells[0]?.cell));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(1);
    });
    const label = 'Who was here earlier?';
    const step = cards[0]?.related?.find((each) => each.label === label);
    // On a place's card too, before how its people were dated, and after coming back to it.
    const place = toPlace(cards);
    expect(place.related?.map((each) => each.label)).toContain(label);
    place.related?.find((each) => each.label.startsWith('How was this dated?'))?.run();
    cards
      .at(-1)
      ?.related?.find((each) => each.label === `Back to ${place.title}`)
      ?.run();
    expect(cards.at(-1)?.related?.map((each) => each.label)).toContain(label);
    const before = cards.length;
    step?.run();
    expect(change).toHaveBeenCalledWith(expect.any(Function), 'step');
    expect(view().time.date.year).toBeLessThan(-2499);
    await vi.waitFor(() => {
      expect(cards).toHaveLength(before + 1);
    });
    expect(cards.at(-1)?.related?.map((each) => each.label)).toContain('Who was here later?');
  });
});
