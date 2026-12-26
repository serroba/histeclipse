import { parse } from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../../public/data/extraction/materials-taken.json';
import { MaterialsTakenSchema } from '../../data/materialsTaken';
import { sparkLines } from './curveList';
import { haloMarks } from './haloMarks';
import { haloFrame } from './haloShape';
import { TAKEN_KEY, takenCurve, takenFacts, takenNote, takenSaid, takenShort } from './takenCurve';

const taken = parse(MaterialsTakenSchema, file);
const curve = takenCurve(taken);

describe('all people take in a year, as the halo carries it (#2080)', () => {
  it('adds up: its bands are the whole, every year from 1900 to 2015', () => {
    expect(curve.totals).toHaveLength(116);
    curve.totals.forEach((total, i) => {
      const bands = curve.bands.reduce((sum, { values }) => sum + (values[i] ?? 0), 0);
      expect(Math.abs(bands - total)).toBeLessThan(total * 0.01);
    });
    expect(curve.bands.map(({ name }) => name)).toEqual(TAKEN_KEY.map(({ name }) => name));
    expect(sparkLines(curve)).toHaveLength(1);
  });

  it('marks the year half of it had been taken by', () => {
    expect(curve.halfway).toBe(1989);
    expect(curve.halfWords?.(1989)).toBe('Half of it all\ntaken since 1989');
    const kinds = haloMarks(curve, haloFrame(curve, false, 0.6), 2015).map(({ kind }) => kind);
    expect(kinds).toContain('is-half');
  });

  it('says a year’s weight, and holds the last one, named, when the estimates end', () => {
    expect(curve.nowWords(1950)).toBe('1950: 15 billion tonnes taken\n5.9 tonnes for each person');
    expect(curve.nowWords(2015)).toBe('2015: 89 billion tonnes taken\n12 tonnes for each person');
    expect(curve.nowWords(2026)).toBe(curve.nowWords(2015));
    expect(curve.nowWords(1800)).toBe('All we take: known from 1900');
    // On none of the paths to 2100.
    expect(curve.paths).toEqual([]);
    expect(curve.aheadWords({} as never, 2030)).toBe('');
    expect([1899, 1950, 2015, 2026].map((year) => takenShort(taken, year))).toEqual([
      '–',
      '15 Gt a year',
      '89 Gt a year',
      '89 Gt in 2015',
    ]);
  });

  it('says in the list’s note which years it knows', () => {
    const what = 'Harvested, mined, quarried.';
    expect(takenNote(taken, 1800)).toBe(`Known from 1900. ${what}`);
    expect(takenNote(taken, 1950)).toBe(`1950, estimated. ${what}`);
    expect(takenNote(taken, 2026)).toBe(`Known to 2015. ${what}`);
  });

  it('says it all in words', () => {
    expect(takenSaid(taken, 2026)).toBe(
      'The halo carries all that people take from the land and the ground each year. 2015: 89 billion tonnes taken, 12 tonnes for each person: crops, wood, grazing 26%; fossil fuels 16%; ores 7%; sand, stone, other minerals 51%. Half of all taken since 1900 was taken since 1989.',
    );
    expect(takenSaid(taken, 1800)).toContain('The estimates start in 1900.');
  });

  it('shows on its card how it grew and how sure it is', () => {
    const facts = new Map(takenFacts(taken));
    expect(facts.get('How it grew')).toBe(
      'From 7.3 billion tonnes in 1900 to 89 billion tonnes in 2015, 12 times as much. For each person, from 4.7 tonnes to 12 tonnes. Crops, wood and grazing were 72% of it in 1900 and 26% in 2015; sand, stone and other minerals passed them in 1970.',
    );
    expect(facts.get('Half of it all')).toContain('Of the 3.4 trillion tonnes taken');
    expect(facts.get('How sure it is')).toContain('23% either way in 1900, and 16% in 2015');
  });
});
