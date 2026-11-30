import { describe, expect, it } from 'vitest';

import served from '../../public/textures/moon-relief-tiles/manifest.json';
import { hasMoonTile, loadMoonReliefTiles } from './moonReliefTiles';

const answer = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));

describe('the manifest of the Moon’s heights in tiles (#1464)', () => {
  it('reads the manifest served, and knows which tiles it has', async () => {
    const tiles = await loadMoonReliefTiles('/m.json', answer(served));
    expect(tiles.level).toEqual({ z: 6, columns: 128, rows: 64 });
    expect(tiles.tileSize).toBe(720);
    expect(hasMoonTile(tiles, tiles.region.x0, tiles.region.y1)).toBe(true);
    expect(hasMoonTile(tiles, tiles.region.x0 - 1, tiles.region.y0)).toBe(false);
    expect(hasMoonTile(tiles, tiles.region.x1, tiles.region.y1 + 1)).toBe(false);
  });

  it('refuses a region that is not tiles of its level', async () => {
    const bad = { ...served, region: { ...served.region, x1: 128 } };
    await expect(loadMoonReliefTiles('/m.json', answer(bad))).rejects.toThrow(/region/);
    const level = { ...served, level: { z: 6, columns: 64, rows: 64 } };
    await expect(loadMoonReliefTiles('/m.json', answer(level))).rejects.toThrow(/level/);
  });
});
