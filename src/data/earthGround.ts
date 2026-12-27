/**
 * The Blue Marble's sharpest tiles (#569), read from Histeclipse Earth (#1996) as the view comes
 * close enough: a list for each of NASA's eight parts of the map, then the tiles in view. The
 * level above them is this site's own, and stays drawn when one cannot be had.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

/** The level kept there, and a tile's pixels a side. */
export const GROUND_LEVEL = 5;
const SIZE = { columns: 675, rows: 675 };
/** Each of NASA's parts is this many tiles across and down, from 180° W and the north pole. */
const PART = 16;

const ListSchema = v.object({
  schemaVersion: v.literal(1),
  sources: v.strictTuple([v.literal('blueMarble')]),
  level: v.literal(GROUND_LEVEL),
  tiles: v.pipe(v.array(v.strictTuple([v.number(), ...PICTURE])), v.length(PART * PART)),
});

/** The list that holds a tile, named as NASA names its part: a to d eastward, 1 north, 2 south. */
export function groundList(x: number, y: number): string {
  return `ground-${'abcd'.charAt(Math.floor(x / PART))}${y < PART ? '1' : '2'}`;
}

/** Asks for the manifest and each list once, and again only after it could not be read. */
export function groundReader(request: Fetch): (x: number, y: number) => Promise<HTMLImageElement> {
  const asked = new Map<string, Promise<unknown>>();
  function once<T>(name: string, ask: () => Promise<T>): Promise<T> {
    const found = asked.get(name) as Promise<T> | undefined;
    if (found) return found;
    const asking = ask().catch((error: unknown) => {
      asked.delete(name);
      throw error;
    });
    asked.set(name, asking);
    return asking;
  }
  return async (x, y) => {
    const read = await once('manifest', () => openRelease(request, 'ground', providers.ground));
    const name = groundList(x, y);
    const { tiles } = await once(name, () => read(name, ListSchema));
    const entry = tiles.find(([column, row]) => column === x && row === y);
    if (!entry) throw new Error('Missing ground tile');
    const [, ...picture] = entry;
    return releasePicture(read, picture, SIZE, 'the tiles of the ground');
  };
}

export const readGround = groundReader((url) =>
  fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) }),
);
