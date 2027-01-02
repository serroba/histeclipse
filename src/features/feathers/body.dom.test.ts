// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/feathers.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { RecordPin } from '../../atlas/world';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountFeathers } from './body';
import { fakeFinds } from '../finds.fixture';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'feathers', true), ma: 150 };
const JD = 2451545;

function fakeContext(options: { failing?: boolean } = {}) {
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const read: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const opened: unknown[] = [];
  const chartSlot = document.createElement('div');
  let records: RecordPin[] = [];
  const atlas = {
    select: vi.fn(),
    offer: (_layer: string, read: (() => RecordPin[]) | null) => {
      records = read?.() ?? [];
    },
  };
  const context = {
    deepTime: { chartSlot },
    base: '/',
    fetchJson: () =>
      options.failing === true
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(sites))),
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify: vi.fn(),
    cards: {
      atlas,
      finds: fakeFinds(cards),
      // The fossil explorer's own reader.
      show: (card: MarkerCardContent) => read.push(card),
    },
    anchors: { open: (anchor: unknown) => opened.push(anchor) },
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { atlas, records: () => records, context, drawn, cards, read, refresh, chartSlot, opened };
}

const marked = (drawn: readonly unknown[]) =>
  (drawn.at(-1) as readonly { find: { id: string } }[]).map((mark) => mark.find.id);

