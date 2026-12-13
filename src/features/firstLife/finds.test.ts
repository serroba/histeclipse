import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-life.json';
import why from '../../sources/whys/firstLife.json';
import type { StoryFinds } from '../../data/storyFinds';
import { bareCitations } from '../../sources/cite';
import { SOURCES } from '../../sources/registry';
import {
  CYANOBACTERIA_CLOCKS,
  EARTH_MARKS,
  GREAT_OXIDATION,
  IMPACT_READINGS,
  LUCA_CLOCKS,
} from './context';
import { DISPUTES } from './disputes';
import { EVIDENCE } from './evidence';
import { LIFE_FINDS, type Claim, type LifeFind } from './finds';
import { SHOWN, UNREAD } from './notes';
import { TODAY } from './places';

const DATA = sites as StoryFinds;

function claimsOf(find: LifeFind): Claim[] {
  return [
    find.claim,
    find.when,
    find.what,
    find.argued,
    find.notices,
    find.unread,
    find.where,
  ].filter((claim): claim is Claim => claim !== undefined);
}

const STORY_CLAIMS: readonly Claim[] = [
  ...EVIDENCE.map((kind) => kind.defined),
  ...EARTH_MARKS.map((mark) => mark.claim),
  ...[...IMPACT_READINGS, ...LUCA_CLOCKS, ...CYANOBACTERIA_CLOCKS].map((span) => span.claim),
  GREAT_OXIDATION.claim,
  ...SHOWN,
  ...DISPUTES.flatMap((dispute) => dispute.claims),
  UNREAD,
];

const find = (id: string): LifeFind => {
  const found = LIFE_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};
const allText = (id: string): string =>
  claimsOf(find(id))
    .map((claim) => claim.text)
    .join(' ');

describe('First life’s finds’ text (#1765)', () => {
  it('names the same finds as the places file, each once, both ways, oldest first', () => {
    const ids = LIFE_FINDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(DATA.sites.map((site) => site.id));
    expect(ids).toHaveLength(24);
  });

  it('cites only sources the registry has, every claim at least one, and names no study bare', () => {
    for (const claim of [...LIFE_FINDS.flatMap(claimsOf), ...STORY_CLAIMS]) {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources) expect(SOURCES, id).toHaveProperty(id);
      expect(bareCitations(claim.text), claim.text).toEqual([]);
    }
  });

  it('gives every kind of evidence a find, and says which age it uses', () => {
    expect(new Set(LIFE_FINDS.map((each) => each.evidence))).toEqual(
      new Set(EVIDENCE.map((kind) => kind.id)),
    );
    for (const each of LIFE_FINDS) {
      const ma = DATA.sites.find((site) => site.id === each.id)?.ma;
      expect(each.when.text, each.id).toContain(`${String(ma)} Ma here`);
    }
  });

  it('places every find where it lies today, and says so on its card', () => {
    for (const each of LIFE_FINDS) expect(each.where.text, each.id).toContain(TODAY);
    expect(TODAY).toBe('Where it lies today; no plate model reaches this far back.');
  });

  it('keeps the rulings: who is disputed and how, who is not, and the withdrawn record', () => {
    expect(find('jack-hills-zircon-graphite').disputed).toBeUndefined();
    expect(allText('jack-hills-zircon-graphite')).toContain(
      'we cannot rule out an abiogenic source',
    );
    expect(find('saglek-graphite').disputed).toEqual(['age']);
    expect(find('isua-turbidite-graphite').disputed).toBeUndefined();
    expect(find('strelley-pool-stromatolites').disputed).toBeUndefined();
    expect(find('strelley-pool-sandstone-cells').disputed).toBeUndefined();
    expect(find('apex-chert-microfossils')).toMatchObject({
      evidence: 'microfossils',
      disputed: ['non-biological'],
    });
    expect(find('hooggenoeg-pillow-lava-tubes').disputed).toEqual(['younger', 'non-biological']);
    expect(find('mount-mcrae-whiff')).toMatchObject({ evidence: 'oxygen', disputed: ['younger'] });
    expect(find('roy-hill-biomarkers')).toMatchObject({ evidence: 'biomarkers', withdrawn: true });
    expect(find('tumbiana-heavy-nitrogen').evidence).toBe('oxygen');
    expect(find('pongola-sinqeni-manganese').evidence).toBe('oxygen');
  });

  it('applies the second check: hedges kept, the correction named, never “retracted”', () => {
    expect(allText('akilia-apatite-graphite')).toContain('Unless some unknown abiotic process');
    expect(find('akilia-apatite-graphite').notices?.sources).toEqual(['mojzsis1997']);
    expect(allText('akilia-apatite-graphite')).toContain('protolith age or granulite-facies');
    expect(allText('saglek-graphite')).toContain('not for its carbon');
    expect(allText('hooggenoeg-pillow-lava-tubes')).toContain('3.342 ± 0.068');
    expect(allText('hooggenoeg-pillow-lava-tubes')).toContain('2.819 ± 0.2 Ga');
    expect(allText('hooggenoeg-pillow-lava-tubes')).toContain('between 3.47 and 3.46 Ga');
    expect(allText('nuvvuagittuq-pectinate-filaments')).toContain('same kind of structure');
    expect(allText('roy-hill-biomarkers')).toContain('2.63-Gyr-old');
    expect(allText('tumbiana-heavy-nitrogen')).toContain('second-hand');
    expect(allText('apex-chert-microfossils')).toContain('[Schopf 2024](schopf2024)');
    for (const claim of [...LIFE_FINDS.flatMap(claimsOf), ...STORY_CLAIMS]) {
      expect(claim.text.replaceAll('not formally retracted', ''), claim.text).not.toMatch(
        /retract/u,
      );
    }
  });

  it('names the unread only by DOI, never quoting them; Weiss from its abstract alone', () => {
    expect(UNREAD.text).toContain('doi:10.1098/rstb.2006.1896');
    const weiss = DISPUTES.flatMap((dispute) => dispute.claims).filter((claim) =>
      claim.sources.includes('weiss2016'),
    );
    for (const claim of weiss)
      expect(claim.text).toContain('([Weiss et al. 2016](weiss2016), Abstract)');
  });

  it('lists in the layer’s why every source its finds and notes cite', () => {
    const cited = new Set([
      ...LIFE_FINDS.flatMap(claimsOf).flatMap((claim) => claim.sources),
      ...STORY_CLAIMS.flatMap((claim) => claim.sources),
      'pbdb',
      'openStreetMap',
    ]);
    for (const id of cited) expect(why.sources, id).toContain(id);
    for (const id of why.sources) expect(SOURCES, id).toHaveProperty(id);
  });
});
