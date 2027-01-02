// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/horses.json';
import reefSites from '../../../public/data/reefs.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountReefs } from '../reefs/body';
import { mountHorses } from './body';
import { fakeFinds } from '../finds.fixture';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'horses', true),
  ma: 47.64,
  deepScale: 'all',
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
      Promise.resolve(new Response(JSON.stringify(url.endsWith('reefs.json') ? reefSites : sites))),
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

describe('the horses, the feature’s body (#1772)', () => {
  it('says it is loading, then marks the finds near the moment, the Messel mare among them, her card with her picture', async () => {
    const fake = fakeContext();
    const shown = mountHorses(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the horses’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('eurohippus-messel-fetus');
    expect(shown.finds?.(on)).toContain(47.64);
    shown.pick?.('eurohippus-messel-fetus');
    expect(fake.cards.at(-1)?.title).toBe('The Messel mare and her unborn foal');
    expect(fake.cards.at(-1)?.image?.src).toBe(
      '/pictures/finds/horses/eurohippus-messel-fetus.webp',
    );
  });

  it('shows “The horse bush” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountHorses(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="horse-figure"]');
    expect(figure?.hidden).toBe(false);
    // What the globe marks is said in the figure: the story has no row in Layers (#2246).
    const said = figure?.querySelector<HTMLElement>('.finds-said');
    expect(said?.textContent).toBe('Loading the horses’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(said?.textContent).toMatch(/^\d+ finds of the horses$/);
    expect(said?.hidden).toBe(false);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="sifrhippus-sandrae-petm"]')?.click();
    expect(fake.cards.at(-1)?.title).toBe('Sifrhippus, the horse that shrank in the PETM');
    expect(fake.cards.at(-1)?.image?.credit).toMatch(/via Wikimedia Commons$/);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the reef builders on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const reefs = mountReefs(fakeContext(slot).context);
    const horses = mountHorses(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'reefs', true);
    const horsesLast: ViewState = { ...on, layers: withLayer(both, 'horses', true) };
    reefs.show?.(horsesLast, JD);
    horses.show?.(horsesLast, JD);
    expect(visible()).toEqual(['horse-figure']);
  });
});
