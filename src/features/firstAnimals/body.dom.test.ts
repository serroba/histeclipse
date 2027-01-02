// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import seaSites from '../../../public/data/sea-returns.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountSeaReturns } from '../seaReturns/body';
import { mountFirstAnimals } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'firstAnimals', true),
  ma: 558,
  deepScale: 'eons',
};
const JD = 2451545;

function fakeContext(chartSlot = document.createElement('div')) {
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const context = {
    deepTime: { chartSlot },
    base: '/',
    fetchJson: (url: string) =>
      Promise.resolve(
        new Response(JSON.stringify(url.endsWith('sea-returns.json') ? seaSites : sites)),
      ),
    globe: { addLayer: () => ({ update: (input: unknown) => drawn.push(input) }) },
    notify: vi.fn(),
    cards: { finds: fakeFinds(cards), open: () => true },
    anchors: { open: vi.fn() },
    refresh,
  } as unknown as FeatureContext<Capability>;
  return { context, drawn, cards, refresh, chartSlot };
}

const marked = (drawn: readonly unknown[]) =>
  (drawn.at(-1) as readonly { find: { id: string } }[]).map((mark) => mark.find.id);

describe('First animals, the feature’s body (#1757)', () => {
  it('says it is loading, then marks the finds near the moment on the eons’ span, Dickinsonia among them', async () => {
    const fake = fakeContext();
    const shown = mountFirstAnimals(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the first animals’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('dickinsonia-white-sea-steroids');
    expect(shown.finds?.(on)).toContain(609);
    shown.pick?.('dickinsonia-white-sea-steroids');
    expect(fake.cards.at(-1)?.title).toBe('Dickinsonia and its cholesterol, White Sea');
    // Its picture comes with it: a link to the figure in its closed paper.
    expect(fake.cards.at(-1)?.links[0]?.label).toMatch(/^Fig\. 1B in Bobrovskiy/);
  });

  it('shows “The early animal tree” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountFirstAnimals(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="first-animal-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="burgess-opabinia"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual([
      'Opabinia, five eyes and a proboscis, Burgess Shale',
    ]);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with Back to the water on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const animals = mountFirstAnimals(fakeContext(slot).context);
    const sea = mountSeaReturns(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'seaReturns', true);
    const animalsLast: ViewState = {
      ...on,
      deepScale: 'all',
      ma: 518,
      layers: withLayer(both, 'firstAnimals', true),
    };
    animals.show?.(animalsLast, JD);
    sea.show?.(animalsLast, JD);
    expect(visible()).toEqual(['first-animal-figure']);
  });
});
