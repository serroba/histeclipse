import { describe, expect, it } from 'vitest';

import { producerWords } from '../producers';
import { testWells } from './testWells';
import {
  datedLight,
  decadesBy,
  drilledIn,
  howMany,
  mostWells,
  notListed,
  undatedLight,
  wellsBrief,
  wellsKey,
  wellsNote,
  wellsSaid,
} from './wellsDrilled';

const wells = testWells();

describe('the wells drilled for oil and gas (#2077)', () => {
  it('shows the decades over by a year, and every one from the lists’ last year', () => {
    expect(decadesBy(wells, 1859)).toBe(0);
    expect(decadesBy(wells, 1860)).toBe(1);
    expect(decadesBy(wells, 1910)).toBe(6);
    expect(decadesBy(wells, 2024)).toBe(17);
    expect(decadesBy(wells, 2025)).toBe(18);
  });

  it('adds up each cell’s wells to a decade, and none for those with no date', () => {
    expect(drilledIn(wells, 5)).toEqual([0, 0]);
    expect(drilledIn(wells, 6)).toEqual([125, 0]);
    expect(drilledIn(wells, 18)).toEqual([8000, 0]);
  });

  it('lights each as the cube root of its wells, on one scale for every year', () => {
    const most = mostWells(wells);
    expect(most).toBe(8000);
    expect([...datedLight(wells, 6, most)]).toEqual([0.25, 0]);
    expect([...datedLight(wells, 18, most)]).toEqual([1, 0]);
  });

  it('never gives a well of no known date a year: it shows only once all do', () => {
    expect(undatedLight(wells, 17, 8000)).toBeNull();
    const light = undatedLight(wells, 18, 8000);
    expect(light?.[0]).toBeCloseTo(0.5);
    expect(light?.[1]).toBeCloseTo(0.63);
    expect(wellsKey(wells, 2024)).toEqual([]);
    expect(wellsKey(wells, 2025).map(({ name }) => name)).toEqual([
      'date known',
      'date not known (27%)',
    ]);
  });

  it('names the countries whose wells are in no list', () => {
    expect(notListed(wells).map(producerWords)).toEqual([
      'Russia: wells not listed',
      'China: wells not listed',
    ]);
  });

  it('counts no more exactly than the lists do', () => {
    expect([9, 7898, 391_502, 4_313_976].map(howMany)).toEqual([
      '9',
      '7,898',
      '392,000',
      '4.3 million',
    ]);
  });

  it('says when the first came, how many by a year, and when all are shown', () => {
    expect(wellsNote(wells, 1800)).toBe('The oldest wells with a known date are from the 1850s.');
    expect(wellsNote(wells, 1915)).toBe(
      'Lights: 125 oil and gas wells with a known date, drilled before 1910.',
    );
    expect(wellsNote(wells, 2025)).toBe('Lights: 11,000 oil and gas wells.');
  });

  it('says on the chip what the lights hold to: decades, or the last year', () => {
    expect(wellsBrief(wells, 1800)?.short).toBe('wells from the 1850s');
    expect(wellsBrief(wells, 1915)?.short).toBe('wells by the decade');
    expect(wellsBrief(wells, 2025)).toBeNull();
    expect(wellsBrief(wells, 2060)?.short).toBe('wells as in 2025');
  });

  it('says in words what the colours and the gaps are', () => {
    expect(wellsSaid(wells, 1800)).toBe(wellsNote(wells, 1800));
    expect(wellsSaid(wells, 1915)).toBe(
      'Lights: 125 oil and gas wells with a known date, drilled before 1910. Countries that dig 40% of the world’s oil and gas have no wells in the database, among them Russia, China.',
    );
    expect(wellsSaid(wells, 2025)).toContain('27% have no known date, and show only from 2025.');
  });
});
