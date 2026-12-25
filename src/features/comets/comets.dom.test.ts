// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { Group, LineSegments, Points, Scene, type PointsMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { PlanetEphemeris } from '../../astro/planets';
import type { LayerHost, Triple } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { cometsFeature } from '.';

const text = readFileSync('public/data/comets.json', 'utf8');
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'comets', true) };
/** The layer off, out at `distance` from Earth, in its radii. */
const out = (distance: number): ViewState => ({
  ...off,
  camera: { ...off.camera, distance },
});
/** 9 February 1986, Halley's comet at perihelion. */
const JD = 2446470.5;

/** The feature on a fake globe: a real scene and container, the host's other parts recorded. */
function mounted({ planetsLoaded = true, toScene = true, failing = false } = {}) {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const scene = new Scene();
  const cards: MarkerCardContent[] = [];
  const renders = vi.fn();
  const laidOut: unknown[] = [];
  let afterRender: (() => void) | null = null;
  const host = {
    scene,
    container,
    pickable: () => undefined,
    afterRender: (place: () => void) => {
      afterRender = place;
    },
    layOutNames: (names: unknown[]) => laidOut.push(names),
    spaceToScene: () =>
      toScene ? (km: Triple) => km.map((x) => x / 6378) as unknown as Triple : null,
    requestRender: renders,
  } as unknown as LayerHost;
  const refresh = vi.fn();
  const notify = vi.fn();
  const loadPlanets = vi.fn();
  const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
  const planets = { heliocentric: () => [-1.2e8, 8e7, 3.5e7] } as unknown as PlanetEphemeris;
  const context = {
    base: '/',
    fetchJson: () =>
      failing ? Promise.reject(new Error('offline')) : Promise.resolve(new Response(text)),
    globe: { addLayer: (factory: (h: LayerHost) => unknown) => factory(host) },
    notify,
    refresh,
    change,
    cards: { show: (card: MarkerCardContent) => cards.push(card) },
    ephemerides: { planets: () => (planetsLoaded ? planets : null), loadPlanets },
  } as unknown as FeatureContext<Capability>;
  const shown = cometsFeature.mount(context, context);
  const group = () => scene.children.find((child) => child instanceof Group);
  return {
    shown,
    container,
    group,
    cards,
    refresh,
    change,
    notify,
    loadPlanets,
    renders,
    laidOut,
    frame: () => afterRender?.(),
  };
}

async function loaded(options = {}) {
  const made = mounted(options);
  made.shown.show?.(on, JD);
  await vi.waitFor(() => {
    expect(made.refresh).toHaveBeenCalled();
  });
  made.shown.show?.(on, JD);
  return made;
}

describe('the comets as a feature (#1329)', () => {
  it('is shown again as the layers change, and as the zoom fades it, not between', () => {
    expect(cometsFeature.watches(on)).toEqual([on.layers, 1]);
    expect(cometsFeature.watches(off)).toEqual([off.layers, 0]);
    expect(cometsFeature.watches(out(60_000))).toEqual(cometsFeature.watches(out(300_000)));
    expect(cometsFeature.watches(out(5_000))).not.toEqual(cometsFeature.watches(out(6_000)));
  });

  it('Given the layer off, Then the zoom draws them out among the planets, fading in and out (#2245)', async () => {
    const { shown, container, group, refresh, cards, change } = mounted();
    shown.show?.(out(60_000), JD);
    // No chip: it is not a layer turned on.
    expect(shown.load?.()).toBeNull();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    const dot = () => {
      const points = group()?.children.find((child) => child instanceof Points);
      return (points?.material as PointsMaterial).opacity;
    };
    shown.show?.(out(60_000), JD);
    expect(Number(container.dataset['comets'])).toBeGreaterThan(1);
    expect(dot()).toBe(1);
    shown.show?.(out(6_000), JD);
    expect(dot()).toBeGreaterThan(0);
    expect(dot()).toBeLessThan(1);
    expect(container.querySelector<HTMLElement>('.comet-name')?.style.opacity).toBe(String(dot()));
    // A card there offers to keep the date, which turns the layer on.
    shown.pick?.('halley');
    expect(cards[0]?.action?.label).toBe('Follow the comets by date');
    cards[0]?.action?.run();
    expect(change.mock.lastCall?.[0](off).layers.has('comets')).toBe(true);
    shown.show?.(on, JD);
    shown.pick?.('halley');
    expect(cards[1]?.action).toBeUndefined();
    for (const gone of [out(3), out(20_000_000), { ...out(60_000), mode: 'sky' as const }]) {
      shown.show?.(out(60_000), JD);
      shown.show?.(gone, JD);
      expect(container.dataset['comets']).toBeUndefined();
    }
  });

  it('Given the layer off, or deep time, Then nothing is drawn', () => {
    const { shown, group, container } = mounted();
    shown.show?.(off, JD);
    expect(group()?.visible).toBe(false);
    shown.show?.({ ...on, ma: 100 }, JD);
    expect(group()?.visible).toBe(false);
    expect(container.dataset['comets']).toBeUndefined();
  });

  it('Given it on in 1986, Then Halley’s and the others on a return are drawn, named, tails and all', async () => {
    const { container, group, frame, laidOut } = await loaded();
    expect(Number(container.dataset['comets'])).toBeGreaterThan(1);
    const marks = group();
    expect(marks?.visible).toBe(true);
    const dots = marks?.children.find((child): child is Points => child instanceof Points);
    const tails = marks?.children.find(
      (child): child is LineSegments => child instanceof LineSegments,
    );
    expect(dots?.geometry.drawRange.count).toBe(Number(container.dataset['comets']));
    expect(tails?.geometry.drawRange.count).toBe(2 * Number(container.dataset['comets']));
    const names = [...container.querySelectorAll('.comet-name')].map((each) => each.textContent);
    expect(names).toContain('Halley');
    frame();
    expect(laidOut).toHaveLength(1);
  });

  it('Given a tap on Halley’s name, Then its card; on a comet not drawn, none', async () => {
    const { shown, cards } = await loaded();
    shown.pick?.('halley');
    expect(cards[0]?.title).toBe('Halley');
    shown.pick?.('no-such-comet');
    // Encke's comet had no return in 1600: no card.
    shown.show?.(on, 2_305_448);
    shown.pick?.('encke');
    expect(cards).toHaveLength(1);
  });

  it('Given the planets not yet loaded, Then it asks for them and waits', async () => {
    const { shown, loadPlanets, container, refresh } = mounted({ planetsLoaded: false });
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    expect(loadPlanets).toHaveBeenCalled();
    expect(container.dataset['comets']).toBeUndefined();
  });

  it('Given the globe has no moment yet, Then nothing is drawn', async () => {
    const { group, container } = await loaded({ toScene: false });
    expect(group()?.visible).toBe(false);
    expect(container.dataset['comets']).toBeUndefined();
  });

  it('Given the orbits cannot be loaded, Then it says so, once', async () => {
    const { shown, notify } = mounted({ failing: true });
    shown.show?.(on, JD);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(
        'Could not load the comets: offline',
        expect.any(Function),
      );
    });
  });
});
