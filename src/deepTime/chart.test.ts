import { describe, expect, it } from 'vitest';

import { LAST_YEAR, PRESENT_YEAR } from '../time/present';
import {
  BAND_SYMBOLS,
  bandsFor,
  bandsMeaning,
  crumbsFor,
  CHART,
  INDUSTRIAL_PHASES,
  TODAY_MA,
  YEARS_AHEAD,
} from './chart';

describe('the chronostratigraphic chart', () => {
  it('holds the chart’s units with their colours', () => {
    const jurassic = CHART.units.find((unit) => unit.id === 'Jurassic');
    expect(jurassic).toMatchObject({ base: 201.4, top: 143.1, colour: '#34B2C9', rank: 'Period' });
  });

  it('draws the periods along the Phanerozoic, oldest first, filling it', () => {
    const bands = bandsFor(540);
    expect(bands.map((band) => band.unit.name).slice(0, 3)).toEqual([
      'Ediacaran',
      'Cambrian',
      'Ordovician',
    ]);
    expect(bands.at(-1)?.unit.name).toBe('Quaternary');
    const total = bands.reduce((sum, band) => sum + band.width, 0);
    expect(total).toBeCloseTo(1, 6);
    expect(bands[0]?.left).toBe(0);
  });

  it('draws the Quaternary’s divisions over the ice ages, the eras over Earth’s history', () => {
    expect(bandsFor(2.6).map((band) => band.unit.name)).toEqual([
      'Gelasian',
      'Calabrian',
      'Chibanian',
      'Upper Pleistocene',
      'Holocene',
    ]);
    expect(bandsFor(0.0117).map((band) => band.unit.name)).toEqual([
      'Greenlandian',
      'Northgrippian',
      'Meghalayan',
    ]);
    const eras = bandsFor(4567).map((band) => band.unit.name);
    expect(eras[0]).toBe('Hadean');
    expect(eras).toContain('Mesozoic');
  });
});

describe('what the bands are, on a tap (#1571)', () => {
  it('says what the names are, and the one the moment is in', () => {
    expect(bandsMeaning('Calabrian')).toMatch(/^These are the names geologists give/);
    expect(bandsMeaning('Calabrian')).toContain('You are in the Calabrian.');
    expect(bandsMeaning(null)).not.toContain('You are in');
  });
});

describe('the industrial era’s phases (#1440)', () => {
  const ma = (year: number): number => (1950 - year) / 1e6;
  const NOW = ma(PRESENT_YEAR);
  const SINCE = PRESENT_YEAR - 1750;

  it('Given 1750 to today, Then its three phases, the last running to today, with the gaps between', () => {
    const bands = bandsFor(ma(1750), undefined, NOW);
    expect(bands.map((band) => band.unit.name)).toEqual([
      'First Industrial Revolution',
      'Second Industrial Revolution',
      'Great Acceleration',
    ]);
    const [first, second, great] = bands;
    // 1760 is 10 years in (of 276 in 2026); 1840 to 1870 left between; 1950 to today the last.
    expect(first?.left).toBeCloseTo(10 / SINCE);
    expect(first?.width).toBeCloseTo(80 / SINCE);
    expect(second?.left).toBeCloseTo(120 / SINCE);
    expect(great?.left).toBeCloseTo(200 / SINCE);
    expect((great?.left ?? 0) + (great?.width ?? 0)).toBeCloseTo(1);
    expect(INDUSTRIAL_PHASES.every((unit) => unit.baseUncertain)).toBe(true);
    // Each with a short name for a narrow bar, as the periods have their symbols.
    expect(INDUSTRIAL_PHASES.map(({ name }) => BAND_SYMBOLS[name])).toEqual([
      '1st',
      '2nd',
      'GA',
      'Paths',
    ]);
    expect(BAND_SYMBOLS['Cretaceous']).toBe('K');
  });

  it('Given 1750 to 2100 (#2179), Then the Great Acceleration ends today and the years ahead follow, apart', () => {
    const whole = LAST_YEAR - 1750;
    const bands = bandsFor(ma(1750), undefined, ma(LAST_YEAR));
    expect(bands.map((band) => band.unit.name)).toEqual([
      'First Industrial Revolution',
      'Second Industrial Revolution',
      'Great Acceleration',
      'Paths to 2100',
    ]);
    const [, , great, ahead] = bands;
    // The phase that runs to the present stops there; the paths start the year after, to the end.
    expect((great?.left ?? 0) + (great?.width ?? 0)).toBeCloseTo((PRESENT_YEAR - 1750) / whole);
    expect(ahead?.unit).toBe(YEARS_AHEAD);
    expect(ahead?.left).toBeCloseTo((PRESENT_YEAR + 1 - 1750) / whole);
    expect((ahead?.left ?? 0) + (ahead?.width ?? 0)).toBeCloseTo(1);
    expect(TODAY_MA).toBeCloseTo(ma(PRESENT_YEAR));
    // A bar that stops before today has no years ahead on it.
    expect(bandsFor(ma(1900), undefined, ma(2000)).map((band) => band.unit.name)).toEqual([
      'Second Industrial Revolution',
      'Great Acceleration',
    ]);
    // On the Holocene's whole bar the age that runs to the present stops today too.
    const meghalayan = bandsFor(ma(-9699), undefined, ma(LAST_YEAR)).at(-1);
    expect(meghalayan?.unit.name).toBe('Meghalayan');
    expect((meghalayan?.left ?? 0) + (meghalayan?.width ?? 0)).toBeCloseTo(
      (PRESENT_YEAR + 9699) / (LAST_YEAR + 9699),
    );
  });

  it('Given a part of the era, Then the phases in it; from before 1750, the Holocene’s last age', () => {
    expect(bandsFor(ma(1854), undefined, NOW).map((band) => band.unit.name)).toEqual([
      'Second Industrial Revolution',
      'Great Acceleration',
    ]);
    expect(bandsFor(ma(1700), undefined, NOW).map((band) => band.unit.name)).toEqual([
      'Meghalayan',
    ]);
  });

  it('Given the whole Holocene to today, Then the Meghalayan runs to today, past 1950', () => {
    const bands = bandsFor(ma(-9699), undefined, NOW);
    const last = bands.at(-1);
    expect(last?.unit.name).toBe('Meghalayan');
    expect((last?.left ?? 0) + (last?.width ?? 0)).toBeCloseTo(1);
  });
});

