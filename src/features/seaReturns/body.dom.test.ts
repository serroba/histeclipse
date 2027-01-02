// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import tetrapodSites from '../../../public/data/tetrapods.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountTetrapods } from '../tetrapods/body';
import { mountSeaReturns } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'seaReturns', true), ma: 47.5 };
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
        new Response(JSON.stringify(url.endsWith('tetrapods.json') ? tetrapodSites : sites)),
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

describe('Back to the water, the feature’s body (#1753)', () => {
  it('says it is loading, then marks the finds near the moment, Maiacetus among them', async () => {
    const fake = fakeContext();
    const shown = mountSeaReturns(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the finds of the animals that went back to the sea…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('maiacetus');
    expect(shown.finds?.(on)).toContain(249.9);
    shown.pick?.('maiacetus');
    expect(fake.cards.at(-1)?.title).toBe('Maiacetus, the mother whale and her foetus');
    // Its picture comes with it: the paper's figure, on Commons.
    expect(fake.cards.at(-1)?.image?.alt).toContain('GSP-UM 3475a');
  });

  it('shows “Returns to the sea” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountSeaReturns(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="sea-return-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="thalassocnus"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual([
      'Thalassocnus, the sloth that went to sea',
    ]);
    shown.show?.(off, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the four-limbed animals on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const sea = mountSeaReturns(fakeContext(slot).context);
    const tetrapods = mountTetrapods(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const seaLast: ViewState = {
      ...on,
      layers: withLayer(withLayer(off.layers, 'tetrapods', true), 'seaReturns', true),
    };
    sea.show?.(seaLast, JD);
    tetrapods.show?.(seaLast, JD);
    expect(visible()).toEqual(['sea-return-figure']);
    const tetrapodsLast: ViewState = { ...on, layers: withLayer(on.layers, 'tetrapods', true) };
    sea.show?.(tetrapodsLast, JD);
    tetrapods.show?.(tetrapodsLast, JD);
    expect(visible()).toEqual(['tetrapod-figure']);
  });
});
