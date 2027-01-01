import {
  type Camera,
  type Mesh,
  PerspectiveCamera,
  type Scene,
  type ShaderMaterial,
  Texture,
  Vector4,
} from 'three';
import { describe, expect, it, vi } from 'vitest';
import { equatorial, type Projection } from '../../../globe/galaxyProjection';
import { M87_NUCLEUS, M87_PICTURES, placeNested, standOffFor } from './m87Pictures';
import { cornersInView, nestPass, type Sheet } from './nestPass';

/* eslint-disable @typescript-eslint/no-non-null-assertion */
const DISTANCE = 54.8;
const nucleus = equatorial(M87_NUCLEUS.ra, M87_NUCLEUS.dec, DISTANCE);
const ring = M87_PICTURES.at(-1)!;
const placed = placeNested(ring, DISTANCE);

/** A view of the nucleus from Earth's side, `across` arcseconds wide, in the numbers of it. */
function viewOf(across: number, behind = false): Projection {
  const off = standOffFor(across, DISTANCE) * (behind ? -1 : 1);
  const eye = nucleus.clone().multiplyScalar(1 - off / DISTANCE);
  return { matrix: lookAt(eye), eye } as unknown as Projection;
}

function lookAt(eye: typeof nucleus) {
  const camera = new PerspectiveCamera(40, 1, 1e-16, 1e3);
  camera.up.set(0, 0, 1);
  camera.position.copy(eye);
  camera.lookAt(nucleus);
  camera.updateMatrixWorld();
  return camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
}

const sheet = (weight: number, over: Partial<Sheet> = {}): Sheet => ({
  ...ring,
  placed,
  weight,
  ...over,
});

function setup() {
  const loads = new Map<string, () => void>();
  const drawOver = vi.fn<(scene: Scene, camera: Camera) => void>();
  const requestRender = vi.fn();
  const textures: Texture[] = [];
  const pass = nestPass({ drawOver, requestRender, maxAnisotropy: 4 }, (url, loaded) => {
    loads.set(url, loaded);
    const texture = new Texture();
    textures.push(texture);
    return texture;
  });
  const meshes = () =>
    (drawOver.mock.lastCall?.[0].children ?? []) as Mesh<never, ShaderMaterial>[];
  return { pass, loads, drawOver, requestRender, textures, meshes };
}

describe('pictures drawn nested round a point far away', () => {
  it('works out where the smallest’s corners are to a hair, from 55 million light-years', () => {
    const corners = cornersInView(viewOf(200e-6), placed)!;
    const points = [0, 1, 2, 3].map((at) => new Vector4().fromArray(corners, at * 4));
    const wide = points[1]!.x / points[1]!.w - points[0]!.x / points[0]!.w;
    // 172 of the view's 200 millionths of an arcsecond, in a screen two wide.
    expect(wide).toBeCloseTo((2 * ring.width) / 200e-6, 2);
    for (const { w, z } of points) {
      expect(w).toBeCloseTo(1, 1);
      expect(z).toBe(0);
    }
  });

  it('draws nothing of what is behind the camera', () => {
    const away = viewOf(200e-6);
    away.matrix.multiplyScalar(-1);
    expect(cornersInView(away, placed)).toBeNull();
  });

  it('fetches a sheet when first given, and draws it once it is there', () => {
    const { pass, loads, drawOver, requestRender, meshes } = setup();
    expect(pass.draw(viewOf(200e-6), [sheet(1)])).toBe(0);
    expect(drawOver).not.toHaveBeenCalled();
    loads.get(ring.url)!();
    expect(requestRender).toHaveBeenCalledOnce();
    expect(pass.draw(viewOf(200e-6), [sheet(0.6)])).toBeCloseTo(0.6);
    expect(loads.size).toBe(1);
    const [mesh] = meshes();
    expect(mesh?.visible).toBe(true);
    expect(mesh?.material.uniforms['opacity']?.value).toBeCloseTo(0.6);
    expect(mesh?.material.uniforms['hidden']?.value).toMatchObject({ x: 0.16, y: 0.3 });
  });

  it('puts away a sheet that is no longer given, and one seen from behind', () => {
    const { pass, loads, meshes, drawOver } = setup();
    const other = sheet(1, { id: 'other', url: 'other.webp', framed: true });
    pass.draw(viewOf(200e-6), [sheet(1), other]);
    for (const loaded of loads.values()) loaded();
    pass.draw(viewOf(200e-6), [sheet(1), other]);
    expect(meshes().map(({ visible }) => visible)).toEqual([true, true]);
    pass.draw(viewOf(200e-6), [other]);
    expect(meshes().map(({ visible }) => visible)).toEqual([false, true]);
    drawOver.mockClear();
    expect(pass.draw(viewOf(200e-6, true), [sheet(1), other])).toBe(0);
    expect(drawOver).not.toHaveBeenCalled();
  });

  it('lets go of its pictures', () => {
    const { pass, textures } = setup();
    pass.draw(viewOf(200e-6), [sheet(1)]);
    const dispose = vi.spyOn(textures[0]!, 'dispose');
    pass.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });
});
