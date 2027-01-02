// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import type { Lit } from '../../globe/placesLayer';
import type { RingPin } from '../../globe/ringPins';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { FeatureContext } from '../feature';
import { mountAncientMining } from './body';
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
  const setCamera = vi.fn();
  let told = false;
  const refresh = vi.fn();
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
    timeline: { travelling: () => false },
    cards: {
      tell: (_by: string, thing: Thing | null) => {
        told = thing !== null;
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    change: (next: (state: ViewState) => ViewState) => {
      next(on);
    },
    refresh,
    notify: vi.fn(),
  } as unknown as FeatureContext<'cards' | 'camera' | 'timeline'>;
  const feature = mountAncientMining(context);
  const names = drawn.at(-1);
  return {
    feature,
    context,
    refresh,
    cards,
    setCamera,
    told: () => told,
    lights: drawn.slice(0, -1),
    named: () => names?.mock.lastCall?.[0] as readonly RingPin[] | null | undefined,
  };
}

async function loaded() {
  const made = mounted();
  made.feature.show?.(inYear(150), JD);
  await vi.waitFor(() => {
    expect(made.refresh).toHaveBeenCalled();
    made.feature.show?.(inYear(150), JD);
    expect(made.named()).not.toBeUndefined();
  });
  return made;
}

describe('the Roman mines on the globe (#2079)', () => {
  it('Given the layer off, Then nothing is asked for, drawn or said', () => {
    const { feature, lights, refresh } = mounted();
    feature.show?.(off, JD);
    expect(refresh).not.toHaveBeenCalled();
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

  it('Given a name tapped, Then the view flies to it and tells of it, and lets it go once out of work; a name not known does nothing', async () => {
    const { feature, cards, named, setCamera, told } = await loaded();
    const mine = named()?.find(({ label }) => label === 'Las Médulas');
    feature.pick?.(String(mine?.index));
    feature.pick?.('99999');
    expect(cards.map(({ title }) => title)).toEqual(['Las Médulas']);
    expect(cards[0]?.facts[0]).toEqual(['What', 'A Roman mine in today’s Spain.']);
    const [latitude = 0, longitude = 0] = mine?.at ?? [];
    const camera = { target: { latitude, longitude }, distance: 1.05 };
    expect(setCamera.mock.calls).toEqual([[camera]]);
    feature.show?.({ ...inYear(150), camera }, JD);
    expect(told()).toBe(true);
    feature.show?.({ ...inYear(1500), camera }, JD);
    expect(told()).toBe(false);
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
    const near = { ...on, camera: { ...on.camera, distance: 1.1 } };
    expect(ancientMiningFeature.watches(near).at(-1)).toBe(near.camera);
    expect(ancientMiningFeature.watches({ ...near, ma: 66 }).at(-1)).toBeNull();
    expect(ancientMiningFeature.picks).toBe('mine');
    const { context } = mounted();
    const front = ancientMiningFeature.mount(context, context);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});
