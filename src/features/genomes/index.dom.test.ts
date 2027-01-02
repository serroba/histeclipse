// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setImmediate as nextTurn } from 'node:timers/promises';

import { describe, expect, it, vi } from 'vitest';

import { parseViewState } from '../../state/url';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { Capability, FeatureContext } from '../feature';
import { genomeStories } from '../explore/genomeStories';
import { genomesFeature } from '.';
import { STORIES } from './storyDestinations';

const genomes = readFileSync('public/data/genomes/aadr.json', 'utf8');
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'genomes', true) };
/** The Bronze Age: many genomes sequenced. */
const bronzeAge: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(-2499)) };
const JD = 2451545;

/** The whole of what a card says in its own part, in the page. */
function read(card: MarkerCardContent | null | undefined): HTMLElement {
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

/** Where a story has got to: its title, and the step of how many. */
const stepOf = (cards: readonly MarkerCardContent[]): string | null | undefined =>
  read(cards.at(-1)).querySelector('.genome-story-at')?.textContent;

/** The way back to what this was opened from. */
const backFrom = (cards: readonly MarkerCardContent[]) =>
  cards.at(-1)?.related?.find((step) => step.back === true);

/** A context that records what the feature asks of the app (#380): no globe, no page. */
function fakeContext(
  options: {
    readonly failing?: boolean;
    readonly travelling?: boolean;
    readonly noPeople?: boolean;
  } = {},
) {
  const drawn: unknown[] = [];
  const setCamera = vi.fn();
  const keys: HTMLElement[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const calibrated = vi.fn();
  let view: ViewState = on;
  let corner: MarkerCardContent | null = null;
  const change = vi.fn((next: (state: ViewState) => ViewState) => {
    see(next(view));
  });
  const context = {
    base: '/',
    // Reads are synchronous. By the next turn the response promises and their handlers have run.
    fetchJson: (url: string) => {
      if (options.failing === true) return Promise.reject(new Error('offline'));
      const people = /people\/(\d+)\.json$/.exec(url)?.[1];
      if (people === undefined) return Promise.resolve(new Response(genomes));
      if (options.noPeople === true) return Promise.reject(new Error('offline'));
      const file = join('public/data/genomes/people', `${people}.json`);
      return Promise.resolve(new Response(readFileSync(file, 'utf8')));
    },
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify,
    overPage: { add: (element: HTMLElement) => keys.push(element) },
    cards: {
      tell(_by: string, thing: Thing | null) {
        corner = thing !== null && 'card' in thing ? thing.card : null;
        if (corner !== null) cards.push(corner);
      },
    },
    camera: { setCamera },
    timeline: { travelling: () => options.travelling === true },
    radiocarbon: {
      curves: () => Promise.resolve({ curves: { intcal20: 'north', shcal20: 'south' } }),
    },
    datingCard: { open: calibrated },
    refresh,
    change,
  } as unknown as FeatureContext<Capability>;
  const shown = genomesFeature.mount(context, context);
  /** Shows the feature the view, as the app does whenever it changes. */
  function see(next: ViewState): void {
    view = next;
    shown.show?.(view, JD);
  }
  return {
    shown,
    see,
    drawn,
    keys,
    cards,
    refresh,
    notify,
    calibrated,
    change,
    setCamera,
    view: () => view,
    /** What stands in the corner now. */
    corner: () => corner,
  };
}

describe('the ancient genomes as a feature', () => {
  it('is shown again when the layers or deep time change', () => {
    expect(genomesFeature.watches(off)).toEqual([
      off.layers,
      off.ma,
      off.dated,
      off.mode,
      off.focus,
      null,
    ]);
  });

  it('while on, is shown again when the view moves: a region come near to is told of', () => {
    const moved = { ...on, camera: { ...on.camera, distance: 1.3 } };
    expect(genomesFeature.watches(moved)).not.toEqual(genomesFeature.watches(on));
    expect(genomesFeature.watches({ ...moved, ma: 1 }).at(-1)).toBeNull();
  });

  it('draws nothing and says nothing while its layer is off, or in deep time', () => {
    const { shown, see, drawn } = fakeContext();
    see(off);
    see({ ...on, ma: 100 });
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
  });

  it('stays on the globe while the reader travels through the years, not resting', async () => {
    const { shown, see, drawn, refresh } = fakeContext({ travelling: true });
    see(bronzeAge);
    await nextTurn();
    expect(refresh).toHaveBeenCalledTimes(1);
    see(bronzeAge);
    const cells = drawn.at(-1) as readonly unknown[] | null;
    expect(cells?.length).toBeGreaterThan(10);
    expect(shown.said?.()).toMatch(/DNA read from [\d,]+ people, dated/);
    // The next year, at once, waits for its turn rather than drawing every frame.
    const before = drawn.length;
    see({ ...bronzeAge, time: moveToYear(bronzeAge.time, astronomicalYear(-2400)) });
    expect(drawn).toHaveLength(before);
  });

  it('loads once, then counts the genomes near the year by region, each to tap', async () => {
    const { shown, see, drawn, cards, refresh, change, setCamera, view, corner } = fakeContext();
    see(bronzeAge);
    expect(shown.said?.()).toBe('Loading the ancient genomes…');
    await nextTurn();
    expect(refresh).toHaveBeenCalledTimes(1);
    see(bronzeAge);
    const cells = drawn[0] as readonly { cell: number; count: number }[];
    expect(cells.length).toBeGreaterThan(10);
    expect(shown.said?.()).toMatch(/DNA read from [\d,]+ people, dated/);
    // Another moment of the same year draws nothing new.
    shown.show?.(bronzeAge, JD + 0.5);
    expect(drawn).toHaveLength(1);

    const first = cells[0];
    if (first === undefined) throw new Error('no cell');
    shown.pick?.(String(first.cell));
    // Flown to at once, and told of once the region's people have come.
    expect(setCamera).toHaveBeenCalledOnce();
    expect(change).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 'step');
    expect(view().camera.distance).toBe(1.25);
    expect(read(corner()).textContent).toBe('Looking up who they were…');
    await nextTurn();
    // Its places to choose from, each its people; and the way back.
    const region = corner();
    expect(region?.title).toMatch(/^\d+ places in /);
    const place = toPlace(cards);
    expect(place.title).not.toBe(region?.title);
    expect(read(place).textContent).toMatch(/whose DNA has been read/);
    expect(backFrom(cards)?.label).toBe(`Back to ${String(region?.title)}`);
    backFrom(cards)?.run();
    expect(corner()).toBe(region);
    // Tapped twice at once, only the last is told of; again later, from the files kept.
    const second = cells[1];
    if (second === undefined) throw new Error('no second cell');
    shown.pick?.(String(first.cell));
    shown.pick?.(String(second.cell));
    await nextTurn();
    expect(corner()?.title).toBeDefined();
    expect(corner()?.title).not.toBe(region?.title);
    // Turned away from meanwhile: nothing is told of when its people come.
    shown.pick?.(String(first.cell));
    see(view());
    see({ ...bronzeAge, camera: { ...bronzeAge.camera, distance: 30 } });
    const left = cards.length;
    await nextTurn();
    expect(corner()).toBeNull();
    expect(cards).toHaveLength(left);
    // A region with nothing near the year is not gone to.
    shown.pick?.('99999');
    expect(corner()).toBeNull();
  });

  it('Given a region told of, When the year changes, Then it is told for the new year, and let go where nobody is found', async () => {
    const { shown, see, drawn, view, corner } = fakeContext();
    see(bronzeAge);
    await nextTurn();
    see(bronzeAge);
    shown.pick?.(String((drawn[0] as readonly { cell: number }[])[0]?.cell));
    await nextTurn();
    const people = () => read(corner()).querySelector('.genome-lead')?.textContent;
    const before = people();
    see({ ...view(), time: moveToYear(view().time, astronomicalYear(-2300)) });
    // Until the new ones are known, those it had.
    expect(people()).toBe(before);
    await nextTurn();
    expect(people()).not.toBe(before);
    see({ ...view(), time: moveToYear(view().time, astronomicalYear(-9500)) });
    expect(corner()).toBeNull();
  });

  it('Given a Bronze Age region, Then its card says how its people were dated, radiocarbon carrying an age across the curve (#1485)', async () => {
    const { shown, see, drawn, cards, refresh, calibrated } = fakeContext();
    see(bronzeAge);
    await nextTurn();
    expect(refresh).toHaveBeenCalledTimes(1);
    see(bronzeAge);
    // The region with the most genomes: some dated by radiocarbon on the remains, surely.
    const cells = [...(drawn[0] as readonly { cell: number; count: number }[])].sort(
      (a, b) => b.count - a.count,
    );
    shown.pick?.(String(cells[0]?.cell));
    await nextTurn();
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
    await nextTurn();
    expect(calibrated).toHaveBeenCalledOnce();
  });

  it('Given radiocarbon picked from a method card, Then only the genomes it dated are counted and carded, said so, with every genome again (#1485)', async () => {
    const { shown, see, drawn, cards, refresh, view } = fakeContext();
    see(bronzeAge);
    await nextTurn();
    expect(refresh).toHaveBeenCalledTimes(1);
    see(bronzeAge);
    const every = drawn.at(-1) as readonly { cell: number; count: number }[];
    expect(shown.action?.()).toBeNull();
    // From a region's card, radiocarbon's method card, and its step.
    const top = [...every].sort((a, b) => b.count - a.count)[0];
    shown.pick?.(String(top?.cell));
    await nextTurn();
    toPlace(cards)
      .related?.find((step) => step.label.endsWith('Radiocarbon'))
      ?.run();
    const only = cards.at(-1)?.related?.find((step) => step.label.startsWith('Show only'));
    expect(only?.label).toBe('Show only what Radiocarbon dated');
    only?.run();
    expect(view().dated).toBe('radiocarbon');
    see({ ...bronzeAge, dated: 'radiocarbon' });
    const dated = drawn.at(-1) as readonly { cell: number; count: number }[];
    const total = (cells: readonly { count: number }[]) =>
      cells.reduce((sum, cell) => sum + cell.count, 0);
    expect(total(dated)).toBeGreaterThan(0);
    expect(total(dated)).toBeLessThan(total(every));
    expect(shown.said?.()).toMatch(/ Only the genomes dated by Radiocarbon: [\d,]+ in all\.$/);
    // A region's card then holds only the people radiocarbon dated.
    const opened = cards.length;
    shown.pick?.(String(dated[0]?.cell));
    await nextTurn();
    expect(cards.length).toBeGreaterThan(opened);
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

  it('tells of a region without its people when they cannot be had', async () => {
    const { shown, see, drawn, cards, refresh } = fakeContext({ noPeople: true });
    see(bronzeAge);
    await nextTurn();
    expect(refresh).toHaveBeenCalledTimes(1);
    see(bronzeAge);
    const cells = drawn[0] as readonly { cell: number }[];
    shown.pick?.(String(cells[0]?.cell));
    await nextTurn();
    expect(read(cards.at(-1)).textContent).toContain('could not be loaded');
    expect(cards.at(-1)?.links.at(-1)?.label).toBe('Allen Ancient DNA Resource');
  });

  it('Given a region told of, When it is tapped again, Then the view and the years stay as they are', async () => {
    const { shown, see, drawn, view, corner } = fakeContext();
    see(bronzeAge);
    await nextTurn();
    see(bronzeAge);
    const cell = String((drawn[0] as readonly { cell: number }[])[0]?.cell);
    shown.pick?.(cell);
    see(view());
    await nextTurn();
    const there = view();
    const title = corner()?.title;
    shown.pick?.(cell);
    await nextTurn();
    expect(view()).toEqual(there);
    expect(corner()?.title).toBe(title);
  });

  it('Given a region’s people are on their way, When a story is asked for instead, Then the story stays told of when they come', async () => {
    const { shown, see, drawn, cards, corner } = fakeContext();
    see(bronzeAge);
    await nextTurn();
    see(bronzeAge);
    shown.pick?.(String((drawn[0] as readonly { cell: number }[])[0]?.cell));
    expect(read(corner()).textContent).toBe('Looking up who they were…');
    shown.pick?.('story:gurgy');
    await nextTurn();
    expect(stepOf(cards)).toBe('Seven generations at Gurgy · 1 of 8');
    expect(corner()).toBe(cards.at(-1));
  });

  it('tells of no region before the genomes load', () => {
    const { shown, cards } = fakeContext();
    shown.pick?.('1');
    expect(cards).toEqual([]);
  });

  it('says so when the genomes cannot be loaded, waits on its chip, and tries again from there (#762)', async () => {
    const { shown, see, notify } = fakeContext({ failing: true });
    see(bronzeAge);
    await nextTurn();
    expect(notify).toHaveBeenCalledWith('Could not load the ancient genomes: offline');
    see(bronzeAge);
    expect(shown.said?.()).toBe('Could not load the ancient genomes.');
    expect(notify).toHaveBeenCalledOnce();
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await nextTurn();
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it('Given a region told of, When who was here earlier is asked, Then the years go there, the view stays, and its people then are told of (#2213)', async () => {
    const { shown, see, drawn, cards, refresh, change, setCamera, view } = fakeContext();
    see(bronzeAge);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(bronzeAge);
    const cells = drawn[0] as readonly { cell: number }[];
    shown.pick?.(String(cells[0]?.cell));
    await nextTurn();
    const label = 'Who was here earlier?';
    const step = cards.at(-1)?.related?.find((each) => each.label === label);
    // From a place too, before how its people were dated, and after coming back to it.
    const place = toPlace(cards);
    expect(place.related?.map((each) => each.label)).toContain(label);
    place.related?.find((each) => each.label.startsWith('How was this dated?'))?.run();
    expect(backFrom(cards)?.label).toBe(`Back to ${place.title}`);
    backFrom(cards)?.run();
    expect(cards.at(-1)?.related?.map((each) => each.label)).toContain(label);
    change.mockClear();
    step?.run();
    expect(change).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 'step');
    expect(view().time.date.year).toBeLessThan(-2499);
    await nextTurn();
    expect(setCamera).toHaveBeenCalledOnce();
    expect(cards.at(-1)?.related?.map((each) => each.label)).toContain('Who was here later?');
  });

  /** From the Bronze Age's fullest region to its first place's lines, and the first of those. */
  async function toLines(options: { readonly noPeople?: boolean } = {}) {
    const fake = fakeContext(options);
    const { shown, see, drawn, cards, refresh } = fake;
    see(bronzeAge);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(bronzeAge);
    shown.pick?.(String((drawn[0] as readonly { cell: number }[])[0]?.cell));
    // The globe gets there.
    see(fake.view());
    await nextTurn();
    const place = toPlace(cards);
    const step = place.related?.find((each) => each.label.startsWith('Who else had'));
    return { ...fake, place, step };
  }
  const last = (cards: readonly MarkerCardContent[]) => read(cards.at(-1));
  const press = (cards: readonly MarkerCardContent[], selector: string) =>
    last(cards).querySelector<HTMLButtonElement>(selector)?.click();

  it('Given a place, When a line its people have is followed, Then others’ places are listed, one to go to, with every way back (#2213)', async () => {
    const { cards, place, step, setCamera, change, view } = await toLines();
    const from = view().camera;
    setCamera.mockClear();
    step?.run();
    expect(cards.at(-1)?.title).toBe('Maternal and paternal lines');
    press(cards, '.genome-places button');
    expect(last(cards).textContent).toContain('Looking for others who had it…');
    await nextTurn();
    expect(last(cards).textContent).toMatch(/other places?, dated 2750–2250 BCE/);
    const line = cards.at(-1);
    expect(line?.title).toMatch(/^Maternal line [A-Z]/);
    expect(last(cards).textContent).toContain('does not make them close family');
    const name = last(cards).querySelector('.genome-places button')?.textContent;
    expect(name).not.toBe(place.title);
    press(cards, '.genome-places button');
    expect(change).toHaveBeenLastCalledWith(expect.any(Function), 'step');
    expect(setCamera).toHaveBeenCalledOnce();
    await nextTurn();
    expect(cards.at(-1)?.title).toBe(name);
    backFrom(cards)?.run();
    expect(cards.at(-1)).toBe(line);
    backFrom(cards)?.run();
    expect(cards.at(-1)?.title).toBe('Maternal and paternal lines');
    // The place they were followed from: the view goes back there.
    expect(view().camera).not.toEqual(from);
    backFrom(cards)?.run();
    await nextTurn();
    expect(cards.at(-1)?.title).toBe(place.title);
    expect(view().camera).toEqual(from);
  });

  it('Given a line being looked for, When it is left, or the view turns away, Then nothing is told of late', async () => {
    const left = await toLines();
    const away = await toLines();
    // Start both searches before yielding so a late one cannot slip into the initial counts.
    for (const { step, cards } of [left, away]) {
      step?.run();
      press(cards, '.genome-places button');
      expect(last(cards).textContent).toContain('Looking for others who had it…');
    }
    backFrom(left.cards)?.run();
    expect(left.cards.at(-1)?.title).toBe('Maternal and paternal lines');
    away.see({ ...bronzeAge, camera: { ...bronzeAge.camera, distance: 30 } });
    expect(away.corner()).toBeNull();
    const leftCount = left.cards.length;
    const awayCount = away.cards.length;
    await nextTurn();
    expect(left.cards).toHaveLength(leftCount);
    expect(away.cards).toHaveLength(awayCount);
  });

  const pressNamed = (cards: readonly MarkerCardContent[], name: string) => {
    const buttons = [...last(cards).querySelectorAll('button')];
    buttons.find((button) => button.textContent.includes(name))?.click();
  };
  const farming: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(-4699)) };

  it('Given Explore names a story, Then it is told step by step, before the genomes load, and ends with its people (#2213)', async () => {
    const { shown, see, cards, refresh } = fakeContext();
    see(farming);
    shown.pick?.('story:gurgy');
    expect(stepOf(cards)).toBe('Seven generations at Gurgy · 1 of 8');
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(farming);
    pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('How do we know?');
    pressNamed(cards, 'Back');
    expect(last(cards).textContent).toContain('1 of 8');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(cards.at(-1)?.title).toBe('What DNA can’t tell us');
    pressNamed(cards, 'Meet the people');
    await nextTurn();
    expect(cards.at(-1)?.title).toBe('Gurgy Les Noisats, France');
    // The way back is to the step it was left at; and its card offers the story from the start.
    backFrom(cards)?.run();
    expect(last(cards).textContent).toContain('8 of 8');
    pressNamed(cards, 'Meet the people');
    await nextTurn();
    expect(cards.at(-1)?.title).toBe('Gurgy Les Noisats, France');
    pressNamed(cards, 'Read the story');
    expect(last(cards).textContent).toContain('1 of 8');
    expect(backFrom(cards)?.label).toBe('Back to Gurgy Les Noisats, France');
    backFrom(cards)?.run();
    expect(cards.at(-1)?.title).toBe('Gurgy Les Noisats, France');
  });

  it('Given its people are not counted, by how they were dated, When a story ends, Then it does not offer to meet them', async () => {
    const { shown, see, cards, refresh } = fakeContext();
    const obsidian: ViewState = { ...farming, dated: 'obsidian' };
    shown.pick?.('story:nowhere');
    expect(cards).toHaveLength(0);
    see(obsidian);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(obsidian);
    shown.pick?.('story:gurgy');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(stepOf(cards)).toContain('8 of 8');
    expect(last(cards).textContent).not.toContain('Meet the people');
  });

  it('Given a story has ended, When the other one is chosen, Then the globe goes to its place and time, and it ends with its own people (#2213)', async () => {
    const { shown, see, cards, refresh, view, corner } = fakeContext();
    see(farming);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(farming);
    shown.pick?.('story:gurgy');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    pressNamed(cards, 'Another story');
    expect(stepOf(cards)).toBe('A family traced through its women · 1 of 8');
    expect(view().time.date.year).toBe(-49);
    expect(view().camera.target.longitude).toBe(-3);
    // The globe is still on its way there.
    const there = view();
    see({ ...there, camera: { target: { latitude: -20, longitude: 120 }, distance: 5 } });
    expect(corner()).toBe(cards.at(-1));
    see(there);
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    pressNamed(cards, 'Meet the people');
    await nextTurn();
    expect(cards.at(-1)?.title).toBe('Winterbourne Kingston, United Kingdom');
  });

  it('Given researchers disagree, When the plague’s story is told, Then each view stands beside the other, and each study is credited (#2213)', () => {
    const { shown, cards } = fakeContext();
    shown.pick?.('story:fralsegarden');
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
    const { shown, see, cards, refresh } = fakeContext();
    see(farming);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(farming);
    shown.pick?.('story:hazleton-north');
    expect(cards.at(-1)?.title).toBe('A tomb with two sides');
    expect(cards.at(-1)?.links).toHaveLength(2);
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(cards.at(-1)?.title).toBe('What DNA can’t tell us');
    pressNamed(cards, 'Another story');
    expect(stepOf(cards)).toBe('A family buried with care · 1 of 8');
  });

  it('Given nobody knows who killed the family at Koszyce, When its story is told, Then the studies stand side by side, and each is credited (#2213)', () => {
    const { shown, cards } = fakeContext();
    shown.pick?.('story:koszyce');
    for (let step = 1; step < 6; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('Nobody knows');
    expect(last(cards).querySelectorAll('.genome-story-aside')).toHaveLength(2);
    expect(cards.at(-1)?.links).toHaveLength(3);
  });

  it('Given the story of a Swahili town, When it ends, Then it has said what DNA cannot, credits its sources, and leads on to the next (#2213)', async () => {
    const { shown, see, cards, refresh } = fakeContext();
    see(farming);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(farming);
    shown.pick?.('story:mtwapa');
    expect(cards.at(-1)?.links).toHaveLength(2);
    for (let step = 1; step < 7; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('whether the women had a choice');
    pressNamed(cards, 'Next');
    pressNamed(cards, 'Another story');
    expect(stepOf(cards)).toBe('The dead beneath the floor · 1 of 8');
  });

  it('Given the story of the dead beneath the floor, When it ends, Then each study behind its changed answer is credited, and it leads on to the next (#2213)', async () => {
    const { shown, see, cards, refresh } = fakeContext();
    see(farming);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(farming);
    shown.pick?.('story:catalhoyuk');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('More DNA could change the answer again');
    expect(cards.at(-1)?.links).toHaveLength(4);
    pressNamed(cards, 'Another story');
    expect(stepOf(cards)).toBe('Strangers at a mountain lake · 1 of 8');
  });

  it('Given two groups who died a thousand years apart, When their story ends, Then each is met in its own time, and it leads on to the next (#2213)', async () => {
    const { shown, see, cards, refresh, view } = fakeContext();
    const early: ViewState = { ...on, time: moveToYear(on.time, astronomicalYear(800)) };
    see(early);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(early);
    shown.pick?.('story:roopkund');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    pressNamed(cards, 'Meet the people of 1800 CE');
    await nextTurn();
    expect(last(cards).textContent).toContain('15 people');
    expect(view().time).toEqual(moveToYear(on.time, astronomicalYear(1800)));
    backFrom(cards)?.run();
    pressNamed(cards, 'Meet the people of 800 CE');
    await nextTurn();
    expect(last(cards).textContent).toContain('23 people');
    backFrom(cards)?.run();
    pressNamed(cards, 'Another story');
    expect(stepOf(cards)).toBe('Two cemeteries on the Nile · 1 of 8');
  });

  it('Given the genomes have not loaded, When a story told of two times ends, Then it offers nobody to meet and nowhere to go yet (#2213)', () => {
    const { shown, cards } = fakeContext();
    shown.pick?.('story:roopkund');
    for (let step = 1; step < 8; step += 1) pressNamed(cards, 'Next');
    expect(last(cards).textContent).toContain('8 of 8');
    expect(last(cards).textContent).not.toMatch(/Meet the people|Another story/);
  });

  it('Given only what archaeology dated is counted, When a story told of two times ends, Then only the time with someone so dated is offered (#2213)', async () => {
    const { shown, see, cards, refresh } = fakeContext();
    const early: ViewState = {
      ...on,
      time: moveToYear(on.time, astronomicalYear(800)),
      dated: 'context',
    };
    see(early);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(early);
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
    const { shown, see, cards, refresh, view, corner } = fakeContext();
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
    see(state);
    await nextTurn();
    expect(refresh).toHaveBeenCalled();
    see(state);
    shown.pick?.(marker?.slice('genome:'.length) ?? '');
    expect(stepOf(cards)).toBe(`${story.title} · 1 of ${String(story.steps)}`);
    const links = cards.at(-1)?.links;
    expect(links).toHaveLength(story.sources.length);
    story.sources.forEach((source, index) => {
      expect(links?.[index]?.label).toContain(source);
      expect(links?.[index]?.href).toMatch(/^https:\/\//);
    });
    for (let step = 1; step <= story.steps; step += 1) {
      if (step > 1) pressNamed(cards, 'Next');
      expect(last(cards).querySelector('.genome-story-at')?.textContent).toBe(
        `${story.title} · ${String(step)} of ${String(story.steps)}`,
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
      await nextTurn();
      expect(cards.at(-1)?.title).toBe(place);
      expect(view().time.date.year).toBe(year ?? story.year);
      expect(last(cards).querySelectorAll('.genome-people li')).toHaveLength(people);
      expect(last(cards).textContent).toContain(`${String(people)} people`);
      expect(last(cards).textContent).toContain(`Read the story: ${story.title}`);
      backFrom(cards)?.run();
      expect(stepOf(cards)).toBe(
        `${story.title} · ${String(story.steps)} of ${String(story.steps)}`,
      );
    }
    const next = stories[(stories.indexOf(story) + 1) % stories.length];
    pressNamed(cards, 'Another story');
    expect(stepOf(cards)).toBe(`${String(next?.title)} · 1 of ${String(next?.steps)}`);
    expect(view().time.date.year).toBe(next?.year);
    // The globe gets there: it stays told of, until the reader turns away.
    see(view());
    expect(corner()).not.toBeNull();
    see({ ...view(), camera: { ...view().camera, distance: 30 } });
    expect(corner()).toBeNull();
  });
});
