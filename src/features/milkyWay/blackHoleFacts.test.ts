import { describe, expect, it } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import { blackHoleFacts, briefDistance, briefMass } from './blackHoleFacts';
import { STELLAR_BLACK_HOLES } from './galaxyBlackHoles';
import { blackHolePassages } from './passages';

const holes = data.holes as readonly BlackHole[];

function hole(key: string): BlackHole {
  const found = holes.find((each) => each.key === key);
  if (found === undefined) throw new Error(key);
  return found;
}
const said = (key: string) => Object.fromEntries(blackHoleFacts(hole(key)).facts);

describe('what is said of a black hole', () => {
  it('gives the nearest one its mass, distance and orbit with how sure they are', () => {
    const facts = said('gaia-bh27');
    expect(facts['How heavy']).toBe('About 8.9 (8.6 to 9.1) times the Sun’s mass.');
    expect(facts['How far']).toBe('About 422 (418 to 426) light-years from the Sun.');
    expect(facts['What']).toContain('A white dwarf');
    expect(facts['What']).toContain('goes round it every 16 years.');
  });

  it('says a limit as a limit and a range as a range', () => {
    expect(said('hd130298')['How heavy']).toBe('At least 7.7 times the Sun’s mass.');
    expect(said('bw-circini')['How heavy']).toBe('At most 7 times the Sun’s mass.');
    expect(said('gro-j0422')['How heavy']).toBe('2 to 15 times the Sun’s mass.');
    expect(briefMass(hole('hd130298'))).toBe('≥ 7.7 Suns');
    expect(briefMass(hole('bw-circini'))).toBe('≤ 7 Suns');
    expect(briefMass(hole('gro-j0422'))).toBe('2–15 Suns');
    expect(briefDistance(hole('gaia-bh27'))).toBe('422 light-years');
  });

  it('tells a short orbit in hours, and gives one alone in space no orbit', () => {
    expect(said('xte-j1118')['What']).toContain('every 4 hours');
    expect(said('izanamisia')['What']).not.toContain('goes round it every');
  });

  it('gives both sides where teams disagree, and the other name where names clash', () => {
    expect(blackHoleFacts(hole('gaia-bh28')).note).toContain('disagree');
    expect(blackHoleFacts(hole('gaia-bh29')).note).toContain('85 to 89%');
    expect(said('gaia-bh38')['Also called']).toContain('Gaia BH27');
  });

  it('links each to the papers it rests on', () => {
    for (const each of holes) {
      const { links } = blackHoleFacts(each);
      expect(links).toHaveLength(each.sources.length);
      expect(links.every(({ href }) => href.startsWith('https://doi.org/'))).toBe(true);
    }
  });

  it('is found by search, its link going to it', () => {
    const passages = blackHolePassages(holes);
    expect(passages).toHaveLength(81);
    const found = passages.find(({ id }) => id === 'blackhole:gaia-bh28');
    expect(found?.anchors[0]?.view).toContain('galactic=gaia-bh28');
    // Read as plain words, without the citations' markup.
    expect(found?.text).not.toContain('](');
  });

  it('places the three with cards of their own where the file has them', () => {
    for (const { key, kpc, ra, dec } of STELLAR_BLACK_HOLES) {
      expect(hole(key).kpc.best).toBe(kpc);
      expect(hole(key).ra).toBeCloseTo(ra, 3);
      expect(hole(key).dec).toBeCloseTo(dec, 3);
    }
  });
});
