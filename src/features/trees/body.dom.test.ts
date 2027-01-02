// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/trees.json';
import flowerSites from '../../../public/data/flowers.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountFlowers } from '../flowers/body';
import { mountTrees } from './body';
import { fakeFinds } from '../finds.fixture';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'trees', true), ma: 298 };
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
        new Response(JSON.stringify(url.endsWith('flowers.json') ? flowerSites : sites)),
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

describe('the trees, the feature’s body (#1602)', () => {
  it('says it is loading, then marks the finds near the moment, Wuda among them, from a file reaching past 300 Ma', async () => {
    const fake = fakeContext();
    const shown = mountTrees(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the trees’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('wuda');
    expect(shown.finds?.(on)).toContain(390.5);
    shown.pick?.('wuda');
    expect(fake.cards.at(-1)?.title).toBe('Wuda, a forest buried in ash');
  });

  it('marks the living Wollemi pine at today', async () => {
    const fake = fakeContext();
    const shown = mountTrees(fake.context);
    const today: ViewState = { ...on, ma: 0 };
    shown.show?.(today, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(today, JD);
    expect(marked(fake.drawn)).toEqual(['wollemi']);
  });

  it('shows “The branches of the tree family” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountTrees(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="tree-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="wollemi"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual(['The Wollemi pine']);
    shown.show?.(off, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the flowers on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const trees = mountTrees(fakeContext(slot).context);
    const flowers = mountFlowers(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const treesLast: ViewState = {
      ...on,
      layers: withLayer(withLayer(off.layers, 'flowers', true), 'trees', true),
    };
    trees.show?.(treesLast, JD);
    flowers.show?.(treesLast, JD);
    expect(visible()).toEqual(['tree-figure']);
    const flowersLast: ViewState = { ...on, layers: withLayer(on.layers, 'flowers', true) };
    trees.show?.(flowersLast, JD);
    flowers.show?.(flowersLast, JD);
    expect(visible()).toEqual(['flower-figure']);
  });
});
