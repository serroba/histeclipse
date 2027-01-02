// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import tetrapodSites from '../../../public/data/tetrapods.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountTetrapods } from '../tetrapods/body';
import { mountSynapsids } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'synapsids', true),
  ma: 200,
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

describe('The road to mammals, the feature’s body (#1759)', () => {
  it('says it is loading, then marks the finds near the moment, Morganucodon among them', async () => {
    const fake = fakeContext();
    const shown = mountSynapsids(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the road to mammals’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('morganucodon');
    expect(shown.finds?.(on)).toContain(311);
    shown.pick?.('kuehneotherium');
    expect(fake.cards.at(-1)?.title).toBe('Kuehneotherium, beside Morganucodon');
    // Its picture comes with it: a link to the figure in its closed paper.
    expect(fake.cards.at(-1)?.links[0]?.label).toMatch(/^Extended Data Fig\. 3f–i in Gill/);
  });

  it('shows “From jaw to ear” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountSynapsids(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="synapsid-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="eocasea-martini"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual(['Eocasea, the oldest caseid']);
    shown.show?.({ ...on, deepScale: 'ice' }, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the four-limbed animals on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const mammals = mountSynapsids(fakeContext(slot).context);
    const tetrapods = mountTetrapods(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const both = withLayer(off.layers, 'tetrapods', true);
    const mammalsLast: ViewState = { ...on, ma: 318, layers: withLayer(both, 'synapsids', true) };
    mammals.show?.(mammalsLast, JD);
    tetrapods.show?.(mammalsLast, JD);
    expect(visible()).toEqual(['synapsid-figure']);
  });
});
