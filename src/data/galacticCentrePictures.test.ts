import { existsSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import served from '../../public/data/galactic-centre-pictures.json' with { type: 'json' };
import type { Fetch } from '../util/fetchJson';
import { evidencePictures, loadGalacticCentrePictures } from './galacticCentrePictures';

const serve =
  (body: unknown): Fetch =>
  () =>
    Promise.resolve(Response.json(body));

describe('galactic-centre-pictures.json', () => {
  it('gives ESO’s pictures of Sagittarius A*, each credited, licensed and served by the site', async () => {
    const all = await loadGalacticCentrePictures('/x', serve(served));
    expect(all.licence).toBe('CC BY 4.0');
    expect(all.pictures.map((picture) => picture.key)).toEqual([
      'eso2208-eht-mwa',
      'eso2406a',
      'eso1825c',
      'eso0846a',
    ]);
    for (const picture of all.pictures) {
      expect(picture.page).toMatch(/^https:\/\/www\.eso\.org\/public\/images\//);
      expect(existsSync(`public/${picture.thumb}`)).toBe(true);
      expect(existsSync(`public/${picture.large}`)).toBe(true);
    }
  });

  it('is refused without a licence', async () => {
    await expect(
      loadGalacticCentrePictures('/x', serve({ ...served, licence: '' })),
    ).rejects.toThrow();
  });

  it('gives the card its pictures, dated as written, from the site’s base', async () => {
    const all = await loadGalacticCentrePictures('/x', serve(served));
    const shown = evidencePictures(all, '/base/');
    expect(shown.source).toBe('ESO');
    expect(shown.pictures[0]?.released).toBe('12 May 2022');
    expect(shown.pictures[0]?.thumb).toBe('/base/pictures/eso/eso2208-eht-mwa-thumb.webp');
  });
});
