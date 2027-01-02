// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import horseSites from '../../../public/data/horses.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountHorses } from '../horses/body';
import { mountGrasslands } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'grasslands', true),
  ma: 7.24,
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
        new Response(JSON.stringify(url.endsWith('horses.json') ? horseSites : sites)),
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

describe('the grasslands, the feature’s body (#1781)', () => {
  it('says it is loading, then marks the finds near the moment, Pikermi among them, its card with its picture', async () => {
    const fake = fakeContext();
    const shown = mountGrasslands(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the grasslands’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('pikermi-c4-phytoliths');
    expect(shown.finds?.(on)).toContain(7.24);
    shown.pick?.('pikermi-c4-phytoliths');
    expect(fake.cards.at(-1)?.title).toBe('Pikermi: a C4 savanna in Greece?');
    expect(fake.cards.at(-1)?.image?.src).toBe(
      '/pictures/finds/grasslands/pikermi-c4-phytoliths.webp',
    );
  });

  it('shows “Where the grass spread” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountGrasslands(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="grass-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="mazongshan-equijubus-grass"]')?.click();
    expect(fake.cards.at(-1)?.title).toBe('Grass on a dinosaur’s teeth, Mazongshan');
    expect(fake.cards.at(-1)?.image?.credit).toMatch(/via Wikimedia Commons$/);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the horses on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const horses = mountHorses(fakeContext(slot).context);
    const grass = mountGrasslands(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'horses', true);
    const grassLast: ViewState = { ...on, layers: withLayer(both, 'grasslands', true) };
    horses.show?.(grassLast, JD);
    grass.show?.(grassLast, JD);
    expect(visible()).toEqual(['grass-figure']);
  });
});
