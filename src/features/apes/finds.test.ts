import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/apes.json';
import why from '../../sources/whys/apes.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { APE_FINDS, type ApeFind, type Claim } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { WALKS } from './walks';

const DATA = sites as StoryFinds;

function claimsOf(find: ApeFind): Claim[] {
  return [find.walked, find.argued, find.who, find.when, find.what, find.unread, find.where].filter(
    (claim): claim is Claim => claim !== undefined,
  );
}

const STORY_CLAIMS: readonly Claim[] = [
  ...WALKS.map((walk) => walk.defined),
  ...ROWS.map((row) => row.about),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const ALL_CLAIMS: readonly Claim[] = [...APE_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];
const ALL_TEXT = ALL_CLAIMS.map((claim) => claim.text).join(' ');

const find = (id: string): ApeFind => {
  const each = APE_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('the apes before Homo’s finds’ text (#1786)', () => {
  it('names the same 16 finds as the places file, each once, the file oldest first', () => {
    const ids = APE_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(DATA.sites.map((site) => site.id).sort());
    expect(ids).toHaveLength(16);
    const ages = DATA.sites.map((site) => site.ma);
    expect(ages).toEqual([...ages].sort((a, b) => b - a));
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of APE_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma ?? -1;
      expect(each.when.text, each.id).toMatch(
        new RegExp(`\\b${String(ma).replace('.', '\\.')}(\\.0)? Ma here`),
      );
    }
  });

  it('keeps the key as ruled: Orrorin and A. africanus argued, each argued card with both readings', () => {
    const argued = APE_FINDS.filter((each) => each.walk === 'argued').map((each) => each.id);
    expect(argued).toEqual(
      expect.arrayContaining(['orrorin-bar-1002', 'stw-431', 'sts-14', 'taung-child', 'laetoli-a']),
    );
    for (const id of argued) expect(find(id).argued, id).toBeDefined();
    expect(find('laetoli-g').walk).toBe('ground');
    expect(find('ardi-aramis').walk).toBe('climbing');
    expect(find('danuvius-hammerschmiede').row).toBe('outside');
    expect(new Set(APE_FINDS.map((each) => each.walk))).toEqual(
      new Set(WALKS.map((walk) => walk.id)),
    );
  });

  it('says when the studies on a side share authors', () => {
    expect(allText('tm266-femur-ulnae')).toContain('one research group');
    expect(allText('tm266-femur-ulnae')).toContain('two teams');
    expect(allText('little-foot')).toContain('R. J. Clarke');
    expect(allText('little-foot')).toContain('[Thackeray 2024](thackeray2024)');
    expect(allText('laetoli-a')).toContain('One team only');
  });

  it('applies the second check’s fixes to quotes, hedges and pages', () => {
    expect(allText('orrorin-bar-1002')).toContain('limited comparative sample');
    expect(allText('orrorin-bar-1002')).toContain('although less so');
    expect(allText('tm266-femur-ulnae')).toContain('PDF p. 4');
    expect(allText('ardi-aramis')).toContain('pp. 337–338');
    expect(ALL_TEXT).toContain('If either species of Ardipithecus');
    expect(ALL_TEXT).toContain('Gona');
    expect(allText('taung-child')).toContain('2.96–3.03 Ma');
    expect(allText('taung-child')).toContain('2.4 Ma');
    expect(allText('burtele-foot')).toContain('currently indeterminate');
    expect(allText('burtele-foot')).toContain('late-surviving species of Ardipithecus');
  });

  it('quotes nothing from papers read only on unrelated hosts or not in full', () => {
    expect(ALL_TEXT).not.toContain('unfounded on morphological grounds');
    expect(ALL_TEXT).not.toContain('Mudslide and/or animal attack');
    expect(ALL_TEXT).not.toContain('not consistent or obligate bipeds');
    expect(ALL_TEXT).not.toContain('locomotor grasping was a functionally significant');
    for (const doi of ['doi:10.1038/s41586-020-2736-4', 'doi:10.1126/science.1175802']) {
      expect(ALL_TEXT).toContain(doi);
    }
  });

  it('names what is held and left out, under what could not be read', () => {
    for (const named of [
      'Ardipithecus kadabba',
      'Kanapoi',
      'Australopithecus garhi',
      'KNM-WT 17000',
      'KT 12/H1',
    ]) {
      expect(UNREAD.text).toContain(named);
    }
  });

  it('shows the disputes both ways', () => {
    expect(DISPUTES.map((dispute) => dispute.id)).toEqual([
      'sahelanthropus',
      'our-line',
      'species',
      'climbing',
      'sterkfontein',
      'why',
    ]);
    for (const each of DISPUTES) expect(each.claims.length, each.id).toBeGreaterThan(1);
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
