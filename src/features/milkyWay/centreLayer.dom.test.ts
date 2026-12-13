// @vitest-environment happy-dom
import { type BufferAttribute, Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { auOf, KM_PER_AU, skyAxes, starAt } from '../../astro/starOrbits';
import type { SStar, SStars } from '../../data/sStars';
import type { LayerHost } from '../../globe/layerHost';
import { placementMatrix, sunInModel } from './galaxyPlacement';
import {
  centreLayer,
  centreMatrix,
  dotTexture,
  orbitLines,
  ringTexture,
  SHADOW,
} from './centreLayer';

type Triple = readonly [number, number, number];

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
  } as unknown as LayerHost<'holdPoint'>;
  return { fake, scene, container, holdPoint, requestRender };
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

  it('pictures the shadow black, the ring bright round it, and the stars as soft dots', () => {
    const ring = ringTexture(64).image.data as Uint8Array;
    const at = (x: number, y: number) => ring.slice((y * 64 + x) * 4, (y * 64 + x) * 4 + 4);
    // The middle: black and solid. The shadow's edge is at a quarter of the width from the middle.
    expect([...at(32, 32)]).toEqual([0, 0, 0, 255]);
    expect(Math.max(...[16, 17, 18].map((r) => at(32 + r, 32)[0] ?? 0))).toBeGreaterThan(200);
    expect(at(63, 32)[3]).toBeLessThan(120);
    const dot = dotTexture(32).image.data as Uint8Array;
    expect(dot[(16 * 32 + 16) * 4 + 3]).toBe(255);
    expect(dot[3]).toBe(0);
    expect(SHADOW).toBeCloseTo(2.598, 3);
  });

  it('moves its stars to where they are in the year, names them, and holds the black hole', () => {
    const { fake, scene, container, holdPoint } = host(toScene);
    const layer = centreLayer(fake);
    const group = scene.getObjectByName('galactic-centre');
    expect(group?.visible).toBe(false);
    layer.update({ stars: STARS, year: 2018.33, sunKm: SUN_KM });
    expect(group?.visible).toBe(true);
    expect(group?.children.every((child) => child.layers.isEnabled(1))).toBe(true);
    const points = group?.children.at(-1) as unknown as {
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
    // Named: the black hole and S2, which go to its card.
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

  it('waits for the scene’s map of space', () => {
    const { fake, scene, holdPoint, requestRender } = host(null);
    const layer = centreLayer(fake);
    layer.update({ stars: STARS, year: 2020, sunKm: SUN_KM });
    expect(scene.getObjectByName('galactic-centre')?.visible).toBe(false);
    // Hidden already: nothing let go of or drawn again.
    layer.update(null);
    expect(holdPoint).not.toHaveBeenCalled();
    expect(requestRender).not.toHaveBeenCalled();
  });
});
