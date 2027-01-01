// @vitest-environment happy-dom
import {
  type BufferAttribute,
  type CubeCamera,
  Matrix4,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three';
import { describe, expect, it, vi } from 'vitest';

import { auOf, KM_PER_AU, skyAxes, starAt } from '../../astro/starOrbits';
import type { SStar, SStars } from '../../data/sStars';
import type { LayerHost } from '../../globe/layerHost';
import { placementMatrix, sunInModel } from './galaxyPlacement';
import { centreLayer, centreMatrix, dotTexture, orbitLines } from './centreLayer';
import { photoMatrix } from './ehtPicture';

type Triple = readonly [number, number, number];

const seen = vi.fn<(au: number | null, container: HTMLElement) => void>();

const S2: SStar = {
  name: 'S2',
  a: 0.1255,
  e: 0.8839,
  i: 134.18,
  node: 226.94,
  periapsis: 65.51,
  tP: 2002.33,
  period: 16,
  type: 'e',
};
const STARS: SStars = {
  massMillionSuns: 4.28,
  distanceKpc: 8.32,
  stars: [
    S2,
    {
      name: 'S111',
      a: -12.3,
      e: 1.092,
      i: 102.68,
      node: 52.34,
      periapsis: 132.4,
      tP: 1947.7,
      period: null,
      type: 'l',
    },
    {
      name: 'S39',
      a: 0.37,
      e: 0.9236,
      i: 89.36,
      node: 159.03,
      periapsis: 23.3,
      tP: 2000.06,
      period: 81.1,
      type: null,
    },
  ],
};

function host(toScene: ((km: Triple) => Triple) | null) {
  const scene = new Scene();
  const container = document.createElement('div');
  const hooks: (() => void)[] = [];
  const holdPoint = vi.fn<(focus: string, at: Vector3 | null) => void>();
  const requestRender = vi.fn();
  const captureAround = vi.fn<(camera: CubeCamera) => void>();
  const fake = {
    scene,
    camera: new PerspectiveCamera(35, 1, 1e-4, 2e15),
    container,
    pickable: vi.fn(),
    afterRender: (hook: () => void) => hooks.push(hook),
    layOutNames: vi.fn(),
    requestRender,
    spaceToScene: () => toScene,
    holdPoint,
    captureAround,
  } as unknown as LayerHost<'holdPoint' | 'captureAround'>;
  const drawn = () => {
    for (const hook of hooks) hook();
  };
  return { fake, scene, container, holdPoint, requestRender, captureAround, drawn };
}

const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const toScene = (km: Triple): Triple => [km[0] / 6378, km[1] / 6378, km[2] / 6378];

describe('the black hole and its stars', () => {
  it('places the sky’s axes, in AU, at the Galaxy model’s centre', () => {
    const matrix = new Matrix4().fromArray(centreMatrix(toScene, SUN_KM));
    const galaxy = placementMatrix(toScene, sunInModel(0), SUN_KM);
    const origin = new Vector3().applyMatrix4(matrix);
    expect(origin.toArray()).toEqual(galaxy.slice(12, 15));
    // One AU north is an AU, in Earth radii, along the north at Sagittarius A*.
    const [north] = skyAxes();
    const step = new Vector3(1, 0, 0).applyMatrix4(matrix).sub(origin);
    expect(step.length() / (KM_PER_AU / 6378)).toBeCloseTo(1, 6);
    expect(
      step
        .clone()
        .normalize()
        .dot(new Vector3(...north)),
    ).toBeCloseTo(1, 9);
  });

  it('draws each orbit round, the quickest brighter', () => {
    const lines = orbitLines(STARS);
    // 256 segments each, two ends of three numbers.
    expect(lines.positions).toHaveLength(3 * 256 * 6);
    expect(lines.colours).toHaveLength(lines.positions.length);
    const s2 = lines.colours.slice(0, 3);
    const s39 = lines.colours.slice(2 * 256 * 6, 2 * 256 * 6 + 3);
    expect(s2[0]).toBeGreaterThan(s39[0] ?? 1);
  });

  it('pictures the stars as soft dots', () => {
    const dot = dotTexture(32).image.data as Uint8Array;
    expect(dot[(16 * 32 + 16) * 4 + 3]).toBe(255);
    expect(dot[3]).toBe(0);
  });

  it('lays the telescope’s picture north up, east left, its ring 51.8 µas across', () => {
    const matrix = photoMatrix(8.32);
    const right = new Vector3(0.5, 0, 0).applyMatrix4(matrix);
    const up = new Vector3(0, 0.5, 0).applyMatrix4(matrix);
    // Up is north (the sky's first axis), right is west (against its second).
    expect(up.y).toBe(0);
    expect(up.x).toBeGreaterThan(0);
    expect(right.y).toBeLessThan(0);
    // The ring, 234 of the picture's 640 pixels from its middle, 25.9 µas at 8.32 kpc: 0.2155 AU.
    expect((up.x * 234) / 640).toBeCloseTo(25.9e-6 * 8320, 6);
  });

  it('takes the sky round the black hole once it is drawn, without its own light in it', () => {
    const { fake, scene, captureAround, drawn } = host(toScene);
    const layer = centreLayer(seen)(fake);
    drawn();
    expect(captureAround).not.toHaveBeenCalled();
    let lensSeen: boolean | null = null;
    captureAround.mockImplementation(() => {
      const group = scene.getObjectByName('galactic-centre');
      lensSeen = group?.children[3]?.visible ?? null;
    });
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM });
    drawn();
    expect(captureAround).not.toHaveBeenCalled();
    fake.camera.position.setFromMatrixPosition(
      scene.getObjectByName('galactic-centre')?.matrix ?? new Matrix4(),
    );
    drawn();
    expect(captureAround).toHaveBeenCalledOnce();
    expect(lensSeen).toBe(false);
    const group = scene.getObjectByName('galactic-centre');
    expect(group?.children[3]?.visible).toBe(true);
    // Taken from the black hole.
    const cube = captureAround.mock.calls[0]?.[0];
    expect(cube?.position.toArray()).toEqual(
      new Vector3().applyMatrix4(group?.matrix ?? new Matrix4()).toArray(),
    );
    expect(cube?.children.every((camera) => camera.layers.mask === 2)).toBe(true);
  });

  it('takes the sky again no more than once a second, the last change always', () => {
    vi.useFakeTimers();
    try {
      const { fake, scene, container, captureAround, requestRender, drawn } = host(toScene);
      container.append(document.createElement('canvas'));
      const layer = centreLayer(seen)(fake);
      layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM });
      fake.camera.position.setFromMatrixPosition(
        scene.getObjectByName('galactic-centre')?.matrix ?? new Matrix4(),
      );
      drawn();
      layer.update({ stars: STARS, year: 2020.01, sunKm: SUN_KM });
      drawn();
      expect(captureAround).toHaveBeenCalledOnce();
      requestRender.mockClear();
      vi.advanceTimersByTime(1100);
      expect(requestRender).toHaveBeenCalledOnce();
      drawn();
      expect(captureAround).toHaveBeenCalledTimes(2);
      // The browser dropped its graphics and gave them back: the sky kept is gone.
      vi.advanceTimersByTime(1100);
      container.querySelector('canvas')?.dispatchEvent(new Event('webglcontextrestored'));
      drawn();
      expect(captureAround).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the telescope’s picture when it is asked for, and not otherwise', () => {
    const { fake, scene } = host(toScene);
    const layer = centreLayer(seen)(fake);
    const photo = () => scene.getObjectByName('galactic-centre')?.children[4];
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM });
    expect(photo()?.visible).toBe(false);
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM, photo: 'eht.webp' });
    expect(photo()?.visible).toBe(true);
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM, photo: null });
    expect(photo()?.visible).toBe(false);
  });

  it('moves its stars to where they are in the year, names them, and holds the black hole', () => {
    const { fake, scene, container, holdPoint } = host(toScene);
    const layer = centreLayer(seen)(fake);
    const group = scene.getObjectByName('galactic-centre');
    expect(group?.visible).toBe(false);
    layer.update({ stars: STARS, year: 2018.33, sunKm: SUN_KM });
    expect(group?.visible).toBe(true);
    expect(group?.children.every((child) => child.layers.isEnabled(1))).toBe(true);
    const points = group?.children[2] as unknown as {
      geometry: { getAttribute(n: string): BufferAttribute };
    };
    const position = points.geometry.getAttribute('position');
    const s2 = starAt(S2, 2018.33, 8.32, 4.28);
    expect(position.getX(0)).toBeCloseTo(s2[0], 2);
    expect(Math.hypot(position.getX(0), position.getY(0), position.getZ(0))).toBeCloseTo(
      auOf(0.1255, 8.32) * (1 - 0.8839),
      0,
    );
    // Moved on, not built again.
    const geometry = points.geometry;
    layer.update({ stars: STARS, year: 2026, sunKm: SUN_KM });
    expect(points.geometry).toBe(geometry);
    expect(position.getX(0)).not.toBeCloseTo(s2[0], 2);
    // Named: the black hole and S2, each a way in.
    const names = [...container.querySelectorAll<HTMLElement>('.centre-space-name')];
    expect(names.map((name) => [name.textContent, name.dataset['pick']])).toEqual([
      ['Sagittarius A*', 'galaxy:centre-sgra'],
      ['S2', 'galaxy:centre-S2'],
    ]);
    const held = holdPoint.mock.calls.at(-1);
    expect(held?.[0]).toBe('centre');
    expect(held?.[1]?.toArray()).toEqual(
      new Vector3().applyMatrix4(group?.matrix ?? new Matrix4()).toArray(),
    );
    // None: hidden, let go.
    layer.update(null);
    expect(group?.visible).toBe(false);
    expect(holdPoint).toHaveBeenLastCalledWith('centre', null);
  });

  it('says how wide the view is as the camera moves, and once it is left', () => {
    const { fake, scene, container, drawn } = host(toScene);
    const layer = centreLayer(seen)(fake);
    seen.mockClear();
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM });
    const { matrix } = scene.getObjectByName('galactic-centre') ?? { matrix: new Matrix4() };
    const au = new Vector3().setFromMatrixColumn(matrix, 0);
    const from = (distance: number) => {
      fake.camera.position.setFromMatrixPosition(matrix).addScaledVector(au, distance);
      drawn();
      return seen.mock.calls.at(-1)?.[0];
    };
    // Twice the tangent of half the lens's 40°.
    expect(from(5000)).toBeCloseTo(3640, -1);
    expect(container.dataset['centre']).toBe('orbits');
    expect(from(550)).toBeCloseTo(400, 0);
    expect(container.dataset['centre']).toBe('pass');
    expect(from(2.4)).toBeCloseTo(1.75, 1);
    expect(container.dataset['centre']).toBe('shadow');
    const told = seen.mock.calls.length;
    drawn();
    expect(seen).toHaveBeenCalledTimes(told);
    layer.update(null);
    expect(seen).toHaveBeenLastCalledWith(null, container);
    expect(container.dataset['centre']).toBeUndefined();
  });

  it('waits for the scene’s map of space', () => {
    const { fake, scene, holdPoint, requestRender } = host(null);
    const layer = centreLayer(seen)(fake);
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM });
    expect(scene.getObjectByName('galactic-centre')?.visible).toBe(false);
    // Hidden already: nothing let go of or drawn again.
    layer.update(null);
    expect(holdPoint).not.toHaveBeenCalled();
    expect(requestRender).not.toHaveBeenCalled();
  });
});
