import { describe, expect, it } from 'vitest';

import ladderJson from './timeLadder.json' with { type: 'json' };
import { METHODS } from './datingMethods';
import { SOURCES } from './registry';
import { EARTH, place, reaches, rungs, spanText, yearsText, type Span } from './timeLadder';

describe('the time ladder’s ranges (#1486)', () => {
  it('Given every rung, Then a method the site knows, a source the registry knows, quoted, and a span that climbs', () => {
    for (const rung of rungs()) {
      expect(Object.keys(METHODS)).toContain(rung.method);
      expect(Object.keys(SOURCES)).toContain(rung.span.source);
      expect(METHODS[rung.method].sources, rung.method).toContain(rung.span.source);
      expect(rung.span.quote.length).toBeGreaterThan(10);
      expect(['full text', 'abstract', 'title']).toContain(rung.span.read);
      expect(rung.span.to).toBeLessThanOrEqual(EARTH.years);
      if (rung.span.from !== null) expect(rung.span.from).toBeLessThan(rung.span.to);
    }
    expect(Object.keys(SOURCES)).toContain(EARTH.source);
    expect(Object.keys(ladderJson)).toEqual(['earth', 'spans']);
  });

  it('climbs from the shortest reach to the longest', () => {
    const tos = rungs().map((rung) => rung.span.to);
    expect(tos).toEqual([...tos].sort((a, b) => a - b));
    expect(rungs()[0]?.method).toBe('pb210-cs137');
    // Argon–argon reaches the Earth's formation (#1488).
    expect(rungs().at(-1)?.method).toBe('ar-ar');
  });
});

describe('the ladder’s scale and words', () => {
  it('places one year at the start and the age of the Earth at the end, a step for each power of ten', () => {
    expect(place(1)).toBe(0);
    expect(place(EARTH.years)).toBe(1);
    expect(place(0.1)).toBe(0);
    expect(place(1e12)).toBe(1);
    expect(place(1e5) - place(1e4)).toBeCloseTo(place(1e2) - place(10));
  });

  const span = (extra: Partial<Span>): Span => ({
    from: 1,
    to: 55_000,
    source: 'intcal20',
    quote: 'quoted',
    read: 'title',
    ...extra,
  });

  it('says which clocks reach a moment', () => {
    expect(reaches(span({}), 3_000)).toBe(true);
    expect(reaches(span({}), 100_000)).toBe(false);
    expect(reaches(span({ from: 30 }), 10)).toBe(false);
    expect(reaches(span({ from: null }), 0.5)).toBe(true);
    expect(reaches(span({ to: 1e9, beyond: true }), 3e9)).toBe(true);
  });

  it('puts a reach in words', () => {
    expect(yearsText(1)).toBe('1 year');
    expect(yearsText(55_000)).toBe('55,000 years');
    expect(yearsText(1_000_000)).toBe('1 million years');
    expect(yearsText(4_550_000_000)).toBe('4.55 billion years');
    expect(spanText(span({}))).toBe('1 year to 55,000 years');
    expect(spanText(span({ from: null, to: 500_000 }))).toBe('up to 500,000 years');
    expect(spanText(span({ from: 1, to: 300_000, rough: true }))).toBe(
      '1 year to about 300,000 years',
    );
    expect(spanText(span({ from: 30, to: 1e9, rough: true, beyond: true }))).toBe(
      'about 30 years to about 1 billion years and older',
    );
  });
});
