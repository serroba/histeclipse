// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/flowers.json';
import featherSites from '../../../public/data/feathers.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountFeathers } from '../feathers/body';
import { mountFlowers } from './body';
import { fakeFinds } from '../finds.fixture';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'flowers', true), ma: 123 };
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
        new Response(JSON.stringify(url.endsWith('feathers.json') ? featherSites : sites)),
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

describe('the flowers, the feature’s body (#1599)', () => {
  it('says it is loading, then marks the finds near the moment, Portugal’s pollen among them', async () => {
    const fake = fakeContext();
    const shown = mountFlowers(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the flowering plants’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('tricolpate-portugal');
    expect(shown.finds?.(on)).toContain(123);
    shown.pick?.('tricolpate-portugal');
    expect(fake.cards.at(-1)?.title).toBe('The oldest well-dated eudicot pollen');
  });

  it('opens an amber find’s card at its moment, though unmarked', async () => {
    const fake = fakeContext();
    const shown = mountFlowers(fake.context);
    const amber: ViewState = { ...on, ma: 99 };
    shown.show?.(amber, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(amber, JD);
    expect(marked(fake.drawn)).not.toContain('angimordella');
    shown.pick?.('angimordella');
    expect(fake.cards.map((card) => card.title)).toEqual(['Angimordella burmitina']);
  });

  it('shows “How flowers arose” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountFlowers(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="flower-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="grass-phytoliths"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual(['Rice-tribe grasses in dinosaur dung']);
    shown.show?.(off, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the feathered animals on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const flowers = mountFlowers(fakeContext(slot).context);
    const feathers = mountFeathers(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both: ViewState = { ...on, layers: withLayer(on.layers, 'feathers', true) };
    flowers.show?.(both, JD);
    feathers.show?.(both, JD);
    expect(visible()).toEqual(['feather-figure']);
    // Flowers turned on after the feathers: theirs shows instead.
    const flowersLast: ViewState = {
      ...on,
      layers: withLayer(withLayer(off.layers, 'feathers', true), 'flowers', true),
    };
    flowers.show?.(flowersLast, JD);
    feathers.show?.(flowersLast, JD);
    expect(visible()).toEqual(['flower-figure']);
  });
});
