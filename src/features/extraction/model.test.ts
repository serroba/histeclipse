import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import {
  brightestYear,
  countryYear,
  ExtractionSchema,
  halfwayYear,
  heldYear,
  mainFuel,
  nowWords,
  saidWords,
  shareBy,
  valueAt,
  worldByFuel,
  worldTotals,
} from './model';
import { testExtraction } from './testExtraction';

const record = testExtraction();
const [britain, states] = record.countries;

describe('the fossil carbon record (#2076)', () => {
  it('reads a file of its shape, and refuses one without its header', () => {
    expect(v.is(ExtractionSchema, record)).toBe(true);
    const headless: Record<string, unknown> = { ...record };
    delete headless['credit'];
    expect(v.is(ExtractionSchema, headless)).toBe(false);
  });

  it('holds a year to its years', () => {
    expect(heldYear(record, 1700)).toBe(1750);
    expect(heldYear(record, 1752.4)).toBe(1752);
    expect(heldYear(record, 2100)).toBe(1754);
  });

  it('sums the world’s fuels, cement, flaring and the others as one', () => {
    expect(worldByFuel(record).rest).toEqual([0, 0, 0, 2, 4]);
    expect(worldTotals(record)).toEqual([10, 10, 20, 20, 40]);
    // A list that ends sooner than the others holds nothing in the years after it.
    expect(worldByFuel({ ...record, world: { ...record.world, other: [] } }).rest).toEqual([
      0, 0, 0, 2, 3,
    ]);
    expect(valueAt([1, 2], 5)).toBe(0);
  });

  it('says how much of it all had been emitted by a year, and when half had', () => {
    expect(shareBy(record, 1750)).toBe(0.1);
    expect(shareBy(record, 1753)).toBe(0.6);
    expect(shareBy(record, 1754)).toBe(1);
    expect(halfwayYear(record)).toBe(1753);
  });

  it('gives no share of an empty world, and the last year as halfway when none is found', () => {
    const zero = [0, 0, 0, 0, 0];
    const world = { coal: zero, oil: zero, gas: zero, cement: zero, flaring: zero, other: zero };
    expect(shareBy({ ...record, world }, 1754)).toBe(0);
    expect(halfwayYear({ ...record, world: { ...world, coal: [Number.NaN] } })).toBe(1754);
  });

  it('reads a country’s year from where its record starts, and its main fuel', () => {
    if (britain === undefined || states === undefined) throw new Error('two countries');
    expect(countryYear(britain, 1750)).toBe(10);
    expect(countryYear(states, 1752)).toBe(0);
    expect(countryYear(states, 1754)).toBe(31);
    expect(mainFuel(britain, 1754)).toBe('coal');
    expect(mainFuel(states, 1754)).toBe('coal');
    expect(mainFuel({ ...states, oil: [2, 12] }, 1754)).toBe('oil');
    expect(mainFuel(states, 1700)).toBe('coal');
    expect(brightestYear(record)).toBe(31);
  });

  it('says the year’s CO₂ and the share by then, and the same in words for a reader', () => {
    expect(nowWords(record, 1753)).toBe('1753: 0.0 Gt of CO₂ a year\n60% of all emitted to 1754');
    expect(saidWords(record, 1760)).toBe(
      'By 1754, 100% of all the fossil CO₂ emitted to 1754 had been emitted; half of it since 1753.',
    );
  });
});
