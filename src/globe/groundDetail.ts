/** The ground's sharpest tiles, from Histeclipse Earth, over the level kept here (#1996). */

import { Texture } from 'three';

import type { EarthTileOptions } from './earthTiles';

export const groundDetail: NonNullable<EarthTileOptions['detail']> = {
  level: 5,
  async load({ x, y }) {
    const { readGround } = await import('../data/earthGround');
    const map = new Texture(await readGround(x, y));
    map.needsUpdate = true;
    return map;
  },
};
