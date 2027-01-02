// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/apes.json';
import grassSites from '../../../public/data/grasslands.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountGrasslands } from '../grasslands/body';
import { mountApes } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'apes', true),
  ma: 3.18,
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
      Promise.resolve(
        new Response(JSON.stringify(url.endsWith('grasslands.json') ? grassSites : sites)),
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

describe('the apes before Homo, the feature’s body (#1786)', () => {
  it('says it is loading, then marks the finds near the moment, Lucy among them, her card with her bones', async () => {
    const fake = fakeContext();
    const shown = mountApes(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the apes before Homo’s finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('lucy-hadar');
    expect(shown.finds?.(on)).toContain(3.18);
    shown.pick?.('lucy-hadar');
    expect(fake.cards.at(-1)?.title).toBe('Lucy, A.L. 288-1');
    expect(fake.cards.at(-1)?.image?.src).toBe('/pictures/finds/apes/lucy.webp');
  });

  it('shows “How they walked” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountApes(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="ape-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="little-foot"]')?.click();
    expect(fake.cards.at(-1)?.title).toBe('Little Foot, StW 573');
    expect(fake.cards.at(-1)?.image?.credit).toMatch(/via Wikimedia Commons$/);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the grasslands on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const grass = mountGrasslands(fakeContext(slot).context);
    const apes = mountApes(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'grasslands', true);
    const apesLast: ViewState = { ...on, layers: withLayer(both, 'apes', true) };
    grass.show?.(apesLast, JD);
    apes.show?.(apesLast, JD);
    expect(visible()).toEqual(['ape-figure']);
  });
});
