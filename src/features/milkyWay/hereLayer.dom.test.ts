// @vitest-environment happy-dom
import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import type { StarPoints } from '../../data/nearbyStars';
import { systems } from '../../data/planetarySystems';
import type { LayerHost } from '../../globe/layerHost';
import { placementMatrix, sunInModel } from './galaxyPlacement';
import type { GalaxyFound } from './hereBody';
import { hereLayer, type HereInput } from './hereLayer';
import { LY } from './topicLight';

type Triple = readonly [number, number, number];
const holes = data.holes as readonly BlackHole[];
const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const toScene = (km: Triple) => km.map((each) => each / 6378.137) as unknown as Triple;
const seen: HereInput = {
  ma: 0,
  sunKm: SUN_KM,
  topic: 'rest',
  holes,
  stars: null,
  open: false,
};
/** As far out as the Milky Way stop, the whole Galaxy in view. */
const WHOLE = 2.3e14;
/** The Sun and the Galaxy's centre, in the scene. */
const SUN = new Vector3(...toScene(SUN_KM));
const CENTRE = new Vector3().applyMatrix4(
  new Matrix4().fromArray(placementMatrix(toScene, sunInModel(0), SUN_KM)),
);

/** Stars placed as the catalogue's parallaxes say, each system's along x. */
function starsOf(): StarPoints {
  const count = Math.max(...systems.map(({ index }) => index)) + 1;
  const positions = new Float32Array(count * 3);
  for (const { index, parallax } of systems) positions[index * 3] = 3261.563777 / parallax;
  return { count, positions, absolute: new Float32Array(count), colours: positions };
}

function mounted(space: (() => Triple) | null = () => [0, 0, 0]) {
  const camera = new PerspectiveCamera(35, 1, 1e-4, 2e16);
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  container.append(canvas);
  document.body.replaceChildren(container);
  Object.defineProperty(container, 'clientWidth', { value: 800 });
  Object.defineProperty(container, 'clientHeight', { value: 800 });
  const hooks: (() => void)[] = [];
  const picked: string[] = [];
  const host = {
    camera,
    container,
    pickable: (layer: HTMLElement) => {
      layer.addEventListener('click', (event) => {
        const pick = (event.target as Element).closest('[data-pick]')?.getAttribute('data-pick');
        if (typeof pick === 'string') picked.push(pick);
      });
    },
    afterRender: (place: () => void) => {
      hooks.push(place);
    },
    spaceToScene: () => (space === null ? null : toScene),
  } as unknown as LayerHost;
  const does = {
    found: vi.fn<(found: GalaxyFound) => void>(),
    none: vi.fn(),
    gone: vi.fn(),
  };
  const layer = hereLayer(does)(host);
  const ring = () => container.querySelector<HTMLElement>('.galaxy-here-ring');
  /** Look at `target` from `distance` radii out, along z. */
  const look = (target: Vector3, distance = WHOLE) => {
    camera.position.copy(target).add(new Vector3(0, 0, distance));
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
    for (const hook of hooks) hook();
  };
  const tap = (x: number, y: number) => {
    const at = { bubbles: true, clientX: x, clientY: y };
    canvas.dispatchEvent(new MouseEvent('pointerdown', at));
    canvas.dispatchEvent(new MouseEvent('click', at));
  };
  return { layer, does, ring, look, tap, picked, container, camera };
}

const kinds = (found: GalaxyFound | undefined) => found?.groups.map(({ kind }) => kind);