describe('the feathered animals, the feature’s body', () => {
  it('draws nothing, says nothing and eases nothing while its layer is off', () => {
    const { context, drawn } = fakeContext();
    const shown = mountFeathers(context);
    shown.show?.(off, JD);
    expect(drawn).toEqual([null]);
    expect(shown.said?.()).toBeNull();
    expect(shown.finds?.(off)).toEqual([]);
    // Not loaded yet: no ages to ease near.
    expect(shown.finds?.(on)).toEqual([]);
  });

  it('says it is loading, then marks the Bavarian finds, and eases near every find', async () => {
    const fake = fakeContext();
    const shown = mountFeathers(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the feathered finds’ places…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('3 feathered finds');
    expect(marked(fake.drawn)).toEqual([
      'sciurumimus',
      'archaeopteryx-feather',
      'archaeopteryx-berlin',
    ]);
    expect(shown.load?.()).toBeNull();
    expect(shown.finds?.(on)).toContain(150);
    const records = fake.records();
    const berlin = records.find((pin) => pin.id === 'feathers:archaeopteryx-berlin');
    berlin?.inspect();
    expect(fake.read.at(-1)?.title).toContain('Berlin');
    expect(fake.cards).toEqual([]);
    shown.pick?.('archaeopteryx-berlin');
    expect(fake.cards.at(-1)?.title).toContain('Berlin');
    expect(fake.atlas.select).toHaveBeenCalledWith('feathers:archaeopteryx-berlin');
  });

  it('opens a find’s card when tapped, and one named before its mark is drawn once it is', async () => {
    const fake = fakeContext();
    const shown = mountFeathers(fake.context);
    shown.show?.(on, JD);
    shown.pick?.('sciurumimus');
    expect(fake.cards).toEqual([]);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.cards.map((card) => card.title)).toEqual(['Sciurumimus albersdoerferi']);
    // The kit puts each find's picture on its card (#1689): the fossil, on Wikimedia Commons.
    expect(fake.cards[0]?.image?.src).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
    expect(fake.cards[0]?.links[0]?.label).toBe('The picture on Wikimedia Commons');
    shown.pick?.('archaeopteryx-berlin');
    expect(fake.cards.at(-1)?.title).toBe('Archaeopteryx, the Berlin specimen');
    // One with none, and why, has its card as it was.
    expect(fake.cards.at(-1)?.image).toBeUndefined();
  });

  it('restores an off-cursor chart choice after loading and offers its flight question', async () => {
    const fake = fakeContext();
    const cross = vi.fn();
    const shown = mountFeathers({ ...fake.context, cards: { ...fake.context.cards, cross } });
    const earlier = { ...on, ma: 161 };
    shown.show?.(earlier, JD);
    shown.pick?.('chart:archaeopteryx-berlin');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(earlier, JD);
    const card = fake.cards.at(-1);
    expect(card?.title).toContain('Berlin specimen');
    expect(card?.related?.[0]?.explain).toContain('Go to 150 Ma');
    card?.related?.[0]?.run();
    expect(cross).toHaveBeenCalledWith(expect.objectContaining({ ma: 150 }));
    shown.show?.(on, JD);
    shown.pick?.('sciurumimus');
    expect(fake.cards.at(-1)?.title).toContain('Sciurumimus');
    expect(fake.cards.at(-1)?.related).toBeUndefined();
  });

  it('forgets a find named before its mark if another is tapped or the layer goes', async () => {
    const fake = fakeContext();
    const shown = mountFeathers(fake.context);
    shown.show?.(on, JD);
    shown.pick?.('caihong');
    shown.unpick?.();
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.({ ...on, ma: 161 }, JD);
    expect(fake.cards).toEqual([]);
    shown.pick?.('nomingia');
    shown.show?.(off, JD);
    shown.show?.({ ...on, ma: 71 }, JD);
    expect(fake.cards).toEqual([]);
  });

  it('shows “How feathers evolved” above the slider while on, its dots opening their cards', async () => {
    const fake = fakeContext();
    const shown = mountFeathers(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="feather-figure"]');
    expect(figure?.hidden).toBe(false);
    // No ages yet: the tree has no dots.
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    // Nomingia lived far from 150 Ma, unmarked on the globe, yet its dot opens its card.
    fake.chartSlot.querySelector<HTMLElement>('[data-find="nomingia"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual(['Nomingia gobiensis']);
    expect(fake.cards[0]?.image?.alt).toMatch(/GIN 100\/119/);
    shown.show?.(off, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('says so when the places cannot be loaded', async () => {
    const fake = fakeContext({ failing: true });
    const shown = mountFeathers(fake.context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Could not load the feathered finds’ places.');
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
    const notice = document.createElement('p');
    notice.className = 'journey-loading';
    notice.dataset['layer'] = 'feathers';
    document.body.append(notice);
    try {
      shown.show?.(on, JD);
      expect(notice.textContent).toBe(shown.said?.());
      const text = notice.firstChild;
      shown.show?.(on, JD);
      expect(notice.firstChild).toBe(text);
    } finally {
      notice.remove();
    }
  });

  it('opens a find named at its moment though the plates have no place to mark it: the amber', async () => {
    const fake = fakeContext();
    const shown = mountFeathers(fake.context);
    const amber: ViewState = { ...on, ma: 98.8 };
    shown.show?.(amber, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(amber, JD);
    expect(marked(fake.drawn)).toEqual([]);
    shown.pick?.('amber-wings');
    expect(fake.cards.map((card) => card.title)).toEqual(['Two enantiornithine wings in amber']);
    // Named before the moment is shown, it opens once it is.
    shown.show?.({ ...on, ma: 150 }, JD);
    shown.pick?.('amber-wings');
    expect(fake.cards).toHaveLength(1);
    shown.show?.(amber, JD);
    expect(fake.cards).toHaveLength(2);
  });

  it('hands over to the living birds: the figure’s last line opens their story as an anchor', async () => {
    const fake = fakeContext();
    const shown = mountFeathers(fake.context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    fake.chartSlot.querySelector<HTMLElement>('[data-testid="feather-birds"]')?.click();
    expect(fake.opened).toEqual([
      expect.objectContaining({ view: 'life=birds:53211', pick: 'life:birds-53211' }),
    ]);
  });
});

it('opens the microscope view from the McGraths Flat feather and returns to its dated card', async () => {
  const { context, cards, refresh } = fakeContext();
  const feature = mountFeathers(context);
  const state = { ...on, ma: 13.5 };
  feature.show?.(state, JD);
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalled();
  });
  feature.show?.(state, JD);
  feature.pick?.('chart:mcgraths-flat');
  const original = cards.at(-1);
  original?.related?.[0]?.run();
  expect(cards.at(-1)?.image?.page).toContain('#F6');
  expect(cards.at(-1)?.facts.flat().join(' ')).toContain('melanosomes');
  cards.at(-1)?.related?.[1]?.run();
  expect(cards.at(-1)).toBe(original);
  expect(original?.fossilAge).toBe('13.5 Ma');
});
