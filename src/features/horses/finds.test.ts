import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/horses.json';
import why from '../../sources/whys/horses.json';
import type { StoryFinds } from '../../data/storyFinds';
import { SOURCES } from '../../sources/registry';
import { DISPUTES } from './disputes';
import { HORSE_FINDS, type Claim, type HorseFind } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

const DATA = sites as StoryFinds;

function claimsOf(find: HorseFind): Claim[] {
  return [
    find.stageSaid,
    find.when,
    find.what,
    find.size,
    find.argued,
    find.unread,
    find.where,
  ].filter((claim): claim is Claim => claim !== undefined);
}

const STORY_CLAIMS: readonly Claim[] = [
  ...STAGES.map((stage) => stage.defined),
  ...ROWS.map((row) => row.about),
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const ALL_CLAIMS: readonly Claim[] = [...HORSE_FINDS.flatMap(claimsOf), ...STORY_CLAIMS];
const ALL_TEXT = [
  ...ALL_CLAIMS.map((claim) => claim.text),
  ...HORSE_FINDS.flatMap((each) => [each.name, each.animal]),
  ...ROWS.map((row) => row.name),
  ...STAGES.map((stage) => stage.name),
].join(' ');

const find = (id: string): HorseFind => {
  const each = HORSE_FINDS.find((candidate) => candidate.id === id);
  if (each === undefined) throw new Error(`no ${id}`);
  return each;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('the horses’ finds’ text (#1772)', () => {
  it('names the same 25 finds as the places file, each once, oldest first', () => {
    const ids = HORSE_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(25);
  });

  it('cites only sources the registry has, and every claim at least one', () => {
    for (const claim of ALL_CLAIMS) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
    }
  });

  it('gives every stage of the key at least one find', () => {
    expect(new Set(HORSE_FINDS.map((each) => each.stage))).toEqual(
      new Set(STAGES.map((stage) => stage.id)),
    );
  });

  it('says which age it uses: every find’s “when” names its number of millions of years', () => {
    for (const each of HORSE_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toMatch(
        new RegExp(`\\b${String(ma).replace('.', '\\.')} Ma`),
      );
    }
  });

  it('keeps the rulings on the key: stage 3 is the equines, not grazers; the argued stages dashed', () => {
    expect(STAGES.find((stage) => stage.id === 3)?.name).toBe(
      '3. Three toes, high-crowned (equines)',
    );
    expect(ALL_TEXT).not.toMatch(/grazers\)/);
    expect(ALL_TEXT).not.toContain('mostly off the ground');
    expect(find('pliohippus-pernix-ashfall')).toMatchObject({ stage: 4, standing: 'stage' });
    expect(find('dinohippus-mexicanus-rancho-el-ocote')).toMatchObject({
      stage: 4,
      standing: 'stage',
    });
    expect(find('botai-przewalski-horses')).toMatchObject({ stage: 5, standing: 'stage' });
    expect(find('eurohippus-messel-fetus').stageSaid.text).toContain('stages 1 and 2 both');
  });

  it('keeps the rulings on the ladder: Marsh and Matthew, never “Simpson’s ladder”', () => {
    expect(ALL_TEXT).not.toMatch(/Simpson’s (ladder|scheme was vertical)/);
    expect(ALL_TEXT).toContain('Marsh’s time');
    expect(ALL_TEXT).not.toContain('Horses began in North America');
    expect(ALL_TEXT).not.toContain('Spanish ships');
    expect(ALL_TEXT).not.toContain('Great Plains by about 22');
    expect(allText('epihippus-rancho-mission-viejo')).toContain('summarising MacFadden 1998');
  });

  it('applies the second check’s fixes to the numbers and hedges', () => {
    expect(allText('sifrhippus-sandrae-petm')).toContain('at least 30%');
    expect(allText('sifrhippus-sandrae-petm')).toContain(
      'Assuming pre- and post-PETM environmental conditions were equal',
    );
    expect(allText('epihippus-rancho-mission-viejo')).not.toContain('Table 5');
    expect(allText('ashfall-fossil-beds')).toContain('11.86 ± 0.13 Ma');
    expect(allText('ashfall-fossil-beds')).toContain('All five species probably consumed');
    expect(allText('equus-simplicidens-hagerman')).toContain('About 3.2–3.3 Ma');
    expect(allText('klondike-sedadna')).toContain('concerning');
    expect(allText('klondike-sedadna')).toContain('21 samples');
    expect(allText('stevens-village-sedadna')).toContain('16S');
    expect(allText('haringtonhippus-stilt-legged')).toContain('uncalibrated radiocarbon');
    expect(allText('haringtonhippus-stilt-legged')).toContain('Barrón-Ortiz');
    expect(allText('botai-przewalski-horses')).toContain('at face value');
    expect(allText('botai-przewalski-horses')).toContain('unreviewed preprint');
    expect(allText('plains-horses-17th-century')).toContain('one possible implication');
    expect(allText('plains-horses-17th-century')).toContain('Lakota, Pawnee and Comanche');
    expect(allText('equus-datum-montopoli')).toContain('Second-hand');
    expect(allText('equus-datum-montopoli')).toContain('not the same layer');
    expect(allText('dinohippus-mexicanus-rancho-el-ocote')).not.toMatch(/MPGJ 1[69]82/);
    expect(allText('hippotherium-primigenium-howenegg')).toContain('are believed to have been');
    expect(allText('propalaeotherium-hassiacum-messel')).toContain('is not settled');
    expect(allText('eurohippus-messel-fetus')).not.toContain('grape');
  });

  it('shows the disputes both ways, a ladder or a bush first', () => {
    expect(DISPUTES.map((dispute) => dispute.id)).toEqual([
      'ladder',
      'first-horse',
      'crowns',
      'side-toes',
      'five-digits',
      'what-is-equus',
      'extinction',
      'botai',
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
