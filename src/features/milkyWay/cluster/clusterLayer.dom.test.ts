// @vitest-environment happy-dom
import {
  Matrix4,
  type Mesh,
  PerspectiveCamera,
  type Points,
  Scene,
  type ShaderMaterial,
  Vector3,
} from 'three';
import { expect, it, vi } from 'vitest';
import { skyAxes } from '../../../astro/starOrbits';
import type { ClusterStars } from '../../../data/clusterStars';
import type { LayerHost } from '../../../globe/layerHost';
import { blackHoleAt } from '../galaxyBlackHoles';
import { placementMatrix, sunInModel } from '../galaxyPlacement';
import { OMEGA_CENTAURI_AT } from '../omegaCentauri';
import type { CloudUniforms } from './clusterCloud';
import { type ClusterInput, clusterLayer, clusterMatrix } from './clusterLayer';
import { CLUSTER_WAY_IN, clusterStop } from './clusterWayIn';
import { LY_PER_ARCSEC } from './fastStars';

type Triple = readonly [number, number, number];
const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const toScene = (km: Triple): Triple => [km[0] / 6378.137, km[1] / 6378.137, km[2] / 6378.137];
const STARS: ClusterStars = {
  count: 2,
  reach: 265,
  positions: new Float32Array([0, 0, 0, 10, 20, 30]),
  motions: new Float32Array([1, 0, 0, -1]),
  magnitude: new Float32Array([14, 18]),
  colour: new Float32Array([0.8, Number.NaN]),
};
const input: ClusterInput = { stars: STARS, sunKm: SUN_KM, phase: 0.5, rings: [] };
const [cluster, crowd, fast] = CLUSTER_WAY_IN;
if (!cluster || !crowd || !fast) throw new Error('Missing a stretch');

function mounted(toSpace: ((km: Triple) => Triple) | null = toScene) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 1e-4, 2e15);
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: 800 });
  Object.defineProperty(container, 'clientHeight', { value: 600 });
  const hooks: (() => void)[] = [];
  const requestRender = vi.fn();
  const seen = vi.fn<(lightYears: number | null) => void>();
  const layer = clusterLayer(seen)({
    scene,
    camera,
    container,
    pickable: vi.fn(),
    afterRender: (hook: () => void) => hooks.push(hook),
    layOutNames: vi.fn(),
    requestRender,
    spaceToScene: () => toSpace,
  } as unknown as LayerHost);
  const group = scene.getObjectByName('omega-centauri');
  if (!group) throw new Error('No group');
  const centre = new Vector3().applyMatrix4(
    new Matrix4().fromArray(clusterMatrix(toScene, SUN_KM)),
  );
  /** Stand where the view is this wide, on Earth's side, and draw a frame. */
  const from = (stretch: { readonly stop: number }) => {
    camera.position.copy(centre).setLength(centre.length() - clusterStop(stretch));
    camera.lookAt(centre);
    camera.updateMatrixWorld(true);
    for (const hook of hooks) hook();
  };
  const uniforms = () =>
    (group.getObjectByName('mass-rings') as Mesh<never, ShaderMaterial>).material
      .uniforms as unknown as CloudUniforms;
  const names = () =>
    [...container.querySelectorAll<HTMLElement>('.cluster-labels button')]
      .filter((each) => !each.hasAttribute('hidden'))
      .map(({ textContent }) => textContent);
  return { layer, group, container, from, seen, requestRender, uniforms, names, centre };
}

it('stands where the Galaxy has the cluster, an arcsecond as long as it is there', () => {
  const matrix = new Matrix4().fromArray(clusterMatrix(toScene, SUN_KM));
  const sun = sunInModel(0);
  const galaxy = new Matrix4().fromArray(placementMatrix(toScene, sun, SUN_KM));
  const held = new Vector3(...blackHoleAt(OMEGA_CENTAURI_AT, sun)).applyMatrix4(galaxy);
  const origin = new Vector3().applyMatrix4(matrix);
  // The same point the camera holds, to a thousandth of a light-year.
  expect(origin.distanceTo(held) / 1.4833e9).toBeLessThan(0.001);
  const [north, east, away] = skyAxes(OMEGA_CENTAURI_AT);
  [east, north, away].forEach((axis, index) => {
    const column = new Vector3().setFromMatrixColumn(matrix, index);
    expect(column.length() / (LY_PER_ARCSEC * 1.4833e9)).toBeCloseTo(1, 3);
    expect(column.normalize().dot(new Vector3(...axis))).toBeCloseTo(1, 6);
  });
});

it('says how wide the view is as the camera moves, and which stretch that is', () => {
  const { layer, container, from, seen, requestRender } = mounted();
  layer.update(input);
  for (const stretch of CLUSTER_WAY_IN) {
    requestRender.mockClear();
    from(stretch);
    expect(seen.mock.lastCall?.[0]).toBeCloseTo(stretch.stop, 1);
    expect(container.dataset['cluster']).toBe(stretch.id);
    expect(requestRender).toHaveBeenCalledOnce();
  }
  seen.mockClear();
  from(fast);
  expect(seen).not.toHaveBeenCalled();
  from({ stop: 2000 });
  expect(container.dataset['cluster']).toBeUndefined();
});

it('draws the stars once their file is here, and brings up the seven by their letters', () => {
  const { layer, group, container, from, names, uniforms } = mounted();
  layer.update({ ...input, stars: null });
  from(crowd);
  expect(group.getObjectByName('cluster-stars')).toBeUndefined();
  expect(names()).toEqual([]);
  layer.update(input);
  layer.update({ ...input });
  expect(group.children.filter(({ name }) => name === 'cluster-stars')).toHaveLength(1);
  const points = group.getObjectByName('cluster-stars') as Points;
  expect(points.geometry.getAttribute('position').count).toBe(2);
  expect(container.dataset['clusterStars']).toBe('2');
  from(fast);
  expect(names()).toEqual(['Black hole?', 'A', 'B', 'C', 'D', 'E', 'F', 'G']);
  expect(container.querySelector('.cluster-labels')?.hasAttribute('inert')).toBe(true);
  expect(uniforms().fast.value).toBe(1);
});

it('moves them on through the years, and draws the circles asked for', () => {
  const { layer, group, from, uniforms } = mounted();
  layer.update(input);
  from(fast);
  expect(uniforms().years.value).toBe(0);
  expect(group.getObjectByName('mass-rings')?.visible).toBe(false);
  layer.update({ ...input, phase: 0.75, rings: [0.5, 1.2] });
  expect(uniforms().years.value).toBeGreaterThan(50);
  expect(uniforms().rings.value.toArray()).toEqual([0.5, 1.2]);
  expect(group.getObjectByName('mass-rings')?.visible).toBe(true);
});

it('is put away with everything it said', () => {
  const { layer, group, container, from, seen, names } = mounted();
  layer.update(null);
  expect(seen).not.toHaveBeenCalled();
  layer.update(input);
  from(fast);
  layer.update(null);
  expect(group.visible).toBe(false);
  expect(names()).toEqual([]);
  expect(container.dataset['cluster']).toBeUndefined();
  expect(seen).toHaveBeenLastCalledWith(null);
});

it('draws nothing where space is not shown', () => {
  const { layer, group } = mounted(null);
  layer.update(input);
  expect(group.visible).toBe(false);
});
