// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { Group, Points, Scene, type PointsMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { loadHeliosphere } from '../../astro/heliosphere';
import type { LayerHost, Triple } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Capability, FeatureContext } from '../feature';
import type { Thing } from '../../ui/told/things';
import { crossingCard, crossingName, sceneEdges } from './edges';
import { heliosphereFeature } from '.';

const text = readFileSync('public/data/heliosphere.json', 'utf8');
const heliosphere = await loadHeliosphere('x', () => Promise.resolve(new Response(text)));
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'heliosphere', true) };
const JD = 2460000.5;
const AU = 149_597_870.7;

function mounted({ toScene = true, failing = false } = {}) {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const scene = new Scene();
  const told: (Thing | null)[] = [];
  const camera = vi.fn();
  const change = vi.fn();
  const host = {
    scene,
    container,
    pickable: () => undefined,
    afterRender: () => undefined,
    layOutNames: () => undefined,
    spaceToScene: () =>
      toScene ? (km: Triple) => km.map((x) => x / 6378) as unknown as Triple : null,
    requestRender: vi.fn(),
  } as unknown as LayerHost;
  const refresh = vi.fn();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: () =>
      failing ? Promise.reject(new Error('offline')) : Promise.resolve(new Response(text)),
    globe: { addLayer: (factory: (h: LayerHost) => unknown) => factory(host) },
    notify,
    refresh,
    cards: { tell: (_: string, thing: Thing | null) => told.push(thing) },
    camera: { setCamera: camera },
    change,
  } as unknown as FeatureContext<Capability>;
  const shown = heliosphereFeature.mount(context, context);
  return {
    shown,
    container,
    scene,
    told,
    camera,
    change,
    refresh,
    notify,
    shells: () => scene.children.find((child) => child instanceof Group),
    dots: () => scene.children.find((child): child is Points => child instanceof Points),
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

describe('the heliosphere’s edges as drawn and told (#1329)', () => {
  it('Given the Sun from Earth, Then each crossing is placed from it, and the shells sized', () => {
    const sun = [AU, 0, 0] as const;
    const edges = sceneEdges(heliosphere, sun);
    expect(edges.shells.map((shell) => shell.km / AU)).toEqual([
      expect.closeTo(88.85, 2),
      expect.closeTo(120.3, 2),
    ]);
    const first = heliosphere.crossings[0];
    expect(edges.crossings[0]?.km[0]).toBe(AU + (first?.km[0] ?? 0));
    expect(edges.crossings.map((c) => c.name)).toEqual([
      'Voyager 1 · termination shock, 2004',
      'Voyager 2 · termination shock, 2007',
      'Voyager 1 · heliopause, 2012',
      'Voyager 2 · heliopause, 2018',
    ]);
  });

  it('Given Voyager 1’s heliopause crossing, Then it is told when, how far and what it saw', () => {
    const crossing = heliosphere.crossings[2];
    if (crossing === undefined) throw new Error('no crossing');
    expect(crossingName(crossing)).toBe('Voyager 1 · heliopause, 2012');
    const card = crossingCard(crossing);
    const facts = new Map(card.facts);
    expect(card.title).toBe('Voyager 1 crosses the heliopause');
    expect(facts.get('What')).toContain(
      'Voyager 1 crossed it on 25 August 2012, 121.6 times as far from the Sun as Earth is.',
    );
    expect(facts.get('What it saw')).toContain('cosmic rays');
    expect(card.links[0]?.href).toBe('https://doi.org/10.1126/science.1236408');
  });

  it('is shown again as the layers change, and as the zoom fades it', () => {
    expect(heliosphereFeature.watches(on)).toEqual([on.layers, 1]);
    expect(heliosphereFeature.watches(off)).toEqual([off.layers, 0]);
  });

  it('Given the layer off, Then the zoom draws the edges far out, fading in and out (#2245)', async () => {
    const out = (distance: number): ViewState => ({
      ...off,
      camera: { ...off.camera, distance },
    });
    const { shown, dots, container, refresh } = mounted();
    shown.show?.(out(7_000_000), JD);
    expect(shown.load?.()).toBeNull();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    const strength = () => (dots()?.material as PointsMaterial).opacity;
    shown.show?.(out(7_000_000), JD);
    expect(container.dataset['heliosphere']).toBe('4');
    expect(strength()).toBe(1);
    shown.show?.(out(4_500_000), JD);
    expect(strength()).toBeGreaterThan(0);
    expect(strength()).toBeLessThan(1);
    // At the Kuiper belt stop their lines would cross the whole view: not drawn.
    shown.show?.(out(3_750_000), JD);
    expect(container.dataset['heliosphere']).toBeUndefined();
  });

  it('Given the layer off, Then nothing is drawn', () => {
    const { shown, shells, container } = mounted();
    shown.show?.(off, JD);
    expect(shells()?.visible).toBe(false);
    expect(container.dataset['heliosphere']).toBeUndefined();
  });

  it('Given it on, Then the shells and the four crossings are drawn, named, each gone to and told of', async () => {
    const { shown, shells, dots, container, told, camera, change } = await loaded();
    expect(shells()?.visible).toBe(true);
    expect(dots()?.geometry.drawRange.count).toBe(4);
    expect(container.dataset['heliosphere']).toBe('4');
    const names = [...container.querySelectorAll('.heliosphere-name')].map(
      (each) => each.textContent,
    );
    expect(names).toContain('Voyager 2 · heliopause, 2018');
    shown.pick?.('3');
    const thing = told.at(-1);
    expect(thing && 'card' in thing ? thing.card.title : '').toBe(
      'Voyager 2 crosses the heliopause',
    );
    // From beyond it, with the edges in full, the Sun behind it.
    const at = (change.mock.calls[0]?.[0] as (state: ViewState) => ViewState)(on);
    expect(at).toMatchObject({ focus: 'sun', view: 'free', on: null });
    expect(camera).toHaveBeenCalledWith(at.camera);
    expect((at.camera.distance * 695_700) / AU).toBeCloseTo(287.4, 0);
    const named = () =>
      [...container.querySelectorAll('.heliosphere-name')].map((each) => each.textContent);
    shown.show?.(on, JD);
    expect(named()).toContain('Voyager 2');
    thing?.away?.();
    shown.show?.(on, JD);
    expect(named()).toContain('Voyager 2 · heliopause, 2018');
    const before = told.length;
    shown.pick?.('9');
    expect(told).toHaveLength(before);
    // The zoom fades the edges out: nothing is told of them.
    shown.show?.(off, JD);
    expect(told.at(-1)).toBeNull();
  });

  it('Given the globe has no moment yet, Then nothing is drawn', async () => {
    const { shells, container } = await loaded({ toScene: false });
    expect(shells()?.visible).toBe(false);
    expect(container.dataset['heliosphere']).toBeUndefined();
  });

  it('Given the crossings cannot be loaded, Then it says so', async () => {
    const { shown, notify } = mounted({ failing: true });
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(
        'Could not load the heliosphere’s edges: offline',
        expect.any(Function),
      );
    });
  });
});
