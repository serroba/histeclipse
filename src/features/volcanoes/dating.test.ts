import { describe, expect, it } from 'vitest';

import type { Eruption, VolcanoMark } from '../../data/volcanoes';
import { volcanoDating } from './dating';

function eruption(evidence: string | null): Eruption {
  return { year: 1000, uncertainty: 0, month: 0, day: 0, vei: 3, confirmed: true, evidence };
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
