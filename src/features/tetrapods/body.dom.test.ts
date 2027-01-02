// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import treeSites from '../../../public/data/trees.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { mountTrees } from '../trees/body';
import { mountTetrapods } from './body';
import { fakeFinds } from '../../test/fakes';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'tetrapods', true), ma: 381 };
const JD = 2451545;

function fakeContext(chartSlot = document.createElement('div')) {
  const drawn: unknown[] = [];
  const cards: MarkerCardContent[] = [];
  const refresh = vi.fn();
  const context = {
    deepTime: { chartSlot },
    base: '/',
    fetchJson: (url: string) =>
      Promise.resolve(new Response(JSON.stringify(url.endsWith('trees.json') ? treeSites : sites))),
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

describe('the four-limbed animals, the feature’s body (#1728)', () => {
  it('says it is loading, then marks the finds near the moment, Tiktaalik among them, from a file reaching past 300 Ma', async () => {
    const fake = fakeContext();
    const shown = mountTetrapods(fake.context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the four-limbed animals’ finds…');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(marked(fake.drawn)).toContain('tiktaalik');
    expect(shown.finds?.(on)).toContain(409);
    shown.pick?.('tiktaalik');
    expect(fake.cards.at(-1)?.title).toBe('Tiktaalik');
    // Its picture comes with it: a cast, said as one.
    expect(fake.cards.at(-1)?.image?.alt).toMatch(/^A cast/);
  });

  it('marks Hylonomus, the story’s end, near 318 million years ago', async () => {
    const fake = fakeContext();
    const shown = mountTetrapods(fake.context);
    const late: ViewState = { ...on, ma: 318 };
    shown.show?.(late, JD);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(late, JD);
    expect(marked(fake.drawn)).toEqual(['hylonomus']);
  });

  it('shows “From fins to limbs” while on, its dots opening their cards, at any age', async () => {
    const fake = fakeContext();
    const shown = mountTetrapods(fake.context);
    shown.show?.(on, JD);
    const figure = fake.chartSlot.querySelector<HTMLElement>('[data-testid="tetrapod-figure"]');
    expect(figure?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(fake.chartSlot.querySelectorAll('[data-find]')).toHaveLength(sites.sites.length);
    fake.chartSlot.querySelector<HTMLElement>('[data-find="hylonomus"]')?.click();
    expect(fake.cards.map((card) => card.title)).toEqual(['Hylonomus, an early egg-layer']);
    shown.show?.(off, JD);
    expect(figure?.hidden).toBe(true);
  });

  it('with the trees on too, shows only the figure of the layer turned on last', () => {
    const slot = document.createElement('div');
    const tetrapods = mountTetrapods(fakeContext(slot).context);
    const trees = mountTrees(fakeContext(slot).context);
    const visible = () =>
      [...slot.querySelectorAll<HTMLElement>('figure')]
        .filter((figure) => figure.hidden !== true)
        .map((figure) => figure.dataset['testid']);
    const tetrapodsLast: ViewState = {
      ...on,
      layers: withLayer(withLayer(off.layers, 'trees', true), 'tetrapods', true),
    };
    tetrapods.show?.(tetrapodsLast, JD);
    trees.show?.(tetrapodsLast, JD);
    expect(visible()).toEqual(['tetrapod-figure']);
    const treesLast: ViewState = { ...on, layers: withLayer(on.layers, 'trees', true) };
    tetrapods.show?.(treesLast, JD);
    trees.show?.(treesLast, JD);
    expect(visible()).toEqual(['tree-figure']);
  });
});
