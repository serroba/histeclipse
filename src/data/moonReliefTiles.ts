/**
 * The manifest of the Moon's heights in tiles round its east limb
 * (`public/textures/moon-relief-tiles/manifest.json`), written by the pipeline's
 * `moon-relief-tiles` command (#1464): LOLA's heights at 118 m, one level of the Earth tiles'
 * pyramid (#568) on the Moon, cut only over the ground Earthrise from lunar orbit can see.
 *
 * A cell is three bytes: the height in steps of `heightStep` metres from the Moon's sphere of
 * `radiusKm`, plus `offset` steps, high byte (red) then low (green); blue is unused. Each tile has
 * `tileSize` cells a side and `border` of its neighbours' round them.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';

const index = v.pipe(v.number(), v.integer(), v.minValue(0));

const MoonReliefTilesSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    credit: v.pipe(v.string(), v.minLength(1)),
    source: v.pipe(v.string(), v.url()),
    tileSize: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4096)),
    border: v.pipe(v.number(), v.integer(), v.minValue(2), v.maxValue(8)),
    path: v.literal('{z}/{x}/{y}.webp'),
    offset: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(65535)),
    heightStep: v.pipe(v.number(), v.minValue(0.01), v.maxValue(10)),
    radiusKm: v.literal(1737.4),
    level: v.pipe(
      v.strictObject({ z: v.pipe(index, v.maxValue(10)), columns: index, rows: index }),
      v.check(
        ({ z, columns, rows }) => columns === 2 ** (z + 1) && rows === 2 ** z,
        'level z is 2^(z+1) tiles across and 2^z down',
      ),
    ),
    region: v.strictObject({ x0: index, x1: index, y0: index, y1: index }),
    sources: v.pipe(
      v.array(
        v.strictObject({
          url: v.pipe(v.string(), v.url()),
          etag: v.pipe(v.string(), v.minLength(1)),
          windowSha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
        }),
      ),
      v.minLength(1),
    ),
  }),
  v.check(
    ({ level, region }) =>
      region.x0 <= region.x1 &&
      region.y0 <= region.y1 &&
      region.x1 < level.columns &&
      region.y1 < level.rows,
    'the region is tiles of the level',
  ),
);

export type MoonReliefTiles = v.InferOutput<typeof MoonReliefTilesSchema>;

export async function loadMoonReliefTiles(url: string, fetchJson: Fetch): Promise<MoonReliefTiles> {
  return getJson(fetchJson, url, MoonReliefTilesSchema);
}

/** Whether the manifest has the tile `x`, `y` of its level. */
export function hasMoonTile({ region }: MoonReliefTiles, x: number, y: number): boolean {
  return x >= region.x0 && x <= region.x1 && y >= region.y0 && y <= region.y1;
}
