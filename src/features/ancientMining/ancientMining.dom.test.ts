// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import type { Lit } from '../extraction/places/placesLayer';
import { mountAncientMining } from './body';
import { minePins } from './minePins';
import type { NamedMine } from './worked';
import { ancientMiningFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'ancientMining', true),
  location: { latitude: 37.7, longitude: -6.6 },
};
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

function mounted() {
  const drawn: ReturnType<typeof vi.fn>[] = [];
  const cards: MarkerCardContent[] = [];
  let travelling = false;
  const context = {
    base: '/',
    fetchJson: (url: string) => Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8'))),
    globe: {
      addLayer: () => {
        const update = vi.fn();
        drawn.push(update);
        return { update };
      },
    },
    timeline: { travelling: () => travelling },
    cards: { show: (card: MarkerCardContent) => cards.push(card) },
    refresh: vi.fn(),
    notify: vi.fn(),
  } as unknown as FeatureContext<'cards' | 'timeline'>;
  const feature = mountAncientMining(context);
  const names = drawn.at(-1);
  return {
    feature,
    context,
    cards,
    lights: drawn.slice(0, -1),
    named: () => names?.mock.lastCall?.[0] as readonly NamedMine[] | null | undefined,
    travel: (is: boolean) => (travelling = is),
  };
}

async function loaded() {
  const made = mounted();
  made.feature.show?.(inYear(150), JD);
  await vi.waitFor(() => {
    expect(made.context.refresh).toHaveBeenCalled();
    made.feature.show?.(inYear(150), JD);
    expect(made.named()).not.toBeUndefined();
  });
  return made;
}

describe('the Roman mines on the globe (#2079)', () => {
  it('Given the layer off, Then nothing is asked for, drawn or said', () => {
    const { feature, lights, context } = mounted();
    feature.show?.(off, JD);
    expect(context.refresh).not.toHaveBeenCalled();
    expect(lights.every((light) => light.mock.calls.length === 0)).toBe(true);
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off)]).toEqual([null, null, null]);
    feature.pick?.('0');
  });

  it('Given 150 CE, Then the mines light by what they dug, and the known ones are named', async () => {
    const { feature, lights, named } = await loaded();
    const lit = lights.map((light) => light.mock.lastCall?.[0] as Lit);
    expect(lit.reduce((sum, { at }) => sum + at.length, 0)).toBe(1388);
    expect(lit.every(({ at, light }) => at.length === light.length)).toBe(true);
    expect(named()?.map(({ label }) => label)).toContain('Riotinto');
    expect(feature.said?.()).toContain('dated to 150 CE');
    expect(feature.brief?.()?.short).toContain('undated');
    expect(feature.here?.(inYear(150))).toMatchObject({ title: 'Ancient mining' });
    expect(feature.here?.({ ...inYear(150), location: null })).toBeNull();
    expect(feature.load?.()).toBeNull();
  });

  it('Given the same year again, Then nothing is drawn again; another year is', async () => {
    const { feature, lights } = await loaded();
    const [gold] = lights;
    const before = gold?.mock.calls.length ?? 0;
    feature.show?.(inYear(150), JD);
    expect(gold?.mock.calls.length).toBe(before);
    feature.show?.(inYear(300), JD);
    expect(gold?.mock.calls.length).toBe(before + 1);
  });

  it('Given a name tapped, Then its card opens; a name no longer known opens none', async () => {
    const { feature, cards, named } = await loaded();
    const mine = named()?.find(({ label }) => label === 'Las Médulas');
    feature.pick?.(String(mine?.index));
    feature.pick?.('99999');
    expect(cards.map(({ title }) => title)).toEqual(['Las Médulas']);
  });

  it('Given the layer turned off, Then its lights and names go, once', async () => {
    const { feature, lights, named } = await loaded();
    feature.show?.(off, JD);
    feature.show?.(off, JD);
    expect(lights.every((light) => light.mock.lastCall?.[0] === null)).toBe(true);
    expect(named()).toBeNull();
    expect(feature.said?.()).toBeNull();
  });

  it('Given its front, Then it watches the layers and wants its body only over the years', () => {
    expect(ancientMiningFeature.watches(on)[0]).toBe(on.layers);
    expect(ancientMiningFeature.picks).toBe('mine');
    const { context } = mounted();
    const front = ancientMiningFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('the names of the well-known mines', () => {
  it('are buttons on the mines, laid out again only when they change', () => {
    const show =
      vi.fn<(labels: { element: HTMLElement; point: unknown; anchor?: number }[] | null) => void>();
    const container = document.createElement('div');
    const layer = minePins({
      container,
      pickable: vi.fn(),
      surfaceLabels: () => ({ show }),
    } as unknown as LayerHost);
    const named: NamedMine[] = [
      {
        index: 7,
        label: 'Laurion',
        mine: [37.71, 24.012, 'Laurion', 'Greece', [1, 2], null, null, null, null],
      },
    ];
    layer.update(named);
    layer.update([...named]);
    expect(show).toHaveBeenCalledTimes(1);
    const [pin] = show.mock.lastCall?.[0] ?? [];
    expect(pin?.element.dataset['pick']).toBe('mine:7');
    expect(pin?.element.getAttribute('aria-label')).toBe('Laurion, a Roman mine: details');
    expect(pin?.point).toEqual({ latitude: 37.71, longitude: 24.012 });
    expect(pin?.anchor).toBe(8.5);
    layer.update(null);
    expect(show.mock.lastCall?.[0]).toBeNull();
  });
});
