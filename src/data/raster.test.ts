/**
 * Every folder of images the site serves says how they hold their numbers (#1319): one of its
 * index files has a `raster` field. The folders not there yet are listed in `rasterless.json`,
 * which only shrinks. The pipeline's tests read a sample of every kind of image back by its
 * description (`data-pipeline/tests/test_served_rasters.py`); this side checks the rule and
 * the shape.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { RASTER } from './raster';
import listed from './rasterless.json' with { type: 'json' };

const DATA = join(process.cwd(), 'public', 'data');

/** The folders still to describe; typed, as the list may be empty. */
const rasterless: readonly string[] = listed;

/** Folders of a kept WebP or two, standing in for maps that Histeclipse Earth's own lists describe. */
const STAND_INS: ReadonlySet<string> = new Set([
  'farmland',
  'forest-loss',
  'haze',
  'land-water',
  'ocean-acidity',
]);

/** Whether a folder, or one under it, holds an image. */
function hasImages(folder: string): boolean {
  return readdirSync(folder, { withFileTypes: true }).some((entry) =>
    entry.isDirectory() ? hasImages(join(folder, entry.name)) : /\.(?:png|webp)$/.test(entry.name),
  );
}

/** The `raster` fields of a folder's index files, by file name. */
function described(folder: string): Map<string, unknown> {
  const found = new Map<string, unknown>();
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (!name.endsWith('.json') || statSync(path).size > 1_000_000) continue;
    const read: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (typeof read === 'object' && read !== null && 'raster' in read) found.set(name, read.raster);
  }
  return found;
}

const folders = readdirSync(DATA, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !STAND_INS.has(entry.name))
  .filter((entry) => hasImages(join(DATA, entry.name)))
  .map((entry) => entry.name)
  .sort();

describe('the images the site serves', () => {
  it('has folders of images', () => {
    expect(folders.length).toBeGreaterThan(0);
  });

  it('lists exactly the folders whose images say nothing of how they hold their numbers', () => {
    const silent = folders.filter((folder) => described(join(DATA, folder)).size === 0);
    expect(silent).toEqual([...rasterless].sort());
  });

  it.each(folders.filter((folder) => !rasterless.includes(folder)))(
    '%s describes its images in one shape',
    (folder) => {
      for (const [name, raster] of described(join(DATA, folder))) {
        expect(v.safeParse(RASTER, raster).issues, `${folder}/${name}`).toBeUndefined();
      }
    },
  );
});
