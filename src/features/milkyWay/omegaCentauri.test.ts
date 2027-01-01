import { describe, expect, it } from 'vitest';

import { horizonKm } from '../../astro/blackHoleOrbits';
import { BLACK_HOLE_COUNT, blackHoleName, placedBlackHole } from '../../astro/blackHoleNames';
import { galacticName } from '../../astro/milkyWay';
import { citedIds } from '../../sources/cite';
import { WHYS } from '../../sources/content';
import { SOURCES } from '../../sources/registry';
import { CENTRAL_BLACK_HOLES } from './centralBlackHoles';
import { NEIGHBOURS } from './neighbours';
import { OMEGA_CENTAURI_FACTS } from './omegaCentauri';
import { centralBlackHolePassages, omegaCentauriPassage } from './passages';

const EARTH_KM = 12_742;
const AU_KM = 149_597_870.7;
const facts = new Map(OMEGA_CENTAURI_FACTS);

describe('the black hole teams do not agree on, in Omega Centauri', () => {
  it('can be gone to by its link, and is not counted among those weighed', () => {
    expect(galacticName('omega-centauri')).toBe('Omega Centauri');
    expect(placedBlackHole('gaia-bh1')).toBe('Gaia BH1');
    expect(blackHoleName('omega-centauri')).toBeUndefined();
    expect(BLACK_HOLE_COUNT).toBe(81);
  });

  it('gives each figure its paper, for and against', () => {
    const figures = [...facts].filter(([label]) => /\d Suns$|^None needed$/.test(label));
    expect(figures).toHaveLength(9);
    for (const [label, words] of figures) expect(citedIds(words), label).not.toEqual([]);
    expect(facts.get('At most 6,000 Suns')).toContain('banaresHernandez2025OmegaCen');
    expect(facts.get('At least 8,200 Suns')).toContain('haberle2024OmegaCen');
  });

  it('works its width out from its mass, as its story says', () => {
    expect(2 * horizonKm(8200)).toBeCloseTo(48_000, -3);
    expect((2 * horizonKm(47_000)) / 10_000).toBeCloseTo(28, 0);
    expect((2 * horizonKm(8200)) / EARTH_KM).toBeCloseTo(4, 0);
    expect((2 * horizonKm(47_000)) / EARTH_KM).toBeCloseTo(22, 0);
    expect(facts.get('How wide')).toContain('48,000 km');
  });
});

describe('the black holes at nearby galaxies’ centres', () => {
  it('belong to galaxies the map has', () => {
    const ids = NEIGHBOURS.map(({ id }) => id);
    for (const id of Object.keys(CENTRAL_BLACK_HOLES)) expect(ids).toContain(id);
  });

  it('says how wide M87’s is for its lightest and heaviest mass', () => {
    const across = (suns: number) => Math.round((2 * horizonKm(suns)) / AU_KM);
    const size = CENTRAL_BLACK_HOLES['m87']?.size;
    expect(size).toContain(`${String(across(3.5e9))} times`);
    expect(size).toContain(`${String(across(8.7e9))} times`);
  });
});

describe('their passages for search', () => {
  const passages = [...centralBlackHolePassages(), omegaCentauriPassage()];

  it('lead to each one’s place', () => {
    expect(passages.map(({ id, anchors }) => [id, anchors[0]?.view])).toEqual([
      ['galaxyhole:m87', 'cosmos=galaxy-m87'],
      [
        'disputed:omega-centauri',
        expect.stringMatching(/^cam=47\.\d+,21\.\d+,126\d{9}&galactic=omega-centauri$/),
      ],
    ]);
  });

  it('credit papers the registry and the Milky Way’s why have', () => {
    for (const { sources, text } of passages) {
      expect(sources.length).toBeGreaterThan(8);
      expect(text).not.toContain('](');
      for (const source of sources) {
        expect(SOURCES).toHaveProperty(source);
        expect(WHYS.milkyWay.sources).toContain(source);
      }
    }
  });
});
