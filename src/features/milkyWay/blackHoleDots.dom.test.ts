// @vitest-environment happy-dom
import {
  type BufferGeometry,
  PerspectiveCamera,
  Scene,
  Vector3,
  type Points,
  type ShaderMaterial,
} from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import type { LayerHost } from '../../globe/layerHost';
import { blackHoleDots, namedFrom, type BlackHoleDotsInput } from './blackHoleDots';
import { onBlackHole, ringSizes, SHAPES } from './blackHoleRings';
import { GLINT } from './topicMarks';

// The rule chooses names a few times a second at most (`nameBoard.ts`): here every frame is late
// enough for a choice, and a kind's names are drawn the frame after it offers them.
let clock = 0;
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000));
});

type Triple = readonly [number, number, number];
const holes = data.holes as readonly BlackHole[];
const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const seen: BlackHoleDotsInput = {
  ma: 0,
  sunKm: SUN_KM,
  holes,
  selected: null,
  atCentre: false,
  formed: 1,
};

function mounted() {
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1e-4, 2e15);
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  container.append(canvas);
  document.body.replaceChildren(container);
  Object.defineProperty(container, 'clientWidth', { value: 800 });
  Object.defineProperty(container, 'clientHeight', { value: 800 });
  const hooks: (() => void)[] = [];
  const holdPoint = vi.fn();
  const want = vi.fn();
  const pick = vi.fn<(key: string) => void>();
  const host = {
    scene,
    camera,
    container,
    holdPoint,
    pickable: vi.fn(),
    afterRender: (place: () => void) => {
      hooks.push(place);
    },
    layOutNames: vi.fn(),
    requestRender: vi.fn(),
    spaceToScene: () => (km: Triple) => km.map((each) => each / 6378.137) as unknown as Triple,
  } as unknown as LayerHost<'holdPoint'>;
  const layer = blackHoleDots(want, pick)(host);
  const group = () => scene.getObjectByName('black-holes');
  const names = () =>
    [...container.querySelectorAll<HTMLElement>('[data-testid="black-hole-names"] button')]
      .filter((label) => label.hidden === false)
      .map((label) => label.textContent);
  /** Look at the origin from `z` radii out. */
  const from = (z: number) => {
    camera.position.set(0, 0, z);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    for (const hook of [...hooks, ...hooks]) hook();
  };
  const tap = (x: number, y: number) => {
    const at = { bubbles: true, clientX: x, clientY: y };
    canvas.dispatchEvent(new MouseEvent('pointerdown', at));
    canvas.dispatchEvent(new MouseEvent('click', at));
  };
  return { layer, group, names, from, tap, want, pick, holdPoint, camera, container };
}

/** Where the scene has a black hole, as the layer holds it when picked. */
function sceneOf(key: string): Vector3 {
  const { layer, holdPoint } = mounted();
  layer.update({ ...seen, selected: key });
  return holdPoint.mock.calls[0]?.[1] as Vector3;
}

