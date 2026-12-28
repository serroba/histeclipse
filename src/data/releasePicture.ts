/**
 * A picture from a provider's release, its bytes checked against the release's own list before
 * they are drawn: the lights at night and the fertiliser on fields (#2081), one for each year.
 */

import * as v from 'valibot';

import { loadImage } from '../util/loadImage';
import type { openRelease } from './releaseFile';

const whole = v.pipe(v.number(), v.integer());

/** How a list gives a year's picture: the year, the picture's size and its SHA-256. */
export const PICTURE = [
  whole,
  v.pipe(whole, v.minValue(24), v.maxValue(1024 * 1024)),
  v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
] as const;

export interface PictureGrid {
  readonly columns: number;
  readonly rows: number;
}

/** The picture of `bytes` bytes named by `sha256`, refused if its grid is not the one listed. */
export async function releasePicture(
  read: Awaited<ReturnType<typeof openRelease>>,
  [, length, sha256]: readonly [year: number, length: number, sha256: string, ...rest: unknown[]],
  { columns, rows }: PictureGrid,
  what: string,
): Promise<HTMLImageElement> {
  const bytes = await read.image('webp', sha256, length);
  // Blob URLs keep the canvas readable without allowing remote image hosts.
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
  try {
    const image = await loadImage(url);
    if (image.width !== columns || image.height !== rows)
      throw new Error(`${what} have the wrong grid`);
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
