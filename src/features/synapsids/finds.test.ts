import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import why from '../../sources/whys/synapsids.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { SYNAPSID_FINDS, type Claim, type SynapsidFind } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const DATA = sites as StoryFinds;

function claimsOf(find: SynapsidFind): Claim[] {
  return [find.jaw, find.when, find.what, find.size, find.argued, find.unread, find.where].filter(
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

const ALL_CLAIMS: readonly Claim[] = [...SYNAPSID_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];

const find = (id: string): SynapsidFind => {
  const each = SYNAPSID_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('The road to mammals’ finds’ text (#1759)', () => {
  it('names the same finds as the places file, each once, both ways, oldest first', () => {
    const ids = SYNAPSID_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(29);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every find a stage the key has, and every stage a find', () => {
    expect(new Set(SYNAPSID_FINDS.map((each) => each.stage))).toEqual(
      new Set(STAGES.map((stage) => stage.id)),
    );
  });

  it('marks a stage unknown exactly where the find keeps no jaw joint, stated or inferred elsewhere', () => {
    for (const each of SYNAPSID_FINDS) {
      expect(each.stage === 'unknown', each.id).toBe(each.sure === 'unknown');
    }
  });

  it('puts every find on a branch the figure has; every branch but the root’s and the therians’ has a find', () => {
    const rows = new Set<string>(ROWS.map((row) => row.id));
    for (const each of SYNAPSID_FINDS) expect(rows.has(each.row), each.id).toBe(true);
    const empty = ROWS.filter((row) => !SYNAPSID_FINDS.some((each) => each.row === row.id)).map(
      (row) => row.id,
    );
    expect(empty).toEqual(['amniotes', 'synapsids', 'therians']);
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of SYNAPSID_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('keeps the rulings on the stages: the pelycosaurs at the reptile-like joint, the unknowns unknown', () => {
    for (const id of [
      'archaeothyris-florensis',
      'melanedaphodon-hovaneci',
      'eocasea-martini',
      'mesenosaurus-efremovi',
      'dimetrodon-teeth',
      'cotylorhynchus-romeri',
      'tetraceratops-insignis',
    ]) {
      expect(find(id).stage, id).toBe('reptile');
    }
    for (const id of [
      'echinerpeton-intermedium',
      'varanops-richards-spur',
      'ophiacodon-fast-growth',
      'euchambersia-venom',
      'inostrancevia-africana',
      'lystrosaurus-antarctic-torpor',
      'teinolophos',
    ]) {
      expect(find(id), id).toMatchObject({ stage: 'unknown', sure: 'unknown' });
    }
    expect(find('brasilodon')).toMatchObject({ stage: 'double', sure: 'stated' });
    expect(find('riograndia')).toMatchObject({ stage: 'double', sure: 'inferred' });
    for (const id of ['morganucodon', 'kuehneotherium']) {
      expect(find(id), id).toMatchObject({ stage: 'double', sure: 'stated' });
    }
    expect(find('hadrocodium')).toMatchObject({ stage: 'mammal-joint', sure: 'stated' });
    expect(find('liaoconodon')).toMatchObject({ stage: 'cartilage', sure: 'stated' });
    expect(find('sinobaatar-pani')).toMatchObject({ stage: 'free', sure: 'stated' });
    expect(find('arboroharamiya')).toMatchObject({ stage: 'free', sure: 'inferred' });
  });

  it('applies the second check: the right numbers, the double joint’s specimen, the free ear superseded', () => {
    expect(allText('viatkogorgon-kotelnich')).toContain('PIN 2212/61');
    expect(allText('viatkogorgon-kotelnich')).not.toMatch(/2212\/6(?!1)/);
    expect(allText('lystrosaurus-embryo')).toContain('about 7.3 by 5.5 cm');
    expect(allText('lystrosaurus-embryo')).not.toContain('5.5 mm');
    expect(allText('mesenosaurus-efremovi')).toContain('an estimated minimum age of fourteen');
    expect(allText('mesenosaurus-efremovi')).not.toMatch(/17 growth lines/);
    expect(find('brasilodon').jaw.text).toContain('once called Brasilitherium');
    expect(find('brasilodon').jaw.text).toContain('UFRGS PV0760T');
    expect(find('morganucodon').what.text).toContain(
      'Morganucodon mandibular specimens were scanned',
    );
    expect(find('hadrocodium').argued?.text).toContain('contrary to our earlier interpretation');
    const ear = DISPUTES.find((dispute) => dispute.id === 'hadrocodium');
    expect(ear?.claims[0]?.text).toMatch(/^The old reading, now superseded/);
    const crown = ROWS.find((row) => row.id === 'crown-mammals');
    expect(crown?.about.text).toContain('(posterior probability (PP) = 0.91)');
  });

  it('quotes the preprints as preprints, cites Araújo’s paper with its correction, and never says synapsids won', () => {
    for (const claim of ALL_CLAIMS) {
      if (claim.sources.includes('araujo2021') || claim.sources.includes('maor2017')) {
        expect(claim.text, claim.text).toMatch(/preprint/);
      }
      expect(claim.text).not.toMatch(/rather than reptiles/i);
    }
    const warm = DISPUTES.find((dispute) => dispute.id === 'warm-blood');
    expect(warm?.claims.some((claim) => claim.sources.includes('araujo2022'))).toBe(true);
  });

  it('shows the disputes both ways, Juramaia’s age among them, and Juramaia as no find', () => {
    expect(DISPUTES.map((dispute) => dispute.id)).toEqual([
      'warm-blood',
      'hair',
      'free-ear',
      'juramaia',
      'lystrosaurus',
      'karoo-boundary',
      'gorgonopsians',
      'tetraceratops',
      'cotylorhynchus',
      'brasilodon',
      'euchambersia',
      'hadrocodium',
    ]);
    for (const dispute of DISPUTES) expect(dispute.claims.length, dispute.id).toBeGreaterThan(1);
    expect(SYNAPSID_FINDS.some((each) => each.id.includes('juramaia'))).toBe(false);
  });

  it('names the unread papers only as unread, linked by DOI, never quoted', () => {
    for (const claim of ALL_CLAIMS) {
      if (claim.text.includes('](doi:')) {
        expect(claim.text, claim.text).toMatch(/could not be read|was not read|named, not quoted/);
      }
    }
  });

  it('lists in the layer’s why every source its finds and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...ALL_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
