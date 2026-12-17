import { describe, expect, it } from 'vitest';

import why from '../../sources/whys/feathers.json';
import { SOURCES } from '../../sources/registry';
import { FEATHER_FINDS, ORIGINS } from './finds';
import { STORY_NOTES } from './notes';

describe('the feathered animals’ notes (#1575)', () => {
  it('cites only sources the registry has, every note but the unread one at least one', () => {
    for (const note of STORY_NOTES) {
      for (const claim of note.claims) {
        if (note.id !== 'unread') expect(claim.sources.length, claim.text).toBeGreaterThan(0);
        for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
      }
    }
    const unread = STORY_NOTES.find((note) => note.id === 'unread');
    expect(unread?.claims.flatMap((claim) => claim.sources)).toEqual([]);
  });

  it('lists in the layer’s why every source its notes, origins and finds cite ([Lindgren et al. 2015](lindgren2015) among them)', () => {
    const cited = new Set([
      ...STORY_NOTES.flatMap((note) => note.claims.flatMap((claim) => claim.sources)),
      ...ORIGINS.flatMap((claim) => claim.sources),
      ...FEATHER_FINDS.flatMap((find) =>
        [
          find.when,
          find.feathers,
          find.colour,
          find.argued,
          find.placed,
          find.ethics,
          find.context,
          find.collection,
        ].flatMap((claim) => claim?.sources ?? []),
      ),
    ]);
    expect(cited).toContain('lindgren2015');
    for (const id of cited) expect(why.sources, id).toContain(id);
  });
});
