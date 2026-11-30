// @vitest-environment happy-dom
import { Mesh, PerspectiveCamera, Quaternion, SphereGeometry, Texture, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import manifest from '../../public/textures/moon-relief-tiles/manifest.json';
import { aimCamera } from './cameraPoses';
import { createMoonMesh } from './moonMesh';
import { moonReliefPart, type MoonReliefFetch } from './moonRelief';
import { geoToVector } from './geo';
import { EYE_METRES, MOON_SITES } from './moonSites';
import {
  EARTH_RADIUS_KM,
  earthrisePose,
  MOON_RADIUS_EARTH_RADII,
  standingPose,
  type CameraPose,
} from './spaceFrame';

/** The Moon 60 Earth radii off, facing Earth as the bodies place it, and drawn. */
function placedMoon(): ReturnType<typeof createMoonMesh> {
  const moon = createMoonMesh(new Texture(), new Vector3(1e5, 0, 0));
  moon.position.set(0, 0, -60);
  moon.lookAt(0, 0, 0);
  moon.visible = true;
  moon.updateMatrixWorld(true);
  return moon;
}

/** A camera at Earthrise over `moon`. */
function earthriseCamera(moon: ReturnType<typeof createMoonMesh>): {
  readonly camera: PerspectiveCamera;
  readonly pose: CameraPose;
} {
  const pole = new Vector3(0, 1, 0).applyQuaternion(moon.quaternion);
  const pose = earthrisePose(
    [moon.position.x, moon.position.y, moon.position.z],
    [pole.x, pole.y, pole.z],
  );
  const camera = new PerspectiveCamera(pose.fovDegrees, 1.6, 1e-4, 1e4);
  aimCamera(camera, new Vector3(), pose);
  camera.updateMatrixWorld(true);
  return { camera, pose };
}

/** Fetches that answer with the manifest and a texture per tile, counting the tiles asked. */
function served(
  answer: 'ok' | 'fail' = 'ok',
  tile: (url: string) => Promise<Texture> = () => Promise.resolve(new Texture()),
): MoonReliefFetch & { readonly asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    json: () =>
      answer === 'ok'
        ? Promise.resolve(new Response(JSON.stringify(manifest)))
        : Promise.reject(new Error('offline')),
    texture: (url) => {
      asked.push(url);
      return tile(url);
    },
  };
}

/** The relief at Earthrise over a placed Moon, with `fetches`. */
function earthrise(fetches: MoonReliefFetch) {
  const moon = placedMoon();
  const { camera } = earthriseCamera(moon);
  const container = document.createElement('div');
  container.dataset['view'] = 'earthrise';
  const part = moonReliefPart(moon, camera, container, { invalidate: vi.fn() }, '/m.jpg', fetches);
  return { moon, container, part };
}

async function settle(): Promise<void> {
  for (let turn = 0; turn < 5; turn += 1) await Promise.resolve();
}

