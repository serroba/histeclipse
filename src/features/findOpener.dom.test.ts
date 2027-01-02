// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FindMark, StoryFinds } from '../data/storyFinds';
import type { MarkerCardContent } from '../ui/markerCard';
import type { FeatureContext } from './feature';
import { findOpener } from './findOpener';
import type { StoryFigures } from './findFigures';
import { fakeFinds } from './finds.fixture';
import type { FindStoryParts } from './findStory';

interface Bone {
  readonly id: 'rib' | 'skull';
}

/** Two sites: a rib of 100 Ma and a skull of 600 Ma, older than the plates' span. */
const DATA = {
  aroundMa: 5,
  stepMa: 5,
  sites: [
    { id: 'rib', name: 'Rib quarry', ma: 100, lat: 10, lon: 20, then: [[10, 20]] },
    { id: 'skull', name: 'Skull hill', ma: 600, lat: -5, lon: 30, then: [[-5, 30]] },
  ],
} as unknown as StoryFinds;

const cardFor = (id: string): MarkerCardContent => ({
  title: `The ${id}`,
  facts: [['What', `A ${id}.`]],
  links: [],
});

const PARTS = {
  layer: 'dinosaurs',
  figures: {} as unknown as StoryFigures<'rib' | 'skull'>,
  scales: ['all', 'eons'],
  idOf: (bone: Bone) => bone.id,
  card: (mark: FindMark<Bone>) => cardFor(mark.find.id),
  cardOf: (_: StoryFinds, id: string) => cardFor(id),
} as unknown as FindStoryParts<Bone, 'rib' | 'skull'>;

function bench() {
  const cards: MarkerCardContent[] = [];
  const finds = fakeFinds(cards);
  const read: MarkerCardContent[] = [];
  const select = vi.fn();
  const now: { data: StoryFinds | null; ma: number | null; marks: FindMark<Bone>[] } = {
    data: DATA,
    ma: 100,
    marks: [],
  };
  const context = {
    base: '/',
    cards: { finds, atlas: { select }, show: (card: MarkerCardContent) => read.push(card) },
  } as unknown as FeatureContext<'cards' | 'deepTime'>;
  return { cards, finds, read, select, now, opener: findOpener(context, PARTS, () => now) };
}

beforeEach(() => {
  sessionStorage.clear();
});

describe('opening a story’s find', () => {
  it('flies to a find near the moment shown, which stays, and tells of it', () => {
    const { opener, finds, cards, select, now } = bench();
    now.ma = 102;
    expect(opener.open('rib', 'near', true)).toBe(true);
    expect(finds.go).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ ma: 102, scales: ['all', 'eons'] }),
      true,
    );
    expect(finds.told()).toBe('dinosaurs:rib');
    expect(cards.at(-1)).toMatchObject({ title: 'The rib', fossilAge: '100 Ma' });
    expect(select).toHaveBeenCalledWith('dinosaurs:rib');
  });

  it('opens one far from the moment from the chart only, at its own age and a span that reaches it', () => {
    const { opener, finds } = bench();
    expect(opener.open('skull', 'near', true)).toBe(false);
    expect(finds.told()).toBeNull();
    expect(opener.open('skull', 'any', false)).toBe(true);
    expect(finds.go).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ ma: 600, scales: ['eons'] }),
      false,
    );
  });

  it('leaves the view as Back restored it, unless the clock is elsewhere', () => {
    const { opener, finds, now } = bench();
    opener.open('rib', 'back', true);
    expect(finds.go).not.toHaveBeenCalled();
    expect(finds.told()).toBe('dinosaurs:rib');
    now.ma = 300;
    opener.open('rib', 'back', true);
    expect(finds.go).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ ma: 100 }), false);
  });

  it('gives a find picked in the fossil explorer to that page’s own reader', () => {
    const { opener, finds, cards, read } = bench();
    expect(opener.open('rib', 'explorer', true)).toBe(true);
    expect(read.at(-1)?.title).toBe('The rib');
    expect(cards).toEqual([]);
    expect(finds.go).not.toHaveBeenCalled();
  });

  it('opens nothing it does not know, nor before its places are in', () => {
    const { opener, now } = bench();
    expect(opener.open('femur', 'any', true)).toBe(false);
    now.data = null;
    expect(opener.open('rib', 'any', true)).toBe(false);
  });
});

describe('the find told of, as the clock moves', () => {
  it('stays near its moment, and goes once far from it or out of deep time', () => {
    const { opener, finds, now } = bench();
    opener.open('rib', 'near', true);
    now.ma = 104;
    opener.keep();
    expect(finds.told()).toBe('dinosaurs:rib');
    now.ma = 120;
    opener.keep();
    expect(finds.told()).toBeNull();
    now.ma = 100;
    opener.open('rib', 'near', true);
    now.ma = null;
    opener.keep();
    expect(finds.told()).toBeNull();
  });

  it('is not put away while the places load again, nor by another story', () => {
    const { opener, finds, now, cards } = bench();
    opener.open('rib', 'near', true);
    now.data = null;
    opener.keep();
    expect(finds.told()).toBe('dinosaurs:rib');
    finds.tell('horses:foal', cardFor('foal'));
    now.ma = null;
    opener.keep();
    expect(finds.told()).toBe('horses:foal');
    expect(cards.at(-1)?.title).toBe('The foal');
  });
});
