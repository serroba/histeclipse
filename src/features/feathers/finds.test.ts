import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/feathers.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { FEATHER_FINDS, ORIGINS, STAGES, type Claim, type FeatherGroup } from './finds';

const DATA = sites as StoryFinds;

function claimsOf(find: (typeof FEATHER_FINDS)[number]): Claim[] {
  return [
    find.when,
    find.feathers,
    find.colour,
    find.argued,
    find.placed,
    find.ethics,
    find.context,
    find.collection,
  ].filter((claim): claim is Claim => claim !== undefined);
}

describe('the feathered finds’ text', () => {
  it('names the same finds as the places file, each once, both ways', () => {
    const ids = FEATHER_FINDS.map((find) => find.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(DATA.sites.map((site) => site.id).sort());
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    const claims = [...FEATHER_FINDS.flatMap(claimsOf), ...ORIGINS];
    for (const claim of claims) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('says what each find’s feathers are, on a stage it has a label for', () => {
    for (const find of FEATHER_FINDS) {
      expect(find.feathers.text, find.id).not.toBe('');
      expect(STAGES[find.stage], find.id).toBeDefined();
    }
  });

  it('puts every find in one of its four groups, and each group has a find', () => {
    const groups: readonly FeatherGroup[] = ['pterosaur', 'ornithischian', 'theropod', 'avialan'];
    expect(new Set(FEATHER_FINDS.map((find) => find.group))).toEqual(new Set(groups));
  });

  it('gives the amber its ethics note, and no other find one', () => {
    const noted = FEATHER_FINDS.filter((find) => find.ethics !== undefined).map((find) => find.id);
    expect(noted).toEqual(['amber-wings']);
    expect(FEATHER_FINDS.find((find) => find.id === 'amber-wings')?.ethics?.text).toContain(
      'Myanmar',
    );
  });

  it('finds Shuvuuia, Citipati and Nomingia in the Gobi', () => {
    const gobi = FEATHER_FINDS.filter((find) => find.gobi === true).map((find) => find.id);
    expect(gobi).toEqual(['shuvuuia', 'citipati', 'nomingia']);
  });
});