describe('the Moon’s ground in relief at Earthrise (#1464)', () => {
  it('Given Earthrise on, Then the tiles of the ground in view are fetched and drawn, the Moon’s sphere sunk beneath them', async () => {
    const moon = placedMoon();
    const { camera } = earthriseCamera(moon);
    const container = document.createElement('div');
    container.dataset['view'] = 'earthrise';
    const invalidate = vi.fn();
    const fetches = served();
    const part = moonReliefPart(
      moon,
      camera,
      container,
      { invalidate },
      '/base/textures/moon-lroc-1k.jpg',
      fetches,
    );
    part.beforeRender?.(0);
    // The manifest first: nothing drawn yet, the Moon at its own size.
    expect(container.dataset['moonRelief']).toBe('0/0/0');
    expect(moon.scale.x).toBe(1);
    await settle();
    expect(invalidate).toHaveBeenCalled();
    part.beforeRender?.(1);
    // Some at a time, from beside the Moon's map, each a tile of the region.
    expect(fetches.asked.length).toBeGreaterThan(0);
    expect(fetches.asked.length).toBeLessThanOrEqual(6);
    for (const url of fetches.asked) {
      const [, x, y] =
        /\/base\/textures\/moon-relief-tiles\/6\/(\d+)\/(\d+)\.webp$/.exec(url) ?? [];
      expect(Number(x)).toBeGreaterThanOrEqual(manifest.region.x0);
      expect(Number(x)).toBeLessThanOrEqual(manifest.region.x1);
      expect(Number(y)).toBeGreaterThanOrEqual(manifest.region.y0);
      expect(Number(y)).toBeLessThanOrEqual(manifest.region.y1);
    }
    await settle();
    part.beforeRender?.(2);
    const [shown] = (container.dataset['moonRelief'] ?? '').split('/').map(Number);
    expect(shown).toBeGreaterThan(0);
    expect(moon.scale.x).toBeLessThan(1);
    expect(moon.scale.x).toBeGreaterThan(0.996);
    // Each tile is fetched once.
    const before = fetches.asked.length;
    part.beforeRender?.(3);
    await settle();
    part.beforeRender?.(4);
    expect(new Set(fetches.asked).size).toBe(fetches.asked.length);
    expect(fetches.asked.length).toBeGreaterThanOrEqual(before);

    // Another view: nothing drawn, every tile let go, the Moon whole again.
    container.dataset['view'] = 'free';
    part.beforeRender?.(5);
    expect(container.dataset['moonRelief']).toMatch(/^0\/\d+\/0$/);
    expect(moon.scale.x).toBe(1);
  });

  it('Given the view left while tiles are on their way, Then they are freed when they come', async () => {
    const arriving: ((texture: Texture) => void)[] = [];
    const fetches = served('ok', () => new Promise((resolve) => arriving.push(resolve)));
    const { container, part } = earthrise(fetches);
    part.beforeRender?.(0);
    await settle();
    part.beforeRender?.(1);
    expect(arriving.length).toBeGreaterThan(0);
    container.dataset['view'] = 'free';
    part.beforeRender?.(2);
    const textures = arriving.map(() => new Texture());
    const freed = textures.map((texture) => vi.spyOn(texture, 'dispose'));
    arriving.forEach((resolve, index) => {
      resolve(textures[index] ?? new Texture());
    });
    await settle();
    for (const spy of freed) expect(spy).toHaveBeenCalledOnce();
    expect(container.dataset['moonRelief']).toMatch(/\/0$/);
  });

  it('Given a tile that cannot be fetched, Then it is not drawn, nor asked for again while kept', async () => {
    const fetches = served('ok', () => Promise.reject(new Error('offline')));
    const { container, part } = earthrise(fetches);
    part.beforeRender?.(0);
    await settle();
    part.beforeRender?.(1);
    const asked = fetches.asked.length;
    await settle();
    part.beforeRender?.(2);
    part.beforeRender?.(3);
    expect(container.dataset['moonRelief']).toMatch(/^0\//);
    // Each asked once; more only as room was made.
    expect(new Set(fetches.asked).size).toBe(fetches.asked.length);
    expect(asked).toBeGreaterThan(0);
  });

  it('Given the Moon not placed, or the manifest unreachable, Then the Moon keeps its own map', async () => {
    const moon = placedMoon();
    const { camera } = earthriseCamera(moon);
    const container = document.createElement('div');
    container.dataset['view'] = 'earthrise';
    moon.visible = false;
    const fetches = served('fail');
    const part = moonReliefPart(
      moon,
      camera,
      container,
      { invalidate: vi.fn() },
      '/m.jpg',
      fetches,
    );
    part.beforeRender?.(0);
    moon.visible = true;
    part.beforeRender?.(1);
    await settle();
    part.beforeRender?.(2);
    expect(fetches.asked).toEqual([]);
    expect(moon.scale.x).toBe(1);
    expect(container.dataset['moonRelief']).toBe('0/0/0');
  });

  it('Given the camera standing in Mare Smythii, Then the ground underfoot is drawn a vertex a cell, the ring round it finer than the rest (#1465)', async () => {
    const moon = placedMoon();
    const { camera } = earthriseCamera(moon);
    const site = MOON_SITES.smythii;
    // The Moon's map turned as the mesh turns it (`bodiesInSpace.ts`).
    const turn = moon.quaternion
      .clone()
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2));
    const up = new Vector3(...geoToVector(site)).applyQuaternion(turn);
    const eyes = (site.groundMetres + EYE_METRES) / 1000 / EARTH_RADIUS_KM;
    const pose = standingPose(
      [moon.position.x, moon.position.y, moon.position.z],
      [up.x, up.y, up.z],
      MOON_RADIUS_EARTH_RADII + eyes,
    );
    aimCamera(camera, new Vector3(), pose);
    camera.updateMatrixWorld(true);
    const container = document.createElement('div');
    container.dataset['view'] = 'earthrise';
    const fetches = served();
    const part = moonReliefPart(
      moon,
      camera,
      container,
      { invalidate: vi.fn() },
      '/m.jpg',
      fetches,
    );
    for (let frame = 0; frame < 8; frame += 1) {
      part.beforeRender?.(frame);
      await settle();
    }
    expect(fetches.asked[0]).toMatch(/\/6\/95\/32\.webp$/);
    const segments = (): number[] =>
      (moon.children[0]?.children ?? []).flatMap((mesh) =>
        mesh.visible && mesh instanceof Mesh && mesh.geometry instanceof SphereGeometry
          ? [mesh.geometry.parameters.widthSegments]
          : [],
      );
    expect(segments().filter((each) => each === 720)).toHaveLength(1);
    expect(segments().filter((each) => each === 120)).toHaveLength(8);
    expect(segments().length).toBeGreaterThan(9);
    // Back up in orbit, every patch is drawn coarse again.
    const orbit = earthriseCamera(moon).pose;
    aimCamera(camera, new Vector3(), orbit);
    camera.updateMatrixWorld(true);
    part.beforeRender?.(9);
    await settle();
    part.beforeRender?.(10);
    expect(new Set(segments())).toEqual(new Set([48]));
  });
});
