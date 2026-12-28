// @vitest-environment happy-dom
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import type { StarPoints } from '../../data/nearbyStars';
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { galaxyHere } from './galaxyHere';
import { LY } from './topicLight';

type Triple = readonly [number, number, number];
const holes = data.holes as readonly BlackHole[];
const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const toScene = (km: Triple) => km.map((each) => each / 6378.137) as unknown as Triple;
const SUN = new Vector3(...toScene(SUN_KM));
const rest = { ma: 0, sunKm: SUN_KM, topic: 'rest' } as const;
const outside = defaultViewState(new Date('2026-12-26T00:00:00Z'));

function mounted(start: ViewState = outside) {
  const camera = new PerspectiveCamera(35, 1, 1e-4, 2e16);
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  container.append(canvas);
  document.body.replaceChildren(container);
  Object.defineProperty(container, 'clientWidth', { value: 800 });
  Object.defineProperty(container, 'clientHeight', { value: 800 });
  const hooks: (() => void)[] = [];
  const host = {
    camera,
    container,
    pickable: vi.fn(),
    afterRender: (place: () => void) => hooks.push(place),
    spaceToScene: () => toScene,
  } as unknown as LayerHost;
  let state = start;
  const refill = vi.fn();
  const here = galaxyHere(
    {
      globe: { addLayer: (factory: (host: LayerHost) => unknown) => factory(host) },
      change: (update: (state: ViewState) => ViewState) => {
        state = update(state);
      },
    } as unknown as FeatureContext<'cards'>,
    () => ({ refill }),
    () => holes,
  );
  const look = (distance = 2.3e14) => {
    camera.position.copy(SUN).add(new Vector3(0, 0, distance));
    camera.lookAt(SUN);
    camera.updateMatrixWorld(true);
    for (const hook of hooks) hook();
  };
  const tap = (x: number, y: number) => {
    const at = { bubbles: true, clientX: x, clientY: y };
    canvas.dispatchEvent(new MouseEvent('pointerdown', at));
    canvas.dispatchEvent(new MouseEvent('click', at));
  };
  const ring = () => container.querySelector<HTMLElement>('.galaxy-here-ring');
  return { here, look, tap, ring, refill, state: () => state };
}

describe('“what is here?” as the Milky Way has it (#2334)', () => {
  it('keeps what a tap found for the drawer, and rings it until the drawer shuts it', () => {
    const { here, look, tap, ring, refill, state } = mounted();
    here.update(rest);
    look();
    expect(here.shown()).toBeNull();
    tap(400, 400);
    const shown = here.shown();
    expect(shown?.found.groups.map(({ kind }) => kind)).toContain('black-holes');
    expect(refill).toHaveBeenCalledTimes(1);
    expect(ring()?.hidden).toBe(false);
    // Nothing was open: the view's state is left as it was.
    expect(state()).toBe(outside);

    shown?.close();
    expect(here.shown()).toBeNull();
    expect(ring()?.hidden).toBe(true);
    expect(refill).toHaveBeenCalledTimes(2);
    // Shut already: nothing more to tell.
    shown?.close();
    expect(refill).toHaveBeenCalledTimes(2);
  });

  it('takes the place of the topic or the map the drawer had open', () => {
    const open = {
      ...outside,
      topic: 'nebulae' as const,
      layers: withLayer(outside.layers, 'milkyWay', true),
    };
    const { here, look, tap, state } = mounted(open);
    here.update({ ...rest, topic: 'nebulae' });
    look();
    tap(400, 400);
    expect(state().topic).toBeNull();
    expect(state().layers.has('milkyWay')).toBe(false);
    expect(here.shown()).not.toBeNull();
  });

  it('shuts the drawer back to its row on a tap in empty space', () => {
    const { here, look, tap, refill, state } = mounted({ ...outside, topic: 'arms' });
    here.update(rest);
    look();
    tap(400, 400);
    expect(here.shown()).not.toBeNull();
    look(3e14);
    tap(4, 4);
    expect(here.shown()).toBeNull();
    expect(state().topic).toBeNull();
    expect(refill).toHaveBeenCalledTimes(2);
  });

  it('counts the stars measured one by one once they have come', () => {
    const { here, look, tap } = mounted();
    here.update(rest);
    look();
    tap(400, 400);
    expect(here.shown()?.found.groups[0]).toMatchObject({ kind: 'stars', count: 1 });
    const positions = new Float32Array(9);
    const stars: StarPoints = { count: 3, positions, absolute: positions, colours: positions };
    here.stars(stars);
    tap(400, 400);
    expect(here.shown()?.found.groups[0]).toMatchObject({ kind: 'stars', count: 4 });
  });

  it('forgets what it found when a topic opens, the Galaxy is left, or the camera goes in', () => {
    const { here, look, tap, ring } = mounted();
    here.update(rest);
    look();
    tap(400, 400);
    here.update({ ...rest, topic: 'planets' });
    expect(here.shown()).toBeNull();
    expect(ring()?.hidden).toBe(true);

    here.update(rest);
    tap(400, 400);
    expect(here.shown()).not.toBeNull();
    here.update(null);
    expect(here.shown()).toBeNull();

    here.update(rest);
    tap(400, 400);
    look(100 * LY);
    expect(here.shown()).toBeNull();
  });
});
