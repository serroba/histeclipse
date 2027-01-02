// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/first-life.json';
import animalSites from '../../../public/data/first-animals.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountFirstAnimals } from '../firstAnimals/body';
import { mountFirstLife } from './body';
import { fakeFinds } from '../finds.fixture';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'firstLife', true),
  ma: 3430,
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
        new Response(JSON.stringify(url.endsWith('first-animals.json') ? animalSites : sites)),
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

describe('First life, the feature’s body (#1765)', () => {
  it('says it is loading, then marks the finds near the moment, the Strelley Pool reef among them', async () => {
    const fake = fakeContext();
    const shown = mountFirstLife(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the traces of first life…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('strelley-pool-stromatolites');
    expect(shown.finds?.(on)).toContain(4100);
    shown.pick?.('strelley-pool-stromatolites');
    expect(fake.cards.at(-1)?.title).toBe('The Strelley Pool stromatolite reef');
    // Its picture comes with it: another Strelley Pool stromatolite, from Commons.
    expect(fake.cards.at(-1)?.image?.src).toMatch(/wikimedia\.org/);
  });

  it('shows “Traces of first life” while on, its dots opening their cards, and hides it off the eons', async () => {
    const fake = fakeContext();
    const shown = mountFirstLife(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="first-life-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="roy-hill-biomarkers"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual([
      'The 2.7-billion-year biomarkers, Roy Hill Shale, withdrawn',
    ]);
    shown.show?.({ ...on, deepScale: 'all' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with First animals on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const life = mountFirstLife(fakeContext(slot).context);
    const animals = mountFirstAnimals(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'firstAnimals', true);
    const lifeLast: ViewState = { ...on, layers: withLayer(both, 'firstLife', true) };
    life.show?.(lifeLast, JD);
    animals.show?.(lifeLast, JD);
    expect(visible()).toEqual(['first-life-figure']);
  });
});