describe('a tap on the whole Galaxy asks what is there (#2334)', () => {
  it('lists the crowd round the Sun kind by kind, and rings the patch it searched', () => {
    const { layer, does, ring, look, tap } = mounted();
    layer.update({ ...seen, stars: starsOf() });
    look(SUN);
    expect(ring()?.hidden).toBe(true);
    tap(400, 400);
    const found = does.found.mock.calls[0]?.[0];
    expect(kinds(found)).toEqual(['stars', 'black-holes', 'nebulae', 'planets', 'arms']);
    expect(found?.groups[0]?.members[0]?.name).toBe('The Sun');
    // Every star with planets is in the patch from out here, with the Sun: as many as its list.
    expect(found?.groups[3]?.count).toBe(systems.length);
    // The Sun, and each star of the file: these all stand in for the 118,000 measured.
    expect(found?.groups[0]?.count).toBe(starsOf().count + 1);
    expect(found?.groups[1]?.count).toBeGreaterThan(10);
    expect(does.none).not.toHaveBeenCalled();

    // The drawer lists it: the ring stands round the tap, 48 px across.
    layer.update({ ...seen, stars: starsOf(), open: true });
    expect(ring()?.hidden).toBe(false);
    expect(ring()?.style.width).toBe('48px');
    expect(ring()?.style.transform).toBe('translate(376.0px,376.0px)');
    expect(ring()?.getAttribute('aria-hidden')).toBe('true');
  });

  it('keeps the ring on its patch of the Galaxy as the view moves, and drops it behind the camera', () => {
    const { layer, ring, look, tap } = mounted();
    layer.update(seen);
    look(SUN);
    tap(400, 400);
    layer.update({ ...seen, open: true });
    // The camera steps a quarter of the screen to the right: the patch is left of the middle.
    look(SUN.clone().add(new Vector3(WHOLE * Math.tan((17.5 * Math.PI) / 180) * 0.5, 0, 0)));
    expect(ring()?.style.transform).toBe('translate(176.0px,376.0px)');
    // Turned away from it, it is not drawn.
    look(SUN.clone().add(new Vector3(0, 0, -2 * WHOLE)));
    expect(ring()?.hidden).toBe(true);
    // Shut, the patch is forgotten.
    layer.update(seen);
    look(SUN);
    expect(ring()?.hidden).toBe(true);
    layer.update({ ...seen, open: true });
    expect(ring()?.hidden).toBe(true);
  });

  it('opens the one thing under the finger at once, as a tap on its line would', () => {
    const { layer, does, look, tap, picked } = mounted();
    layer.update(seen);
    // Close enough that Sagittarius A* is alone in its patch.
    look(CENTRE, 6000 * LY);
    tap(400, 400);
    expect(picked).toEqual(['galaxy:centre']);
    expect(does.gone).toHaveBeenCalledTimes(1);
    expect(does.found).not.toHaveBeenCalled();
    expect(does.none).not.toHaveBeenCalled();
  });

  it('says so where there is nothing, and leaves a ring of the open black holes to itself', () => {
    const { layer, does, look, tap } = mounted();
    layer.update(seen);
    // Far above the Galaxy's middle, off to one corner: empty space.
    look(SUN, 3e14);
    tap(4, 4);
    expect(does.none).toHaveBeenCalledTimes(1);
    expect(does.found).not.toHaveBeenCalled();

    // With the black holes open, a tap on one's ring picks it (`blackHoleDots.ts`): not asked.
    layer.update({ ...seen, topic: 'black-holes' });
    look(SUN);
    tap(400, 400);
    expect(does.found).not.toHaveBeenCalled();
    // With another topic open the same tap asks.
    layer.update({ ...seen, topic: 'nebulae' });
    tap(400, 400);
    expect(does.found).toHaveBeenCalledTimes(1);
  });

  it('asks only of the whole Galaxy today, on a phone, and not on the way in to a nebula', () => {
    const { layer, does, look, tap, container } = mounted();
    const asked = () =>
      does.found.mock.calls.length + does.none.mock.calls.length + does.gone.mock.calls.length;
    look(SUN);
    tap(400, 400);
    layer.update({ ...seen, topic: null });
    tap(400, 400);
    layer.update({ ...seen, ma: 66 });
    tap(400, 400);
    layer.update(seen);
    look(SUN, 100 * LY);
    tap(400, 400);
    look(SUN);
    container.classList.add('neb-travelling');
    tap(400, 400);
    expect(asked()).toBe(0);
    container.classList.remove('neb-travelling');
    tap(400, 400);
    expect(asked()).toBe(1);
  });

  it('asks nothing while the scene has no place for space', () => {
    const { layer, does, look, tap } = mounted(null);
    layer.update(seen);
    look(SUN);
    tap(400, 400);
    expect(does.found).not.toHaveBeenCalled();
    expect(does.none).not.toHaveBeenCalled();
  });

  it('lets go of what it found once the camera leaves the whole Galaxy', () => {
    const { layer, does, look } = mounted();
    layer.update({ ...seen, open: true });
    look(SUN);
    expect(does.gone).not.toHaveBeenCalled();
    look(SUN, 100 * LY);
    expect(does.gone).toHaveBeenCalledTimes(1);
    // Nothing listed, nothing to let go of.
    layer.update(seen);
    look(SUN, 100 * LY);
    expect(does.gone).toHaveBeenCalledTimes(1);
  });

  it('stops hearing taps when it is taken away', () => {
    const { layer, does, look, tap } = mounted();
    layer.update(seen);
    look(SUN);
    layer.dispose?.();
    tap(400, 400);
    expect(does.found).not.toHaveBeenCalled();
  });
});
