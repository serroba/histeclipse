/**
 * Today's heights in tiles over the ice-age globe close up (#1016): the Blue Marble's tile layer
 * (#568), its tiles read as data. Their patches tell the Earth shader they carry heights
 * (`reliefTile`), and how to read them, from the manifest (`reliefShader.ts`).
 */

import { type BufferGeometry, type Mesh, type ShaderMaterial, Texture, Vector2 } from 'three';

import type { ReliefTiles } from '../data/reliefTiles';
import { reliefPaint, type ReliefPainter } from './reliefPaint';
import { createEarthTileLayer, type EarthTileLayer, type EarthTileOptions } from './earthTiles';

export interface ReliefTileLayer {
  /** Draw tiles from now on, read as the manifest says, with their files under `folder`. */
  readonly enable: (tiles: ReliefTiles, folder: string) => void;
  readonly update: (...args: [...Parameters<EarthTileLayer['update']>, ReliefPainter?]) => boolean;
}

export function createReliefTileLayer(
  earth: Mesh<BufferGeometry, ShaderMaterial>,
  options: Omit<EarthTileOptions, 'anisotropy' | 'data' | 'detail'>,
): ReliefTileLayer {
  const paint = reliefPaint();
  let grid: ReliefTiles | undefined;
  const reliefCells = { value: new Vector2() };
  const reliefOffset = { value: 0 };
  const layer = createEarthTileLayer(earth, {
    ...options,
    anisotropy: 1,
    detail: {
      level: 4,
      async load({ x, y }) {
        const { readRelief } = await import('../data/earthRelief');
        const map = new Texture(await readRelief(x, y));
        map.needsUpdate = true;
        return map;
      },
    },
    data: { reliefTile: { value: 1 }, reliefCells, reliefOffset },
  });
  return {
    enable: (tiles, folder) => {
      grid = tiles;
      reliefCells.value.set(tiles.tileSize, tiles.border);
      reliefOffset.value = tiles.offset;
      layer.enable(tiles, folder);
    },
    update(camera, on, now, painter) {
      const fading = layer.update(camera, on, now);
      if (grid) paint(grid, painter ? layer.visible() : [], painter);
      return fading;
    },
  };
}
