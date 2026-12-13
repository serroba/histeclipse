import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import why from '../../sources/whys/firstAnimals.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { ANIMAL_FINDS, type AnimalFind, type Claim } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const DATA = sites as StoryFinds;

function claimsOf(find: AnimalFind): Claim[] {
  return [find.body, find.when, find.what, find.size, find.argued, find.unread, find.where].filter(
    (claim): claim is Claim => claim !== undefined,
  );
}

const STORY_CLAIMS: readonly Claim[] = [
  ...STAGES.map((stage) => stage.defined),
  ...ROWS.map((row) => row.about),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const find = (id: string): AnimalFind | undefined => ANIMAL_FINDS.find((each) => each.id === id);
const allText = (id: string): string => {
  const each = find(id);
  if (each === undefined) throw new Error(`no ${id}`);
  return claimsOf(each)
    .map((claim) => claim.text)
    .join(' ');
};

describe('First animals’ finds’ text (#1757)', () => {
  it('names the same finds as the places file, each once, both ways, oldest first', () => {
    const ids = ANIMAL_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(31);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of [...ANIMAL_FINDS.flatMap(claimsOf), ...STORY_CLAIMS]) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every find a stage the key has, and every stage a find', () => {
    expect(new Set(ANIMAL_FINDS.map((each) => each.stage))).toEqual(
      new Set(STAGES.map((stage) => stage.id)),
    );
  });

  it('puts every find on a branch the figure has; every branch but the comb jellies has a find', () => {
    const rows = new Set<string>(ROWS.map((row) => row.id));
    for (const each of ANIMAL_FINDS) expect(rows.has(each.row), each.id).toBe(true);
    const empty = ROWS.filter(
      (row) => row.parent !== undefined && !ANIMAL_FINDS.some((each) => each.row === row.id),
    ).map((row) => row.id);
    expect(empty).toEqual(['ctenophores']);
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of ANIMAL_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('keeps the rulings: Weng’an outside the key, Saccorhytus possibly, the organic skeletons argued', () => {
    expect(find('weng-an-embryos')).toMatchObject({ stage: 'argued', row: 'outside' });
    expect(find('saccorhytus-kuanchuanpu')).toMatchObject({ stage: 'moved', flag: 'possibly' });
    expect(find('saccorhytus-kuanchuanpu')?.body.text).toContain('unable to creep or crawl');
    expect(find('saccorhytus-kuanchuanpu')?.body.text).toContain('hydrostatic skeleton');
    for (const id of ['cloudinomorph-guts-wood-canyon', 'kaili-wiwaxia-microfossils']) {
      expect(find(id), id).toMatchObject({ stage: 'skeletons', flag: 'argued' });
    }
    for (const id of ['auroralumina', 'haootia']) {
      expect(find(id), id).toMatchObject({ stage: 'fixed', row: 'cnidarians' });
    }
    expect(find('dickinsonia-nilpena')?.stage).toBe('quilted');
    expect(find('kimberella')?.stage).toBe('moved');
  });

  it('applies the second check: the hedges kept, the misquotes mended', () => {
    expect(allText('spriggina')).toContain(
      'This would represent the oldest evidence of segmentation',
    );
    expect(allText('emu-bay-briggsi-eye')).toContain('Although incomplete');
    expect(allText('fortune-head-gssp')).toContain('61 per cent');
    expect(allText('himatiichnus-arimas')).not.toContain('2–3 cm in width');
    expect(allText('charnia-masoni')).not.toContain('first Precambrian fossil');
    const sponges = ROWS.find((row) => row.id === 'sponges');
    expect(sponges?.about.text).toContain('These could represent artifacts');
  });

  it('marks the Ediacara Member’s ages as estimates, and Emu Bay’s and Marble Canyon’s as the database’s', () => {
    for (const id of ['dickinsonia-nilpena', 'kimberella', 'spriggina']) {
      expect(find(id)?.when.text, id).toContain('not a radiometric date');
    }
    for (const id of ['emu-bay-anomalocaris-eye', 'marble-canyon-mollisonia']) {
      expect(find(id)?.when.text, id).toContain('the database’s age, not a paper’s');
    }
  });

  it('names the unread challenges only as unread, linked by DOI, never quoted', () => {
    const lei = '10.1038/s41586-025-09966-0';
    const liu = '10.1098/rspb.2018.0051';
    for (const claim of [...ANIMAL_FINDS.flatMap(claimsOf), ...STORY_CLAIMS]) {
      for (const doi of [lei, liu]) {
        if (claim.text.includes(doi))
          expect(claim.text, claim.text).toMatch(/could not be read|named, not quoted|Not read/);
      }
    }
    const eyes = DISPUTES.find((dispute) => dispute.id === 'eyes');
    expect(eyes?.claims[1]?.text).toContain('named, not quoted');
  });

  it('lists in the layer’s why every source its finds and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...ANIMAL_FINDS.flatMap(claimsOf).flatMap((claim) => claim.sources),
      ...STORY_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
      'cao2024',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
