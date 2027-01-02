// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/flight.json';
import synapsidSites from '../../../public/data/synapsids.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountSynapsids } from '../synapsids/body';
import { mountFlight } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'flight', true),
  ma: 150,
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
        new Response(JSON.stringify(url.endsWith('synapsids.json') ? synapsidSites : sites)),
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

describe('Flight, four times, the feature’s body (#1763)', () => {
  it('says it is loading, then marks the finds near the moment, Archaeopteryx among them', async () => {
    const fake = fakeContext();
    const shown = mountFlight(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading Flight, four times’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('archaeopteryx-flight');
    expect(shown.finds?.(on)).toContain(325.25);
    shown.pick?.('crayssac-landing-trackway');
    expect(fake.cards.at(-1)?.title).toBe('Crayssac: a pterosaur lands');
    // Its picture comes with it: a link to the figure in its closed paper.
    expect(fake.cards.at(-1)?.links[0]?.label).toMatch(/^Fig\. 1 in Mazin/);
  });

  it('shows “Four wings” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountFlight(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="flight-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="meganeura-monyi"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual([
      'Meganeura, the griffinfly of Commentry',
    ]);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the road to mammals on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const flight = mountFlight(fakeContext(slot).context);
    const mammals = mountSynapsids(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'synapsids', true);
    const flightLast: ViewState = { ...on, ma: 200, layers: withLayer(both, 'flight', true) };
    flight.show?.(flightLast, JD);
    mammals.show?.(flightLast, JD);
    expect(visible()).toEqual(['flight-figure']);
  });
});
