import { describe, expect, it } from 'vitest';

import type { Cave } from '../../data/caves';
import { ingrown, type CaveDate, type CaveDates } from '../../data/caveDates';
import { caveDatesOf, chemistryCard, chemistryDrawing, speleothemChemistry } from './chemistry';

const cave: Cave = {
  id: 1,
  name: 'Bittoo cave',
  latitude: 30.79,
  longitude: 77.78,
  speleothems: [
    {
      id: 11,
      name: 'BT-1',
      kind: 'stalagmite',
      youngest: 1000,
      oldest: 15000,
      dates: { 'u-th': 2 },
    },
    {
      id: 12,
      name: 'BT-2',
      kind: 'flowstone',
      youngest: 0,
      oldest: 100,
      dates: { radiocarbon: 1 },
    },
  ],
  references: [],
};

const ratio = (years: number, u234: number) => Number(ingrown(years, u234).toFixed(6));
const YOUNG: CaveDate = [1000, 20, 1035, ratio(1035, 1.2), 0.0001, 1.2, 0.001];
const OLD: CaveDate = [14800, 80, 15000, ratio(15000, 1.4), 0.001, 1.4, 0.002];
const BARE: CaveDate = [9000, 60, null, null, null, null, null];
const DATES: CaveDate[] = [YOUNG, OLD, BARE];

function data(speleothems: CaveDates['speleothems']): CaveDates {
  return {
    schemaVersion: 1,
    sources: ['sisal'],
    credit: 'SISALv3',
    licence: 'CC BY 4.0',
    accessed: '2026-12-13',
    changes: 'kept',
    units:
      'ages in years before 1950; ratios by activity, dimensionless; uncertainties as the database gives them',
    columns: [],
    speleothems,
  };
}

describe('a cave’s uranium–thorium measurements (#1656)', () => {
  it('Given its speleothems’ dates, Then each that has some, by name', () => {
    expect(caveDatesOf(cave, data({ '11': DATES, '12': [] }))).toEqual([['BT-1', DATES]]);
  });

  it('says how many dates, over what years, how much uranium-234 to spare and how far the correction moved them', () => {
    expect(speleothemChemistry(DATES)).toBe(
      '3 dates, 14,800 to 1,000 years ago; 2 with their ratios, ²³⁴U/²³⁸U 1.2 to 1.4; the correction for thorium washed in made them younger by up to 200 years (200 years in the middle case)',
    );
    expect(speleothemChemistry([[9000, 60, null, null, null, null, null]])).toBe(
      '1 date, 9,000 years ago; none with the ratios they were worked out from',
    );
    expect(speleothemChemistry([YOUNG])).toContain('1 with their ratios, ²³⁴U/²³⁸U 1.2;');
    expect(
      speleothemChemistry([
        [100, 5, null, null, null, null, null],
        [-50, 2, null, null, null, null, null],
      ]),
    ).toMatch(/^2 dates, 100 years ago to 2000 CE;/);
  });

  it('counts the correction only from dates whose ratios give their uncorrected age, not a mistyped one', () => {
    const typo: CaveDate = [141400, 1300, 14100, null, null, null, null];
    expect(speleothemChemistry([...DATES, typo])).toMatch(/younger by up to 200 years/);
    const even: CaveDate = [1000, 20, 1000, ratio(1000, 1), 0, 1, 0];
    expect(speleothemChemistry([even])).toMatch(/did not move them$/);
    expect(speleothemChemistry([typo])).not.toMatch(/correction/);
  });

  it('Given dates with ratios, Then the drawing: each date, and the curves with none and the cave’s middle uranium-234 to spare', () => {
    const drawing = chemistryDrawing([['BT-1', DATES]]);
    expect(drawing?.dates).toEqual([
      { years: 1035, th230: YOUNG[3], u234: 1.2 },
      { years: 15000, th230: OLD[3], u234: 1.4 },
    ]);
    expect(drawing?.years).toBeCloseTo(16_500);
    expect(drawing?.ratio).toBe(1.3);
    expect(drawing?.curves.map((curve) => curve.u234)).toEqual([1, 1.4]);
    expect(drawing?.curves[0]?.points).toHaveLength(61);
    expect(chemistryDrawing([['BT-1', [BARE]]])).toBeNull();
    const even = chemistryDrawing([['BT-1', [[1000, 20, 1000, ratio(1000, 1), 0, 1, 0]]]]);
    expect(even?.curves.map((curve) => curve.u234)).toEqual([1]);
  });

  it('makes a card of them, with the half-lives’ paper and the database', () => {
    const card = chemistryCard(cave, [['BT-1', DATES]]);
    expect(card.title).toBe('Bittoo cave: its uranium–thorium dates');
    expect(card.facts[0]?.[0]).toBe('BT-1');
    expect(card.links.map((link) => link.href)).toEqual([
      'https://doi.org/10.1016/j.epsl.2013.04.006',
      'https://doi.org/10.5287/ora-2nanwp4rk',
    ]);
    expect(card.note).toMatch(
      /Ratios are shown only where they give the database’s own uncorrected age/,
    );
  });
});
