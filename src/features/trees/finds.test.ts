import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/trees.json';
import why from '../../sources/whys/trees.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { ABOUT_BRANCHES, BRANCHES, UNREAD } from './branches';
import { KINDS, TREE_FINDS, type Claim } from './finds';

const DATA = sites as StoryFinds;

function claimsOf(find: (typeof TREE_FINDS)[number]): Claim[] {
  return [find.when, find.what, find.size, find.argued, find.where].filter(
    (claim): claim is Claim => claim !== undefined,
  );
}

const BRANCH_CLAIMS = [...BRANCHES.map((branch) => branch.how), ...ABOUT_BRANCHES];

describe('the trees’ finds’ text (#1602)', () => {
  it('names the same finds as the places file, each once, both ways', () => {
    const ids = TREE_FINDS.map((find) => find.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(DATA.sites.map((site) => site.id).sort());
  });

  it('cites only sources the registry has, and every claim at least one; what could not be read none', () => {
    for (const claim of [...TREE_FINDS.flatMap(claimsOf), ...BRANCH_CLAIMS]) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
    expect(UNREAD.sources).toEqual([]);
  });

  it('gives every find a kind the list has, and every kind a find', () => {
    expect(new Set(TREE_FINDS.map((find) => find.kind))).toEqual(new Set(Object.keys(KINDS)));
  });

  it('puts every find on a branch the tree names, or on many', () => {
    const named = new Set<string>([...BRANCHES.map((branch) => branch.id), 'many']);
    for (const find of TREE_FINDS) expect(named.has(find.branch), find.id).toBe(true);
  });

  it('keeps the living Wollemi pine at today', () => {
    expect(DATA.sites.find((site) => site.id === 'wollemi')?.ma).toBe(0);
  });

  it('lists in the layer’s why every source its finds and branches cite, and the places’ own', () => {
    const cited = new Set([
      ...TREE_FINDS.flatMap(claimsOf).flatMap((claim) => claim.sources),
      ...BRANCH_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
      'xinhangWikidata',
      'sydneyWikidata',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