describe('the bands of a part of a span (#1074)', () => {
  it('Given 124 to 76 Ma, all of it the Cretaceous, Then its two epochs share the bar (#1075)', () => {
    const bands = bandsFor(124, undefined, 76);
    expect(bands.map(({ unit }) => unit.name)).toEqual(['Lower Cretaceous', 'Upper Cretaceous']);
    expect(bands[0]?.left).toBe(0);
    expect(bands.reduce((sum, { width }) => sum + width, 0)).toBeCloseTo(1, 9);
  });

  it('Given 80 to 50 Ma, Then the Cretaceous and the Paleogene share it at 66 Ma', () => {
    const [cretaceous, paleogene] = bandsFor(80, undefined, 50);
    expect(cretaceous?.unit.name).toBe('Cretaceous');
    expect(paleogene?.unit.name).toBe('Paleogene');
    expect(paleogene?.left).toBeCloseTo((80 - 66) / 30, 2);
    expect((paleogene?.left ?? 0) + (paleogene?.width ?? 0)).toBeCloseTo(1, 9);
  });
});

describe('the ladder of units, zoomed in (#1075)', () => {
  it('Given the Late Cretaceous, Then its ages; given a part of the Archean, its eras', () => {
    expect(bandsFor(100.5, undefined, 66).map(({ unit }) => unit.name)).toEqual([
      'Cenomanian',
      'Turonian',
      'Coniacian',
      'Santonian',
      'Campanian',
      'Maastrichtian',
    ]);
    expect(bandsFor(3300, undefined, 2900).map(({ unit }) => unit.name)).toEqual([
      'Paleoarchean',
      'Mesoarchean',
    ]);
  });

  it('Given the whole spans, Then the same units as before: periods over 540 Myr, eras over all', () => {
    expect(bandsFor(540).every(({ unit }) => unit.rank === 'Period')).toBe(true);
    expect(bandsFor(4567).some(({ unit }) => unit.rank === 'Era')).toBe(true);
  });

  it('Given 124 to 76 Ma, Then it lies in the Phanerozoic, the Mesozoic and the Cretaceous', () => {
    expect(crumbsFor(124, 76).map(({ name }) => name)).toEqual([
      'Phanerozoic',
      'Mesozoic',
      'Cretaceous',
    ]);
    expect(crumbsFor(0.5, 0.2).map(({ name }) => name)).toEqual([
      'Phanerozoic',
      'Cenozoic',
      'Quaternary',
      'Pleistocene',
      'Chibanian',
    ]);
    expect(crumbsFor(540, 0)).toEqual([]);
  });
});
