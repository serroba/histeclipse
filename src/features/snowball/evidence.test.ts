import { describe, expect, it } from 'vitest';

import { SOURCES } from '../../sources/registry';
import { AGAINST_ICE, evidenceClaims, evidenceFacts, FOR_ICE, studies } from './evidence';

describe('hard snowball or not: the evidence each way', () => {
  it('counts the studies each way from the claims themselves', () => {
    expect(studies(FOR_ICE)).toBe(6);
    const [summary] = evidenceFacts('hard');
    expect(summary).toEqual([
      'Frozen over?',
      'Argued: 6 studies read the rocks as ice over the whole sea, 4 as open water somewhere, and one takes both.',
    ]);
  });

  it('sets for, against, both, the ice drawn and life side by side', () => {
    expect(evidenceFacts('hard').map(([label]) => label)).toEqual([
      'Frozen over?',
      'For',
      'Against',
      'Both',
      'Drawn',
      'Life',
    ]);
  });

  it('says whose view the chosen ice is, and what is said against it', () => {
    const drawn = (model: 'hard' | 'jormungand' | 'slush') =>
      evidenceFacts(model).find(([label]) => label === 'Drawn')?.[1];
    expect(drawn('hard')).toContain('[Hoffman et al.](hoffman2017) favour');
    expect(drawn('jormungand')).toContain('[Abbot et al.](abbot2011)');
    expect(drawn('slush')).toContain('a tall order');
    expect(evidenceClaims('slush').flatMap((claim) => claim.sources)).toContain('hyde2000');
  });

  it('rests every claim on a source in the registry', () => {
    for (const claim of [...FOR_ICE, ...AGAINST_ICE, ...evidenceClaims('jormungand')]) {
      for (const id of claim.sources) expect(SOURCES[id].url).toMatch(/^https:\/\/doi\.org\//);
    }
  });
});