describe('the black holes’ rings in the Galaxy', () => {
  it('asks for the file only as the camera heads out past the nearby stars', () => {
    const { layer, from, want } = mounted();
    layer.update({ ...seen, holes: null });
    from(3);
    expect(want).not.toHaveBeenCalled();
    from(2e9);
    expect(want).toHaveBeenCalled();
  });

  it('draws one for each at the Galaxy’s scale, none near Earth, in deep time or beyond', () => {
    const { layer, group, from } = mounted();
    from(1e13);
    layer.update(seen);
    expect(group()?.visible).toBe(true);
    const points = group()?.children[0] as Points;
    expect(points.geometry.getAttribute('position').count).toBe(81);
    from(3);
    expect(group()?.visible).toBe(false);
    from(1e15);
    expect(group()?.visible).toBe(false);
    from(1e13);
    layer.update({ ...seen, ma: 66 });
    expect(group()?.visible).toBe(false);
    layer.update(null);
    expect(group()?.visible).toBe(false);
  });

  it('tells the kinds by shape: a star on the band of one that feeds, and no band on one alone', () => {
    const { layer, group } = mounted();
    layer.update(seen);
    const { geometry } = group()?.children[0] as Points;
    const shapes = holes.map((_, index) =>
      ['band', 'star'].map((part) => geometry.getAttribute(part).getX(index)).join(),
    );
    const of = (kind: BlackHole['kind']) =>
      new Set(shapes.filter((_, index) => holes[index]?.kind === kind));
    expect(of('quiet')).toEqual(new Set(['1,0']));
    expect(of('xray')).toEqual(new Set(['1,1']));
    expect(of('lone')).toEqual(new Set(['0,0']));
    // No two kinds look alike, and colour says nothing of them.
    expect(new Set(Object.values(SHAPES).map((shape) => JSON.stringify(shape))).size).toBe(3);
    expect(geometry.hasAttribute('colour')).toBe(false);
  });

  it('keeps rings apart: dots where they crowd, whole again as the camera nears', () => {
    const { layer, group, from } = mounted();
    const rings = () => {
      const points = group()?.children[0] as Points;
      const grown = points.geometry.getAttribute('grown');
      return holes.filter((_, index) => grown.getX(index) > 0.99).map(({ key }) => key);
    };
    layer.update(seen);
    from(3.6e14);
    const afar = rings();
    expect(afar.length).toBeLessThan(30);
    expect(afar).toContain('gaia-bh1');
    // The one picked is always whole, wherever it is.
    const crowded = holes.find(({ key }) => !afar.includes(key))?.key ?? '';
    layer.update({ ...seen, selected: crowded });
    from(3.6e14);
    expect(rings()).toContain(crowded);
    layer.update(seen);
    from(2e13);
    expect(rings().length).toBeGreaterThan(afar.length);
  });

  it('shrinks a ring smoothly as it nears one served before it, and never for a dot', () => {
    expect(ringSizes([[0, 0], [40, 0], null])).toEqual([1, 1, 1]);
    expect(
      ringSizes([
        [0, 0],
        [5, 0],
      ]),
    ).toEqual([1, 0]);
    const [, half = 0] = ringSizes([
      [0, 0],
      [18, 0],
    ]);
    expect(half).toBeCloseTo(0.5);
    // The middle one is a dot, so the third, near it alone, stays a ring.
    expect(
      ringSizes([
        [0, 0],
        [11, 0],
        [30, 0],
      ]),
    ).toEqual([1, 0, 1]);
  });

  it('names two from afar, and a few round the camera closer in', () => {
    const { layer, names, from, camera } = mounted();
    layer.update(seen);
    from(3.6e14);
    expect(names().sort()).toEqual(['Gaia BH15', 'Gaia BH27']);
    // Closer in, and looked at widely so that those round the camera are on screen to be named.
    camera.fov = 150;
    camera.updateProjectionMatrix();
    from(2e12);
    expect(names().length).toBeGreaterThan(5);
    expect(names().length).toBeLessThanOrEqual(12);
    layer.update({ ...seen, atCentre: true });
    from(2e12);
    expect(names()).toEqual([]);
  });

  it('names the one picked first, and leaves the Galaxy’s own names to it', () => {
    const placed = holes.map(({ key, name }) => ({
      key,
      name,
      at: [0, 0, 0] as const,
      scene: new Vector3(),
    }));
    const far = new Vector3(0, 0, 1e14);
    expect(namedFrom(placed, far, 'v404-cygni')[0]?.key).toBe('v404-cygni');
    expect(namedFrom(placed, far, 'gaia-bh1').map(({ key }) => key)).not.toContain('gaia-bh1');
  });

  it('on a phone is a glint at rest, a ring with the black holes open, and away with another kind (#2332)', () => {
    const { layer, group, names, from, camera } = mounted();
    const points = () => group()?.children[0] as Points<BufferGeometry, ShaderMaterial>;
    const uniform = (name: string) => points().material.uniforms[name]?.value as number;
    const grown = () => [...(points().geometry.getAttribute('grown').array as Float32Array)];
    layer.update({ ...seen, topic: 'rest' });
    from(3.6e14);
    // At rest: every one a glint, none a ring, none named.
    expect(names()).toEqual([]);
    expect(group()?.visible).toBe(true);
    expect(uniform('opacity')).toBe(1);
    expect(uniform('dot')).toBe(GLINT);
    expect(grown().every((size) => size === 0)).toBe(true);
    // Another kind's topic takes them away.
    layer.update({ ...seen, topic: 'arms' });
    expect(names()).toEqual([]);
    expect(group()?.visible).toBe(false);
    expect(document.body.firstElementChild?.getAttribute('data-black-holes')).toBe('hidden');
    // Near Earth the page says nothing of them.
    from(3);
    expect(document.body.firstElementChild?.hasAttribute('data-black-holes')).toBe(false);
    from(3.6e14);
    // Their own draws their rings and names them.
    layer.update({ ...seen, topic: 'black-holes' });
    from(3.6e14);
    expect(names()).not.toEqual([]);
    expect(group()?.visible).toBe(true);
    expect(uniform('dot')).toBeGreaterThan(GLINT);
    expect(grown().some((size) => size === 1)).toBe(true);
    // In among the stars, those round the camera are ringed and named whatever is open.
    layer.update({ ...seen, topic: 'arms' });
    // Looked at widely, so that those round the camera are on screen to be named.
    camera.fov = 150;
    camera.updateProjectionMatrix();
    from(1e12);
    expect(names()).not.toEqual([]);
    expect(uniform('opacity')).toBe(1);
    expect(uniform('others')).toBe(1);
  });

  it('keeps the ring and the name of the one picked, whatever is open (#2332)', () => {
    const { layer, group, names, from } = mounted();
    const points = () => group()?.children[0] as Points<BufferGeometry, ShaderMaterial>;
    const rings = () =>
      [...(points().geometry.getAttribute('grown').array as Float32Array)].filter(
        (size) => size === 1,
      ).length;
    for (const topic of ['rest', 'nebulae'] as const) {
      layer.update({ ...seen, selected: 'gaia-bh21', topic });
      from(3.6e14);
      expect(names()).toEqual(['Gaia BH21']);
      expect(group()?.visible).toBe(true);
      expect(rings()).toBe(1);
      // The glints stay at rest; with another kind open the picked one is alone.
      expect(points().material.uniforms['others']?.value).toBe(topic === 'rest' ? 1 : 0);
    }
  });

  it('is there to tap as a ring, and not as a glint (#2332)', () => {
    const { layer, from, tap, pick, camera } = mounted();
    layer.update({ ...seen, topic: 'rest' });
    from(2e14);
    const on = sceneOf('bw-circini').project(camera);
    const [x, y] = [(on.x + 1) * 400, (1 - on.y) * 400];
    tap(x + 5, y);
    expect(pick).not.toHaveBeenCalled();
    layer.update({ ...seen, topic: 'black-holes' });
    from(2e14);
    tap(x + 5, y);
    expect(pick).toHaveBeenCalledWith('bw-circini');
  });

  it('says where its marks are, for what else is marked to keep off them, and not as glints', () => {
    const { layer, from, camera, container } = mounted();
    const on = () => {
      const at = sceneOf('bw-circini').project(camera);
      return onBlackHole(container, (at.x + 1) * 400, (1 - at.y) * 400, 0);
    };
    layer.update(seen);
    from(2e14);
    expect(on()).toBe(true);
    layer.update({ ...seen, topic: 'rest' });
    from(2e14);
    expect(on()).toBe(false);
    layer.update(seen);
    from(2e14);
    expect(on()).toBe(true);
    // In deep time they are not drawn.
    layer.update({ ...seen, ma: 100 });
    expect(on()).toBe(false);
  });

  it('holds the one picked for the camera to turn round', () => {
    const { layer, holdPoint } = mounted();
    layer.update({ ...seen, selected: 'gaia-bh21' });
    expect(holdPoint).toHaveBeenCalledWith('galactic:gaia-bh21', expect.anything());
    // 0.199 kiloparsecs, in Earth radii.
    expect((holdPoint.mock.calls[0]?.[1] as Vector3).length() / 4.838e12).toBeCloseTo(0.199, 3);
  });

  it('picks the ring a tap falls on, named or not, and nothing where there is none', () => {
    const { layer, from, tap, pick, camera } = mounted();
    layer.update(seen);
    from(2e14);
    const on = sceneOf('bw-circini').project(camera);
    const [x, y] = [(on.x + 1) * 400, (1 - on.y) * 400];
    tap(x + 5, y);
    expect(pick).toHaveBeenCalledWith('bw-circini');
    pick.mockClear();
    tap(x + 60, y + 60);
    expect(pick).not.toHaveBeenCalled();
    layer.dispose?.();
    tap(x, y);
    expect(pick).not.toHaveBeenCalled();
  });
});
