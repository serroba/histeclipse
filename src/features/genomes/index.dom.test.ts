// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import genomes from '../../../public/data/genomes/aadr.json';
import { parseViewState } from '../../state/url';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { genomeStories } from '../explore/genomeStories';
import { genomesFeature } from '.';
import { STORIES } from './storyDestinations';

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
  let closed = false;
  const setCamera = vi.fn();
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
    cards: { show: (card: MarkerCardContent) => cards.push(card), open: () => !closed },
    camera: { setCamera },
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
    keys,
    cards,
    refresh,
    notify,
    calibrated,
    change,
    setCamera,
    close: () => (closed = true),
    view: () => view,
  };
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

  /** From the Bronze Age's fullest region to its first place's lines, and the first of those. */
  async function toLines(options: { readonly noPeople?: boolean } = {}) {
    const fake = fakeContext(options);
    const { context, drawn, cards, refresh } = fake;
    const shown = genomesFeature.mount(context, context);
    shown.show?.(bronzeAge, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(bronzeAge, JD);
    shown.pick?.(String((drawn[0] as readonly { cell: number }[])[0]?.cell));
    await vi.waitFor(() => {
      expect(cards).toHaveLength(1);
    });
    const place = toPlace(cards);
    const step = place.related?.find((each) => each.label.startsWith('Who else had'));
    return { ...fake, shown, place, step };
  }
  const last = (cards: readonly MarkerCardContent[]) => read(cards.at(-1));
  const press = (cards: readonly MarkerCardContent[], selector: string) =>
    last(cards).querySelector<HTMLButtonElement>(selector)?.click();

  it('Given a place, When a line its people have is followed, Then others’ places are listed, one to go to, with every way back (#2213)', async () => {
    const { cards, place, step, setCamera, change } = await toLines();
    step?.run();
    expect(cards.at(-1)?.title).toBe('Maternal and paternal lines');
    press(cards, '.genome-places button');
    expect(last(cards).textContent).toContain('Looking for others who had it…');
    await vi.waitFor(() => {
      expect(last(cards).textContent).toMatch(/other places?, dated 2750–2250 BCE/);
    });
    const line = cards.at(-1);
    expect(line?.title).toMatch(/^Maternal line [A-Z]/);
    expect(last(cards).textContent).toContain('does not make them close family');
    const name = last(cards).querySelector('.genome-places button')?.textContent;
    expect(name).not.toBe(place.title);
    press(cards, '.genome-places button');
    expect(change).toHaveBeenCalledWith(expect.any(Function), 'step');
    expect(setCamera).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(cards.at(-1)?.title).toBe(name);
    });
    press(cards, '.genome-back');
    expect(cards.at(-1)).toBe(line);
    press(cards, '.genome-back');
    expect(cards.at(-1)?.title).toBe('Maternal and paternal lines');
    press(cards, '.genome-back');
    expect(cards.at(-1)?.title).toBe(place.title);
  });

  it('Given a line being looked for, When the card is closed or left, Then nothing opens late', async () => {
    const left = await toLines();
    left.step?.run();
    press(left.cards, '.genome-places button');
    press(left.cards, '.genome-back');
    const closed = await toLines();
    closed.step?.run();
    press(closed.cards, '.genome-places button');
    closed.close();
    const [before, after] = [left.cards.length, closed.cards.length];
    await new Promise((done) => setTimeout(done, 150));
    expect([left.cards.length, closed.cards.length]).toEqual([before, after]);
  });

  const pressNamed = (cards: readonly MarkerCardContent[], name: string) => {
    const buttons = [...last(cards).querySelectorAll('button')];
    buttons.find((button) => button.textContent.includes(name))?.click();
  };
  const farming: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(-4699)) };

  it('Given Explore names a story, Then it is told step by step, before the genomes load, and ends with its people (#2213)', async () => {
    const { context, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(farming, JD);
    shown.pick?.('story:gurgy');
    expect(cards.at(-1)?.title).toBe('Seven generations at Gurgy');
    expect(last(cards).textContent).toContain('1 of 8');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(farming, JD);
    pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('How do we know?');
    pressNamed(cards, 'Back');
    expect(last(cards).textContent).toContain('1 of 8');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('What DNA can’t tell us');
    pressNamed(cards, 'Meet the people');
    await vi.waitFor(() => {
      expect(cards.at(-1)?.title).toBe('Gurgy Les Noisats, France');
    });
    // The way back is to the step it was left at; and its card offers the story from the start.
    press(cards, '.genome-back');
    expect(last(cards).textContent).toContain('8 of 8');
    pressNamed(cards, 'Meet the people');
    await vi.waitFor(() => {
      expect(cards.at(-1)?.title).toBe('Gurgy Les Noisats, France');
    });
    pressNamed(cards, 'Read the story');
    expect(last(cards).textContent).toContain('1 of 8');
    pressNamed(cards, '← Gurgy');
    expect(cards.at(-1)?.title).toBe('Gurgy Les Noisats, France');
  });

  it('Given its people are not on the globe, When a story ends, Then it does not offer to meet them', async () => {
    const { context, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.pick?.('story:nowhere');
    expect(cards).toHaveLength(0);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    shown.pick?.('story:gurgy');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('8 of 8');
    expect(last(cards).textContent).not.toContain('Meet the people');
  });

  it('Given a story has ended, When the other one is chosen, Then the globe goes to its place and time, and it ends with its own people (#2213)', async () => {
    const { context, cards, refresh, change } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(farming, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(farming, JD);
    shown.pick?.('story:gurgy');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    pressNamed(cards, 'Another story');
    expect(cards.at(-1)?.title).toBe('A family traced through its women');
    expect(last(cards).textContent).toContain('1 of 8');
    const there = change.mock.lastCall?.[0](farming) ?? farming;
    expect(there.time.date.year).toBe(-49);
    expect(there.camera.target.longitude).toBe(-3);
    shown.show?.(there, JD);
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    pressNamed(cards, 'Meet the people');
    await vi.waitFor(() => {
      expect(cards.at(-1)?.title).toBe('Winterbourne Kingston, United Kingdom');
    });
  });

  it('Given researchers disagree, When the plague’s story is told, Then each view stands beside the other, and each study is credited (#2213)', () => {
    const { context, cards } = fakeContext();
    genomesFeature.mount(context, context).pick?.('story:fralsegarden');
    for (let step = 1; step < 6; step += 1) pressNamed(cards, 'Next');
    const asides = [...last(cards).querySelectorAll('.genome-story-aside strong')];
    expect(asides.map((aside) => aside.textContent)).toEqual([
      'The team that found it',
      'Another team',
      'Far away, in Siberia,',
    ]);
    expect(cards.at(-1)?.links).toHaveLength(3);
  });

  it('Given the tomb of four mothers, When its story ends, Then the study and the caution are credited, and it leads on to the next story (#2213)', async () => {
    const { context, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(farming, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(farming, JD);
    shown.pick?.('story:hazleton-north');
    expect(last(cards).textContent).toContain('A tomb with two sides');
    expect(cards.at(-1)?.links).toHaveLength(2);
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('What DNA can’t tell us');
    pressNamed(cards, 'Another story');
    expect(last(cards).textContent).toContain('1 of 8');
    expect(cards.at(-1)?.title).toBe('A family buried with care');
  });

  it('Given nobody knows who killed the family at Koszyce, When its story is told, Then the studies stand side by side, and each is credited (#2213)', () => {
    const { context, cards } = fakeContext();
    genomesFeature.mount(context, context).pick?.('story:koszyce');
    for (let step = 1; step < 6; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('Nobody knows');
    expect(last(cards).querySelectorAll('.genome-story-aside')).toHaveLength(2);
    expect(cards.at(-1)?.links).toHaveLength(3);
  });

  it('Given the story of a Swahili town, When it ends, Then it has said what DNA cannot, credits its sources, and leads on to the next (#2213)', async () => {
    const { context, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(farming, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(farming, JD);
    shown.pick?.('story:mtwapa');
    expect(cards.at(-1)?.links).toHaveLength(2);
    for (let step = 1; step < 7; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('whether the women had a choice');
    pressNamed(cards, 'Next');
    pressNamed(cards, 'Another story');
    expect(cards.at(-1)?.title).toBe('The dead beneath the floor');
  });

  it('Given the story of the dead beneath the floor, When it ends, Then each study behind its changed answer is credited, and it leads on to the next (#2213)', async () => {
    const { context, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.show?.(farming, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(farming, JD);
    shown.pick?.('story:catalhoyuk');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('More DNA could change the answer again');
    expect(cards.at(-1)?.links).toHaveLength(4);
    pressNamed(cards, 'Another story');
    expect(cards.at(-1)?.title).toBe('Strangers at a mountain lake');
  });

  it('Given two groups who died a thousand years apart, When their story ends, Then each is met in its own time, and it leads on to the next (#2213)', async () => {
    const { context, cards, refresh, change } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    const early: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(800)) };
    shown.show?.(early, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(early, JD);
    shown.pick?.('story:roopkund');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    pressNamed(cards, 'Meet the people of 1800 CE');
    await vi.waitFor(() => {
      expect(last(cards).textContent).toContain('15 people');
    });
    const later = change.mock.lastCall?.[0](early) ?? early;
    expect(later.time).toEqual(moveToYear(on.time, astronomicalYear(1800)));
    press(cards, '.genome-back');
    pressNamed(cards, 'Meet the people of 800 CE');
    await vi.waitFor(() => {
      expect(last(cards).textContent).toContain('23 people');
    });
    press(cards, '.genome-back');
    pressNamed(cards, 'Another story');
    expect(cards.at(-1)?.title).toBe('Two cemeteries on the Nile');
  });

  it('Given the genomes have not loaded, When a story told of two times ends, Then it offers nobody to meet and nowhere to go yet (#2213)', () => {
    const { context, cards } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    shown.pick?.('story:roopkund');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('8 of 8');
    expect(last(cards).textContent).not.toMatch(/Meet the people|Another story/);
  });

  it('Given only what archaeology dated is counted, When a story told of two times ends, Then only the time with someone so dated is offered (#2213)', async () => {
    const { context, cards, refresh } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    const early: ViewState = {
      ...on,
      time: moveToYear(on.time, astronomicalYear(800)),
      dated: 'context',
    };
    shown.show?.(early, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(early, JD);
    shown.pick?.('story:roopkund');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('Meet the people of 1800 CE');
    expect(last(cards).textContent).not.toContain('Meet the people of 800 CE');
  });

  // Independent of both registries. In reading order so we can follow “Another story” too.
  const stories: readonly {
    entry: string;
    question: string;
    id: string;
    year: number;
    title: string;
    sources: string[];
    steps: number;
    meetings: { place: string; people: number; choice?: string; year?: number }[];
  }[] = [
    {
      entry: 'gurgy-story',
      question: 'Who was in a family 6,700 years ago?',
      id: 'gurgy',
      year: -4699,
      title: 'Seven generations at Gurgy',
      sources: ['Rivollat'],
      steps: 8,
      meetings: [{ place: 'Gurgy Les Noisats, France', people: 102 }],
    },
    {
      entry: 'winterborne-story',
      question: 'Did husbands once move in with their wives’ families?',
      id: 'winterborne-kingston',
      year: -49,
      title: 'A family traced through its women',
      sources: ['Cassidy'],
      steps: 8,
      meetings: [{ place: 'Winterbourne Kingston, United Kingdom', people: 47 }],
    },
    {
      entry: 'avar-neighbours-story',
      question: 'Can neighbours live alike but have different ancestors?',
      id: 'avar-neighbours',
      year: 730,
      title: 'Neighbours with different ancestors',
      sources: ['Wang'],
      steps: 8,
      meetings: [
        { choice: 'Leobersdorf', place: 'Leobersdorf, Austria', people: 136 },
        { choice: 'Mödling', place: 'Mödling-An der Goldenen Stiege, Austria', people: 447 },
      ],
    },
    {
      entry: 'fralsegarden-story',
      question: 'Did plague end a farming community 5,000 years ago?',
      id: 'fralsegarden',
      year: -2999,
      title: 'A family tomb and an ancient plague',
      sources: ['Seersholm', 'Oumarou Hama', 'Macleod'],
      steps: 8,
      meetings: [{ place: 'Frälsegården, Sweden', people: 47 }],
    },
    {
      entry: 'hazleton-north-story',
      question: 'Did mothers decide your place in a tomb 5,700 years ago?',
      id: 'hazleton-north',
      year: -3649,
      title: 'One tomb, four mothers',
      sources: ['Fowler', 'Cveček'],
      steps: 8,
      meetings: [{ place: 'Hazleton North, United Kingdom', people: 33 }],
    },
    {
      entry: 'koszyce-story',
      question: 'Who were the 15 people buried together 4,900 years ago?',
      id: 'koszyce',
      year: -2869,
      title: 'A family buried with care',
      sources: ['Schroeder', 'Włodarczak', 'Konopka'],
      steps: 8,
      meetings: [{ place: 'Koszyce-3, Poland', people: 14 }],
    },
    {
      entry: 'mtwapa-story',
      question: 'Where did the families of a Swahili town come from?',
      id: 'mtwapa',
      year: 1500,
      title: 'A Swahili town and its families',
      sources: ['Brielle', 'Kusimba'],
      steps: 8,
      meetings: [{ place: 'Mtwapa, Kenya', people: 38 }],
    },
    {
      entry: 'catalhoyuk-story',
      question: 'Who was buried beneath your floor 8,500 years ago?',
      id: 'catalhoyuk',
      year: -6549,
      title: 'The dead beneath the floor',
      sources: ['Yüncü', 'preprint', 'Yaka', 'Chyleński'],
      steps: 8,
      meetings: [{ place: 'Çatalhöyük, Turkey', people: 107 }],
    },
    {
      entry: 'roopkund-story',
      question: 'Why did hundreds of people die at a lake in the Himalayas?',
      id: 'roopkund',
      year: 800,
      title: 'Strangers at a mountain lake',
      sources: ['Harney'],
      steps: 8,
      meetings: [
        { choice: '800 CE', place: 'Roopkund, India', year: 800, people: 23 },
        { choice: '1800 CE', place: 'Roopkund, India', year: 1800, people: 15 },
      ],
    },
    {
      entry: 'kulubnarti-story',
      question: 'Why did one community on the Nile have two cemeteries?',
      id: 'kulubnarti',
      year: 800,
      title: 'Two cemeteries on the Nile',
      sources: ['Sirak'],
      steps: 8,
      meetings: [
        { choice: 'the island cemetery', place: 'Kulubnarti 21-S-46, Sudan', people: 39 },
        { choice: 'the mainland cemetery', place: 'Kulubnarti 21-R-2, Sudan', people: 26 },
      ],
    },
    {
      entry: 'la-caleta-story',
      question: 'Who lived in the Caribbean before Columbus?',
      id: 'la-caleta',
      year: 1100,
      title: 'Cousins across the sea',
      sources: ['Fernandes'],
      steps: 8,
      meetings: [{ place: 'La Caleta, Dominican Republic', people: 50 }],
    },
    {
      entry: 'log-coffins-story',
      question: 'Who was laid to rest in giant wooden coffins in Thailand’s caves?',
      id: 'log-coffins',
      year: 330,
      title: 'Coffins in the caves',
      sources: ['Carlhoff'],
      steps: 8,
      meetings: [
        { choice: 'Yappa Nhae', place: 'Yappa Nhae 2, Thailand', people: 26 },
        { choice: 'Tham Lod', place: 'Tham Lod cave, Thailand', people: 3 },
      ],
    },
  ];

  it('has a case for every Explore entry and every genome story (#2473)', () => {
    const entries = genomeStories(() => vi.fn());
    expect(entries.map(({ id }) => id).sort()).toEqual(stories.map(({ entry }) => entry).sort());
    expect(STORIES.map(({ id }) => id).sort()).toEqual(stories.map(({ id }) => id).sort());
  });

  it.each(stories)('from Explore to $id, its people and back (#2473)', async (story) => {
    const { context, cards, refresh, change, view } = fakeContext();
    const shown = genomesFeature.mount(context, context);
    const visit = vi.fn<(query: string, marker?: string) => void>();
    const entries = genomeStories((query, marker) => () => {
      visit(query, marker);
    });
    const entry = entries.find(({ id }) => id === story.entry);
    expect(entry?.topics).toContain('people');
    expect(entry?.questions).toContain(story.question);
    expect(entry?.label).toBe(story.title);
    entry?.open();
    const [query, marker] = visit.mock.calls[0] ?? [];
    expect(marker).toBe(`genome:story:${story.id}`);
    const state = parseViewState(query ?? '', new Date('2026-01-01T00:00:00Z')).state;
    expect(state.time.date.year).toBe(story.year);
    expect(state.layers.has('genomes')).toBe(true);
    change(() => state);
    shown.show?.(view(), JD);
    await vi.waitFor(
      () => {
        expect(refresh).toHaveBeenCalled();
      },
      { interval: 1 },
    );
    shown.show?.(view(), JD);
    shown.pick?.(marker?.slice('genome:'.length) ?? '');
    expect(cards.at(-1)?.title).toBe(story.title);
    const links = cards.at(-1)?.links;
    expect(links).toHaveLength(story.sources.length);
    story.sources.forEach((source, index) => {
      expect(links?.[index]?.label).toContain(source);
      expect(links?.[index]?.href).toMatch(/^https:\/\//);
    });
    for (let step = 1; step <= story.steps; step += 1) {
      if (step > 1) pressNamed(cards, 'Next');
      expect(last(cards).querySelector('.genome-story-at')?.textContent).toBe(
        `${String(step)} of ${String(story.steps)}`,
      );
    }
    const meetings = story.meetings.map(({ choice, ...destination }) => ({
      ...destination,
      label: choice === undefined ? 'Meet the people' : `Meet the people of ${choice}`,
    }));
    const offered = [...last(cards).querySelectorAll('button')]
      .map((button) => button.textContent)
      .filter((label) => label.startsWith('Meet the people'));
    expect(offered).toEqual(meetings.map(({ label }) => label));
    for (const { label, place, people, year } of meetings) {
      pressNamed(cards, label);
      await vi.waitFor(
        () => {
          expect(cards.at(-1)?.title).toBe(place);
        },
        { interval: 1 },
      );
      expect(view().time.date.year).toBe(year ?? story.year);
      expect(last(cards).querySelectorAll('.genome-people li')).toHaveLength(people);
      expect(last(cards).textContent).toContain(`${String(people)} people`);
      expect(last(cards).textContent).toContain(`Read the story: ${story.title}`);
      press(cards, '.genome-back');
      expect(cards.at(-1)?.title).toBe(story.title);
      expect(last(cards).textContent).toContain(`${String(story.steps)} of ${String(story.steps)}`);
    }
    const next = stories[(stories.indexOf(story) + 1) % stories.length];
    pressNamed(cards, 'Another story');
    expect(cards.at(-1)?.title).toBe(next?.title);
    expect(view().time.date.year).toBe(next?.year);
  });
});
