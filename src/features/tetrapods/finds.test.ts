import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import why from '../../sources/whys/tetrapods.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { TETRAPOD_FINDS, type Claim } from './finds';
import { DISPUTES, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const DATA = sites as StoryFinds;

function claimsOf(find: (typeof TETRAPOD_FINDS)[number]): Claim[] {
  return [find.limbs, find.when, find.what, find.size, find.argued, find.unread, find.where].filter(
    (claim): claim is Claim => claim !== undefined,
  );
}

const STORY_CLAIMS: readonly Claim[] = [
  ...STAGES.map((stage) => stage.defined),
  ...ROWS.map((row) => row.about),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
];

describe('the four-limbed animals’ finds’ text (#1728)', () => {
  it('names the same finds as the places file, each once, both ways', () => {
    const ids = TETRAPOD_FINDS.map((find) => find.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(DATA.sites.map((site) => site.id).sort());
  });

  it('cites only sources the registry has, and every claim at least one; what could not be read none', () => {
    for (const claim of [...TETRAPOD_FINDS.flatMap(claimsOf), ...STORY_CLAIMS]) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
    expect(UNREAD.sources).toEqual([]);
  });

  it('gives every find a stage the key has, and every stage a find', () => {
    expect(new Set(TETRAPOD_FINDS.map((find) => find.stage))).toEqual(
      new Set(STAGES.map((stage) => stage.id)),
    );
  });

  it('puts every find on a row the tree has', () => {
    const rows = new Set<string>(ROWS.map((row) => row.id));
    for (const find of TETRAPOD_FINDS) expect(rows.has(find.row), find.id).toBe(true);
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const find of TETRAPOD_FINDS) {
      const ma = DATA.sites.find((site) => site.id === find.id)?.ma;
      expect(find.when.text, find.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('keeps the decisions: Perittodus only probably five-digit, Ujazd a fish’s tracks, Hylonomus last', () => {
    const perittodus = TETRAPOD_FINDS.find((find) => find.id === 'perittodus');
    expect(perittodus).toMatchObject({ stage: 'five-digits', probable: true });
    expect(TETRAPOD_FINDS.filter((find) => find.probable === true)).toHaveLength(1);
    expect(TETRAPOD_FINDS.find((find) => find.id === 'ujazd-trackway')).toMatchObject({
      stage: 'tracks',
      row: 'lungfishes',
    });
    expect(TETRAPOD_FINDS.find((find) => find.id === 'blue-beach')?.stage).toBe('digits-unknown');
    expect(TETRAPOD_FINDS.find((find) => find.id === 'crassigyrinus')?.stage).toBe('not-preserved');
    const youngest = [...DATA.sites].sort((a, b) => a.ma - b.ma)[0];
    expect(youngest?.id).toBe('hylonomus');
    for (const id of ['ichthyostega', 'zachelmie', 'hylonomus', 'eusthenopteron']) {
      expect(TETRAPOD_FINDS.find((find) => find.id === id)?.unread, id).toBeDefined();
    }
  });

  it('leaves out the finds whose papers could not be read', () => {
    const ids = new Set(TETRAPOD_FINDS.map((find) => find.id));
    for (const id of ['gogonasus', 'elpistostege', 'whatcheeria', 'lethiscus']) {
      expect(ids.has(id), id).toBe(false);
    }
  });

  it('lists in the layer’s why every source its finds and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...TETRAPOD_FINDS.flatMap(claimsOf).flatMap((claim) => claim.sources),
      ...STORY_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
