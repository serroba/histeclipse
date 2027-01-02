// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/reefs.json';
import dinosaurSites from '../../../public/data/dinosaurs.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountDinosaurs } from '../dinosaurs/body';
import { mountReefs } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'reefs', true),
  ma: 262,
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
        new Response(JSON.stringify(url.endsWith('dinosaurs.json') ? dinosaurSites : sites)),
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

describe('the reef builders, the feature’s body (#1770)', () => {
  it('says it is loading, then marks the reefs near the moment, the Capitan among them, its card with its picture', async () => {
    const fake = fakeContext();
    const shown = mountReefs(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the reef builders’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('capitan-reef');
    expect(shown.finds?.(on)).toContain(262.07);
    shown.pick?.('capitan-reef');
    expect(fake.cards.at(-1)?.title).toBe('The Capitan Reef, Guadalupe Mountains');
    expect(fake.cards.at(-1)?.image?.credit).toMatch(/via Wikimedia Commons$/);
  });

  it('shows “Who built the reefs” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountReefs(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="reef-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="aldabra-limestone"]')?.click();
    expect(fake.cards.at(-1)?.title).toBe('The Aldabra Limestone, Seychelles');
    expect(fake.cards.at(-1)?.image?.src).toBe('/pictures/finds/reefs/aldabra-limestone.webp');
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the dinosaurs on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const reefs = mountReefs(fakeContext(slot).context);
    const dinosaurs = mountDinosaurs(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'dinosaurs', true);
    const reefsLast: ViewState = { ...on, ma: 200, layers: withLayer(both, 'reefs', true) };
    reefs.show?.(reefsLast, JD);
    dinosaurs.show?.(reefsLast, JD);
    expect(visible()).toEqual(['reef-figure']);
  });
});
