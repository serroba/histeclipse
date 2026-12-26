import {
  Mesh,
  PerspectiveCamera,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three';
import { describe, expect, it, vi } from 'vitest';

import { readRelief } from '../data/earthRelief';
import type { ReliefTiles } from '../data/reliefTiles';
import { createEarthTileLayer } from './earthTiles';
import { createReliefTileLayer } from './reliefTileLayer';
import { DESKTOP_TILES } from './tileLimits';

const manifest: ReliefTiles = {
  schemaVersion: 1,
  credit: 'ETOPO 2022',
  source: 'https://doi.org/10.25921/fd45-gt74',
  tileSize: 675,
  border: 2,
  path: '{z}/{x}/{y}.webp',
  offset: 11000,
  water: { ocean: 255, lake: 128, land: 0 },
  levels: [{ z: 2, columns: 8, rows: 4 }],
  sources: [{ url: 'https://example.org/etopo.nc', sha256: 'a'.repeat(64) }],
};

function camera(distance: number): PerspectiveCamera {
  const looking = new PerspectiveCamera(40, 1, 0.01, 100);
  looking.position.set(distance, 0, 0);
  looking.lookAt(0, 0, 0);
  looking.updateMatrixWorld();
  return looking;
}

describe('the relief tile layer (#1016)', () => {
  it('draws nothing until it has its manifest, nor when off, nor from afar', () => {
    const earth = new Mesh(new SphereGeometry(1), new ShaderMaterial());
    const report = vi.fn();
    const layer = createReliefTileLayer(earth, {
      limits: DESKTOP_TILES,
      pixels: () => 800,
      requestRender: vi.fn(),
      report,
    });
    expect(layer.update(camera(1.2), true, 0)).toBe(false);
    layer.enable(manifest, '/textures/relief-tiles/');
    expect(layer.update(camera(1.2), false, 0)).toBe(false);
    expect(layer.update(camera(3), true, 0)).toBe(false);
    expect(report).toHaveBeenLastCalledWith(0, 0, 0);
  });
});

vi.mock('../data/earthRelief', () => ({ readRelief: vi.fn() }));

it('loads local parents on a cold close-up, keeps them on failure and retries on return', async () => {
  const earth = new Mesh(new SphereGeometry(1), new ShaderMaterial());
  const reportLevel = vi.fn();
  const requestRender = vi.fn();
  const layer = createReliefTileLayer(earth, {
    limits: { ...DESKTOP_TILES, shown: 1 },
    pixels: () => 800,
    requestRender,
    report: vi.fn(),
    reportLevel,
  });
  const local = vi
    .spyOn(TextureLoader.prototype, 'loadAsync')
    .mockImplementation(() => Promise.resolve(new Texture()));
  const detail = vi
    .mocked(readRelief)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ width: 679, height: 679 } as HTMLImageElement);
  try {
    layer.enable(
      {
        ...manifest,
        levels: [
          ...manifest.levels,
          { z: 3, columns: 16, rows: 8 },
          { z: 4, columns: 32, rows: 16 },
        ],
      },
      '/relief/',
    );
    const view = camera(1.02);
    layer.update(view, true, 0);
    expect(local).toHaveBeenCalledTimes(1);
    expect(local).toHaveBeenCalledWith(expect.stringMatching(/^\/relief\/3\//));
    await vi.waitFor(() => {
      expect(requestRender).toHaveBeenCalledTimes(3);
    });
    for (const time of [1, 500, 1000]) layer.update(view, true, time);
    expect(reportLevel).toHaveBeenLastCalledWith(3);
    expect(detail).toHaveBeenCalledTimes(1);
    layer.update(view, false, 1100);
    layer.update(view, true, 1200);
    await vi.waitFor(() => {
      expect(requestRender).toHaveBeenCalledTimes(4);
    });
    layer.update(view, true, 1300);
    expect(reportLevel).toHaveBeenLastCalledWith(4);
    expect(detail).toHaveBeenCalledTimes(2);
    expect(local).toHaveBeenCalledTimes(1);
    expect(earth.children.filter((child) => child.visible)).toHaveLength(1);
  } finally {
    local.mockRestore();
  }
});

it('keeps ordinary colour tiles local and disposes textures evicted during a pan', async () => {
  const earth = new Mesh(new SphereGeometry(1), new ShaderMaterial());
  const layer = createEarthTileLayer(earth, {
    anisotropy: 4,
    limits: { ...DESKTOP_TILES, shown: 1, kept: 1 },
    pixels: () => 800,
    requestRender: vi.fn(),
    report: vi.fn(),
  });
  const initial = new Texture<HTMLImageElement>();
  const late = new Texture<HTMLImageElement>();
  const next = new Texture<HTMLImageElement>();
  const disposeInitial = vi.spyOn(initial, 'dispose');
  const disposeLate = vi.spyOn(late, 'dispose');
  const local = vi
    .spyOn(TextureLoader.prototype, 'loadAsync')
    .mockResolvedValueOnce(initial)
    .mockResolvedValueOnce(late)
    .mockResolvedValueOnce(next);
  try {
    layer.enable(manifest, '/colour/');
    const view = camera(1.05);
    layer.update(view, true, 0);
    await Promise.resolve();
    expect(initial.colorSpace).toBe(SRGBColorSpace);
    expect(initial.anisotropy).toBe(4);
    expect(layer.update(view, true, 1)).toBe(true);
    view.position.set(0, 0, 1.05);
    view.lookAt(0, 0, 0);
    layer.update(view, true, 2);
    expect(disposeInitial).toHaveBeenCalledOnce();
    view.position.set(-1.05, 0, 0);
    view.lookAt(0, 0, 0);
    layer.update(view, true, 3);
    await Promise.resolve();
    expect(disposeLate).toHaveBeenCalledOnce();
    expect(earth.children).toHaveLength(1);
    expect(local).toHaveBeenCalledTimes(3);
  } finally {
    local.mockRestore();
  }
});

it('draws a tile in the globe’s shader as it is now, with the parts built in since it arrived', async () => {
  const earth = new Mesh(new SphereGeometry(1), new ShaderMaterial({ defines: { PALEO: '' } }));
  const layer = createReliefTileLayer(earth, {
    limits: { ...DESKTOP_TILES, shown: 1 },
    pixels: () => 800,
    requestRender: vi.fn(),
    report: vi.fn(),
  });
  const local = vi.spyOn(TextureLoader.prototype, 'loadAsync').mockResolvedValue(new Texture());
  try {
    layer.enable(manifest, '/relief/');
    layer.update(camera(1.2), true, 0);
    await vi.waitFor(() => {
      expect(earth.children).toHaveLength(1);
    });
    const tile = earth.children[0] as typeof earth;
    // Without deep time's ground in its shader, the tile's heights would be drawn as colours.
    expect(tile.material.defines).toEqual({ PALEO: '' });
    const draw = (): void => {
      tile.onBeforeRender(...([] as unknown as Parameters<typeof tile.onBeforeRender>));
    };
    const { version } = tile.material;
    draw();
    expect(tile.material.version, 'nothing new to build').toBe(version);
    earth.material.fragmentShader = 'void main() { /* a layer’s part */ }';
    draw();
    expect(tile.material.fragmentShader).toBe(earth.material.fragmentShader);
    expect(tile.material.version).toBeGreaterThan(version);
  } finally {
    local.mockRestore();
  }
});
