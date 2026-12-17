import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import why from '../../sources/whys/seaReturns.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { SEA_FINDS, type Claim, type SeaFind } from './finds';
import { DISPUTES, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const DATA = sites as StoryFinds;

function claimsOf(find: SeaFind): Claim[] {
  return [find.sea, find.when, find.what, find.size, find.argued, find.unread, find.where].filter(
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

const find = (id: string): SeaFind | undefined => SEA_FINDS.find((each) => each.id === id);

describe('Back to the water’s finds’ text (#1753)', () => {
  it('names the same finds as the places file, each once, both ways', () => {
    const ids = SEA_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(DATA.sites.map((site) => site.id).sort());
    expect(ids).toHaveLength(46);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of [...SEA_FINDS.flatMap(claimsOf), ...STORY_CLAIMS]) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every find a stage the key has, and every stage a find', () => {
    expect(new Set(SEA_FINDS.map((each) => each.stage))).toEqual(
      new Set(STAGES.map((stage) => stage.id)),
    );
  });

  it('puts every find on a return the figure has, and every return has a find', () => {
    const rows = new Set<string>(ROWS.map((row) => row.id));
    for (const each of SEA_FINDS) expect(rows.has(each.row), each.id).toBe(true);
    for (const row of ROWS.filter((each) => each.parent !== undefined)) {
      expect(
        SEA_FINDS.some((each) => each.row === row.id),
        row.id,
      ).toBe(true);
    }
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of SEA_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('gives born at sea only to an embryo or foetus in a fully marine animal, and no whale', () => {
    const born = SEA_FINDS.filter((each) => each.stage === 'born-at-sea').map((each) => each.id);
    expect(born.sort()).toEqual([
      'chaohusaurus',
      'dinocephalosaurus',
      'ichthyosaurus-doniford',
      'mixosaurus',
      'polycotylus',
      'shonisaurus',
    ]);
    for (const id of ['maiacetus', 'dorudon', 'basilosaurus', 'marmierfjellet']) {
      expect(find(id)?.stage, id).not.toBe('born-at-sea');
    }
  });

  it('keeps the decisions: the sea turtles on the shore, inferred; Cartorhynchus cautious; Aegicetus cautious; Puijila a lake’s', () => {
    for (const id of ['archelon', 'leviathanochelys']) {
      expect(find(id), id).toMatchObject({ stage: 'shore', inferred: true });
      expect(find(id)?.sea.sources, id).toContain('motani2009');
    }
    expect(find('cartorhynchus')).toMatchObject({ stage: 'shore', inferred: true });
    expect(find('aegicetus')?.stage).toBe('shore');
    expect(find('basilosaurus')?.stage).toBe('sea');
    expect(find('pakicetus')?.stage).toBe('land');
    expect(find('parahesperornis')?.stage).toBe('both');
    expect(find('puijila')?.sea.text).toContain('lacustrine');
    expect(find('plesiosaur-mh7')?.animal).not.toContain('Seeleyosaurus');
    for (const id of ['atopodentatus', 'lariosaurus']) expect(find(id)?.stage, id).toBe('unknown');
  });

  it('marks as inferred the stages read from the tree or the bones', () => {
    for (const id of ['mystacodon', 'llanocetus', 'fucaia', 'olympicetus', 'thalassocnus']) {
      expect(find(id)?.inferred, id).toBe(true);
      expect(find(id)?.sea.text, id).toMatch(/^Inferred/);
    }
  });

  it('names the retracted paper only as retracted, and the Kraken as an abstract', () => {
    const baleen = DISPUTES.find((dispute) => dispute.id === 'baleen');
    const peredo = baleen?.claims.find((claim) => claim.text.includes('Peredo'));
    expect(peredo?.text).toContain('retracted');
    expect(peredo?.sources).toEqual(['peredo2025']);
    const kraken = DISPUTES.find((dispute) => dispute.id === 'kraken');
    expect(kraken?.claims).toHaveLength(1);
    expect(kraken?.claims[0]?.text).toContain('conference abstract');
  });

  it('lists in the layer’s why every source its finds and notes cite, and the places’ own', () => {
    const cited = new Set([
      ...SEA_FINDS.flatMap(claimsOf).flatMap((claim) => claim.sources),
      ...STORY_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'gplates',
      'paleodem',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
