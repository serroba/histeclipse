import { describe, expect, it } from 'vitest';

import volcanoes from '../../../public/data/volcanoes.json';
import type { Eruption, VolcanoMark, Volcanoes } from '../../data/volcanoes';
import { datedInAll, onlyDated, volcanoDating, volcanoesSaid } from './dating';

function eruption(evidence: string | null, vei = 3): Eruption {
  return { year: 1000, uncertainty: 0, month: 0, day: 0, vei, confirmed: true, evidence };
}

function mark(...evidence: (string | null)[]): VolcanoMark {
  return {
    volcano: {
      number: 1,
      name: 'Somewhere',
      kind: '',
      country: '',
      latitude: 0,
      longitude: 0,
      elevationM: null,
      lastYear: null,
    },
    point: { latitude: 0, longitude: 0 },
    eruptions: evidence.map(eruption),
    vei: 3,
    uncertain: false,
  };
}

describe('how a volcano’s eruptions were dated (#1485)', () => {
  it('reads each eruption’s GVP evidence as methods', () => {
    expect(
      volcanoDating(mark('Correlation: Tephrochronology', 'Isotopic: 14C (calibrated)', null)).each,
    ).toEqual([['tephra'], ['radiocarbon'], ['unknown']]);
  });

  it('says what a method dated: the one eruption, all of them, or some', () => {
    expect(volcanoDating(mark('Uncertain')).of(1, 1)).toBe('This eruption');
    const three = volcanoDating(mark('Uncertain', 'Uncertain', 'Uncertain'));
    expect(three.of(3, 3)).toBe('All 3 of these eruptions');
    expect(three.of(2, 3)).toBe('2 of these 3 eruptions');
  });

  it('gives the GVP’s own words for a method, each once, and none for one it did not use', () => {
    const dated = volcanoDating(
      mark(
        'Isotopic: 14C (calibrated)',
        'Isotopic: 14C (uncalibrated)',
        'Isotopic: 14C (calibrated)',
      ),
    );
    expect(dated.said?.('radiocarbon')).toBe(
      'Isotopic: 14C (calibrated); Isotopic: 14C (uncalibrated) (Smithsonian Global Volcanism Program)',
    );
    expect(dated.said?.('tephra')).toBeUndefined();
  });
});

describe('only what one method dated, among the eruptions (#1485)', () => {
  const record = volcanoes as unknown as Volcanoes;

  it('Given no method, Then every eruption shows', () => {
    const marks = [mark('Isotopic: Uranium-series')];
    expect(onlyDated(marks, null)).toBe(marks);
  });

  it('Given U–Th, Then only its eruptions show, the VEI and certainty theirs alone', () => {
    const both = {
      ...mark(),
      eruptions: [
        eruption('Observations: Reported', 6),
        { ...eruption('Isotopic: Uranium-series', 2), confirmed: false },
      ],
      vei: 6,
    };
    const [only, ...rest] = onlyDated([both, mark('Observations: Reported')], 'u-th');
    expect(rest).toEqual([]);
    expect(only?.eruptions.map((each) => each.evidence)).toEqual(['Isotopic: Uranium-series']);
    expect(only?.vei).toBe(2);
    expect(only?.uncertain).toBe(true);
    expect(onlyDated([mark(null)], 'u-th')).toEqual([]);
    const unknown = { ...eruption('Isotopic: Uranium-series'), vei: null };
    expect(onlyDated([{ ...mark(), eruptions: [unknown] }], 'u-th')[0]?.vei).toBeNull();
  });

  it('counts the eruptions a method dated in the whole record: 31 by U–Th', () => {
    expect(datedInAll(record, 'u-th')).toBe(31);
    expect(datedInAll(record, 'record')).toBeGreaterThan(6000);
  });

  it('says it shows only one method’s eruptions, and how many it dated in all', () => {
    expect(volcanoesSaid(record, [], 1600, null)).not.toContain('Only');
    expect(volcanoesSaid(record, [], 1600, 'u-th')).toMatch(
      /Only eruptions dated by Uranium-series \(U–Th\): 31 in the whole record\.$/,
    );
    expect(volcanoesSaid(record, [], 1600, 'record')).toMatch(/\d,\d{3} in the whole record/);
  });
});
