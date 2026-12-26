import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FAMOUS } from './famousObjects';
import { CLUSTER_PICTURES } from './famousClusterPictures';
import {
  FAMOUS_PICTURE_IDS,
  famousPicture,
  famousPictureLicence,
  famousPictureSky,
} from './famousPictures';
import { STELLAR_BLACK_HOLES } from './galaxyBlackHoles';

/** Those without a picture, each for its reason (see famousPictures.ts). */
const WITHOUT = [
  'laniakea',
  'smethurst-neville',
  'smethurst-harry',
  'shapley-supercluster',
  'bootes-void',
  'smethurst-padma',
  'sloan-great-wall',
  'smethurst-theodore',
  'hercules-corona-borealis-wall',
];

const local = (path: string): Buffer =>
  readFileSync('public/' + path.slice(import.meta.env.BASE_URL.length));

describe('the famous objects’ pictures', () => {
  const ids = [...FAMOUS.map((item) => item.id), ...STELLAR_BLACK_HOLES.map((hole) => hole.key)];

  it('give every object one, but those left out for a reason', () => {
    expect(ids.filter((id) => famousPicture(id) === undefined)).toEqual(WITHOUT);
    expect(FAMOUS_PICTURE_IDS.filter((id) => !ids.includes(id))).toEqual([]);
  });

  it.each(FAMOUS_PICTURE_IDS)('serves %s in both sizes from the site, credited', (id) => {
    const image = famousPicture(id);
    if (image?.large === undefined) throw new Error(`No picture for ${id}`);
    for (const path of [image.src, image.large]) {
      expect(path.startsWith(`${import.meta.env.BASE_URL}pictures/famous/${id}`)).toBe(true);
      expect(local(path).toString('ascii', 8, 12)).toBe('WEBP');
    }
    expect(image.page).toMatch(/^https:\/\//);
    expect(image.credit).toContain(famousPictureLicence(id)?.name);
    expect(image.alt.length).toBeGreaterThan(20);
  });

  it('labels an artist’s impression as one', () => {
    expect(famousPicture('gaia-bh1')?.credit).toMatch(/^Artist’s impression\. /);
    expect(famousPicture('j0313-1806')?.credit).toMatch(/^Artist’s impression\. /);
    expect(famousPicture('cygnus-x1')?.credit).not.toContain('Artist');
  });

  it('says where on the sky each lies, but those whose files cannot (#2037)', () => {
    expect(FAMOUS_PICTURE_IDS.filter((id) => famousPictureSky(id) === undefined)).toEqual([
      'frb-121102',
      'the-cliff',
      'einstein-cross',
      'ngc-6505',
      'sdp-81',
      'sn-refsdal',
      'phoenix-a',
      'apm-08279-5255',
      'j0313-1806',
      'great-attractor',
      'gaia-bh1',
      'gaia-bh3',
      'cygnus-x1',
    ]);
    for (const id of FAMOUS_PICTURE_IDS) {
      const sky = famousPictureSky(id);
      if (sky === undefined) continue;
      // Single objects: at most a few arcminutes, never wider than ten. Near clusters: two degrees.
      const widest = Object.hasOwn(CLUSTER_PICTURES, id) ? 7500 : 600;
      expect(Math.max(sky.width, sky.height), id).toBeLessThan(widest);
      expect(Math.abs(sky.up), id).toBeLessThanOrEqual(180);
    }
  });

  it('gives the share-alike picture its own licence', () => {
    expect(famousPictureLicence('ngc-6505')?.name).toBe('CC BY-SA 3.0 IGO');
    expect(famousPictureLicence('nothing')).toBeUndefined();
  });
});
