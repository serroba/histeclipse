import { describe, expect, it } from 'vitest';

import {
  fieldsBrief,
  fieldsKey,
  fieldsNote,
  fieldsSaid,
  fieldsYear,
  grouped,
  hearted,
  largestIn,
  mostGiven,
  namedIn,
  openIn,
  placesLight,
} from './fieldsOpened';
import { testFields } from './testFields';

const fields = testFields();

describe('today’s fields and mines, from the year each opened (#2077)', () => {
  it('sorts them by fuel, and those of no known year apart', () => {
    const { undated, coal, oil, gas } = grouped(fields);
    expect([undated, coal, oil, gas].map((places) => places.length)).toEqual([2, 2, 1, 1]);
  });

  it('lights each as the cube root of its energy, from the year it opened to its last', () => {
    const { coal, undated } = grouped(fields);
    const most = mostGiven(fields);
    expect(most).toBe(10000);
    const lit = (year: number) =>
      [...placesLight(coal, most, (place) => openIn(place, year))].map((each) => each.toFixed(1));
    expect(lit(1919)).toEqual(['0.0', '0.0']);
    expect(lit(1920)).toEqual(['0.2', '0.0']);
    expect(lit(2017)).toEqual(['0.2', '0.1']);
    expect(lit(2018)).toEqual(['0.2', '0.0']);
    // One whose output is not known still shows, as the smallest.
    expect(placesLight(undated, most, () => true)[1]).toBeCloseTo(0.05);
    expect(undated.some((place) => openIn(place, 2025))).toBe(false);
  });

  it('has a heart deeper than its colour', () => {
    expect(hearted([1, 0.5, 0])).toEqual([1, 0.25, 0]);
  });

  it('names the largest open in a year, fields before mines, with the year each opened', () => {
    expect(largestIn(fields, 2000).map(({ name, words }) => `${name}${words ?? ''}`)).toEqual([
      'Ghawar, from 1951',
      'North Field, from 1991',
      'Yallourn, from 1920',
      'Hazelwood, from 1971',
    ]);
    expect(largestIn(fields, 2020).map(({ name }) => name)).not.toContain('Hazelwood');
    expect(largestIn({ ...fields, named: [[99, 'Not there', 'Nowhere']] }, 2020)).toEqual([]);
  });

  it('names the countries whose years are not known, until those fields show', () => {
    expect(namedIn(fields, 1930).at(-1)).toMatchObject({
      name: 'USA',
      words: ': most fields’ years not known',
    });
    expect(namedIn(fields, 2025).map(({ name }) => name)).not.toContain('USA');
  });

  it('keys the colours, those of no known year only once they show', () => {
    const names = (year: number) => fieldsKey(fields, year).map(({ name }) => name);
    expect(names(1900)).toEqual([]);
    expect(names(1960)).toEqual(['coal', 'oil', 'gas']);
    expect(names(2025)).toEqual(['coal', 'oil', 'gas', 'year not known']);
  });

  it('counts those open by a year, and says they are today’s', () => {
    expect(fieldsNote(fields, 1960)).toBe('Lights: 2 of today’s fields and mines:');
    expect(fieldsNote(fields, 2025)).toBe('Lights: 5 fields and mines in 2025:');
    expect(fieldsBrief(fields, 1960)?.full).toBe(
      'These are the fields and mines of today, each from the year it opened, so a past year had more than this shows. Most that have shut since are not listed, and 50% of the oil and gas fields have no known opening year, 2 of the USA’s 2 among them.',
    );
    expect(fieldsBrief({ ...fields, undated: [] }, 1960)?.full).toMatch(/opening year\.$/);
    const canada = { code: 'CAN', name: 'Canada', at: [60, -101], fields: 3, undated: 2 } as const;
    expect(
      fieldsBrief({ ...fields, undated: [{ ...canada, at: [60, -101] }] }, 1960)?.full,
    ).toContain('2 of Canada’s 3 among them');
    expect(fieldsSaid(fields, 1960)).toContain(
      'The lights show 1 oil and gas field and 1 coal mine of today, open by 1960.',
    );
    expect(fieldsSaid(fields, 1960)).toContain(
      'The largest: Ghawar, from 1951 (Saudi Arabia); Yallourn, from 1920 (Australia).',
    );
  });

  it('says so before the first opened, and holds the last year’s after it', () => {
    expect(fieldsYear(fields, 1919)).toBeNull();
    expect(fieldsNote(fields, 1900)).toBe('The oldest mine still on the lists opened in 1920.');
    expect(fieldsSaid(fields, 1900)).toBe(fieldsNote(fields, 1900));
    expect(fieldsBrief(fields, 1900)?.short).toBe('mines from 1920');
    expect(fieldsYear(fields, 2060)).toBe(2025);
    expect(fieldsNote(fields, 2060)).toContain('in 2025');
    expect(fieldsBrief(fields, 2060)?.short).toBe('fields as in 2025');
    expect(fieldsBrief(fields, 2025)).toBeNull();
  });
});
