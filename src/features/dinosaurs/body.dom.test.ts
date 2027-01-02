// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import flightSites from '../../../public/data/flight.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountFlight } from '../flight/body';
import { mountDinosaurs } from './body';
import { fakeFinds } from '../finds.fixture';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'dinosaurs', true),
  ma: 230,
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
        new Response(JSON.stringify(url.endsWith('flight.json') ? flightSites : sites)),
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

describe('the dinosaurs, the feature’s body (#1767)', () => {
  it('says it is loading, then marks the finds near the moment, Eoraptor among them', async () => {
    const fake = fakeContext();
    const shown = mountDinosaurs(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the dinosaurs’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('eoraptor');
    expect(shown.finds?.(on)).toContain(244.23);
    shown.pick?.('pisanosaurus');
    expect(fake.cards.at(-1)?.title).toBe(
      'Pisanosaurus: the first ornithischian, or a silesaurid?',
    );
    // Its picture comes with it: a link to the figure in its closed paper.
    expect(fake.cards.at(-1)?.links[0]?.label).toMatch(/^Fig\. 1 in Agnolín/);
  });

  it('shows “The dinosaur tree” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountDinosaurs(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="dinosaur-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="tanis-spring"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual(['Tanis: the impact came in spring']);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with Flight on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const dinosaurs = mountDinosaurs(fakeContext(slot).context);
    const flight = mountFlight(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'flight', true);
    const dinosaursLast: ViewState = { ...on, ma: 150, layers: withLayer(both, 'dinosaurs', true) };
    dinosaurs.show?.(dinosaursLast, JD);
    flight.show?.(dinosaursLast, JD);
    expect(visible()).toEqual(['dinosaur-figure']);
  });
});
