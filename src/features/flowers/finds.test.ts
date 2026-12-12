import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flowers.json';
import why from '../../sources/whys/flowers.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { BEGINNINGS, FLOWER_FINDS, KINDS, type Claim } from './finds';
import { STORY_NOTES } from './notes';

const DATA = sites as StoryFinds;

function claimsOf(find: (typeof FLOWER_FINDS)[number]): Claim[] {
  return [find.when, find.what, find.argued, find.where, find.ethics].filter(
    (claim): claim is Claim => claim !== undefined,
  );
}

describe('the flowering plants’ finds’ text (#1599)', () => {
  it('names the same finds as the places file, each once, both ways', () => {
    const ids = FLOWER_FINDS.map((find) => find.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(DATA.sites.map((site) => site.id).sort());
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of [...FLOWER_FINDS.flatMap(claimsOf), ...BEGINNINGS]) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every find a kind the key has, and every kind a find', () => {
    expect(new Set(FLOWER_FINDS.map((find) => find.kind))).toEqual(new Set(Object.keys(KINDS)));
  });

  it('gives the two Kachin finds their ethics note, and no other find one', () => {
    const noted = FLOWER_FINDS.filter((find) => find.ethics !== undefined).map((find) => find.id);
    expect(noted.sort()).toEqual(['angimordella', 'kateretid-nymphaeales']);
  });

  it('cites only sources the registry has in its notes, every note but the unread one at least one', () => {
    for (const note of STORY_NOTES) {
      for (const claim of note.claims) {
        if (note.id !== 'unread') expect(claim.sources.length, claim.text).toBeGreaterThan(0);
        for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
      }
    }
    const unread = STORY_NOTES.find((note) => note.id === 'unread');
    expect(unread?.claims.flatMap((claim) => claim.sources)).toEqual([]);
  });

  it('lists in the layer’s why every source its finds, beginnings and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...FLOWER_FINDS.flatMap(claimsOf).flatMap((claim) => claim.sources),
      ...BEGINNINGS.flatMap((claim) => claim.sources),
      ...STORY_NOTES.flatMap((note) => note.claims.flatMap((claim) => claim.sources)),
      'pbdb',
      'gplates',
      'paleodem',
      'kingsclereWikidata',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
