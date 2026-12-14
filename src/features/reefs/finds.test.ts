import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/reefs.json';
import why from '../../sources/whys/reefs.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { BUILDERS } from './builders';
import { CRISES, NO_CRISIS } from './crises';
import { DISPUTES } from './disputes';
import { REEF_FINDS, type Claim, type ReefFind } from './finds';
import { SHOWN, UNREAD } from './notes';

const DATA = sites as StoryFinds;

function claimsOf(find: ReefFind): Claim[] {
  return [
    find.built,
    find.when,
    find.what,
    find.argued,
    find.notices,
    find.unread,
    find.where,
  ].filter((claim): claim is Claim => claim !== undefined);
}

const STORY_CLAIMS: readonly Claim[] = [
  ...BUILDERS.map((group) => group.defined),
  ...CRISES.map((crisis) => crisis.claim),
  ...NO_CRISIS.map((each) => each.claim),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const ALL_CLAIMS: readonly Claim[] = [...REEF_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];
const ALL_TEXT = ALL_CLAIMS.map((claim) => claim.text).join(' ');

const find = (id: string): ReefFind => {
  const each = REEF_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('the reef builders’ finds’ text (#1770)', () => {
  it('names the same finds as the places file, each once, both ways, oldest first', () => {
    const ids = REEF_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(30);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every builder group of the key at least one find', () => {
    expect(new Set(REEF_FINDS.map((each) => each.builders))).toEqual(
      new Set(BUILDERS.map((group) => group.id)),
    );
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of REEF_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toMatch(
        new RegExp(`\\b${String(ma).replace('.', '\\.')} Ma`),
      );
    }
  });

  it('keeps the rulings on the builders: the Great Bank microbial, Le Perthus coral, the Capitan argued', () => {
    expect(find('gbg-reef').builders).toBe('microbes');
    expect(find('le-perthus-patch-reef').builders).toBe('scleractinians');
    expect(find('hogklint-patch-reefs').builders).toBe('sponges');
    expect(find('bianping-coral-reef').builders).toBe('palaeozoic-corals');
    expect(find('capitan-reef')).toMatchObject({ builders: 'others', disputed: true });
    expect(find('saiwan-rudist-biostromes').builders).toBe('others');
    expect(allText('hogklint-patch-reefs')).toContain('halysitid');
  });

  it('applies the second check: no 388 Ma, no 20 m colonies, Saiwan at 20°39′ N, Silesia only the West Tethys’s oldest', () => {
    expect(ALL_TEXT).not.toMatch(/388 Ma/);
    expect(allText('murdjadjo-fringing-reef')).not.toMatch(/20 m/);
    expect(allText('saiwan-rudist-biostromes')).toContain('20°39′');
    expect(allText('silesia-anisian-bioherms')).toContain(
      'so far the oldest in situ found Mesozoic buildups in the West Tethyan domain',
    );
    expect(ALL_TEXT).toContain(
      'Admittedly, these tests are quite conjectural but they simultaneously suggest that global warming was the major trigger in ancient reef crises, augmented but not caused by OA',
    );
    expect(ALL_TEXT).toContain('the only well-substantiated case');
  });

  it('shows the disputes both ways', () => {
    expect(DISPUTES.map((dispute) => dispute.id)).toEqual([
      'stromatoporoids',
      'rudists',
      'causes',
      'scleractinian-origins',
      'recovery',
      'gaps',
      'ordovician-burst',
      'late-devonian',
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
