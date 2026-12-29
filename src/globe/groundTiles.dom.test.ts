// @vitest-environment happy-dom
import {
  CanvasTexture,
  Group,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TextureLoader,
  type WebGLRenderer,
} from 'three';
import { expect, it, vi } from 'vitest';
import manifest from '../../public/textures/relief-tiles/manifest.json';
import type { ReliefTiles } from '../data/reliefTiles';
import { groundTiles } from './groundTiles';
import { PHONE_TILES } from './tileLimits';
import type { ReliefPatch } from './reliefPaint';

it('reuses a loaded height tile between the ice ages and a modern coast without leaving the coast on it', async () => {
  const loader = vi
    .spyOn(TextureLoader.prototype, 'loadAsync')
    .mockResolvedValue(new Texture(new Image()));
  try {
    const invalidate = vi.fn();
    const container = document.createElement('div');
    const renderer = {
      domElement: { height: 800 },
      capabilities: { getMaxAnisotropy: () => 1 },
    } as unknown as WebGLRenderer;
    const world = new Texture();
    const earth = new Mesh(
      new SphereGeometry(),
      new ShaderMaterial({
        uniforms: { overlayMap: { value: world }, overlayInset: { value: 0 } },
      }),
    );
    const tiles = groundTiles(earth, renderer, container, invalidate, { ...PHONE_TILES, shown: 1 });
    const camera = new PerspectiveCamera(40, 1, 0.01, 100);
    camera.position.set(1.23, 0, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const modern = { deepTime: false, todaysGround: false };
    const ice = { deepTime: true, todaysGround: true };
    const paint = vi.fn((patches: readonly ReliefPatch[]) => new Set(patches.map((p) => p.canvas)));
    tiles.setEarthTiles(
      { ...manifest, levels: manifest.levels.slice(0, 1) } as ReliefTiles,
      '/relief/',
    );
    tiles.update(camera, 0, modern);
    expect(loader).not.toHaveBeenCalled();
    tiles.update(camera, 1, ice);
    await vi.waitFor(() => {
      expect(earth.children).toHaveLength(1);
    });
    tiles.update(camera, 2, modern, paint);
    expect(paint).toHaveBeenCalledOnce();
    expect(container.dataset['reliefTilesLevel']).toBe('2');
    const patch = earth.children[0] as Mesh<SphereGeometry, ShaderMaterial>;
    const overlay = () => {
      patch.onBeforeRender(
        renderer,
        new Scene(),
        camera,
        patch.geometry,
        patch.material,
        new Group(),
      );
      return patch.material.uniforms['overlayMap']?.value as Texture;
    };
    expect(overlay()).toBeInstanceOf(CanvasTexture);
    expect(patch.material.uniforms['overlayInset']?.value).toBeGreaterThan(0);
    tiles.update(camera, 500, ice, paint);
    expect(patch.visible).toBe(true);
    expect(overlay()).toBe(world);
    expect(patch.material.uniforms['overlayInset']?.value).toBe(0);
    tiles.update(camera, 600, modern);
    expect(patch.visible).toBe(false);
    expect(loader).toHaveBeenCalledOnce();
  } finally {
    loader.mockRestore();
  }
});
