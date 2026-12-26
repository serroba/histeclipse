import { parse } from 'valibot';
import { describe, expect, it } from 'vitest';

import massFile from '../../../public/data/extraction/human-made-mass.json';
import stocksFile from '../../../public/data/extraction/material-stocks.json';
import { HumanMadeMassSchema, MaterialStocksSchema } from '../../data/materialStocks';
import { sparkLines } from './curveList';
import { haloProfile, reachToFit } from './haloFit';
import { haloMarks } from './haloMarks';
import { BASE, haloFrame } from './haloShape';
import { overLines } from './haloOver';
import { haloRecord } from './haloSplit';
import {
  heavy,
  madeCurve,
  madeFacts,
  madeNote,
  madeSaid,
  madeShort,
  MADE_KEY,
  studiesApart,
} from './madeCurve';

const mass = parse(HumanMadeMassSchema, massFile);
const other = parse(MaterialStocksSchema, stocksFile);
const curve = madeCurve(mass, other);
const [ring, second] = curve.lines ?? [];
if (ring === undefined || second === undefined) throw new Error('two lines over the bands');
const frame = haloFrame(curve, false, 0.6);

/** How far out each corner of some triangles stands. */
function radii(positions: readonly number[]): number[] {
  return positions.flatMap((x, i) => (i % 3 === 0 ? [Math.hypot(x, positions[i + 1] ?? 0)] : []));
}
/** The brightest of each triangle's colours, two triangles a year for each band. */
const brightness = (colours: readonly number[]) =>
  colours.flatMap((_, i) => (i % 18 === 0 ? [Math.max(...colours.slice(i, i + 18))] : []));

describe('all people have made, as the halo carries it (#2080)', () => {
  it('adds up: its bands are the whole, every year', () => {
    curve.totals.forEach((total, i) => {
      const bands = curve.bands.reduce((sum, { values }) => sum + (values[i] ?? 0), 0);
      expect(Math.abs(bands - total)).toBeLessThan(total * 0.002 + 0.2);
    });
    expect(curve.bands.map(({ name }) => name)).toEqual(MADE_KEY.map(({ name }) => name));
  });

  it('outgrows the green ring in the year its authors give', () => {
    const at = (year: number) =>
      (curve.totals[year - mass.first] ?? 0) - (ring.values[year - ring.first] ?? 0);
    expect(at(2016)).toBeLessThan(0);
    expect(at(2024)).toBeGreaterThan(0);
    expect(curve.halfway).toBe(2020);
    expect(curve.halfWords?.(2020)).toBe('Heavier than all life\nsince about 2020 (±6 years)');
    // The ring runs the whole circle.
    expect(ring.first).toBe(mass.first);
    expect(ring.first + ring.values.length - 1).toBe(mass.last);
  });

  it('says a year’s figure, and when it is projected or there is none', () => {
    expect(curve.nowWords(1950)).toBe('1950: 82 billion tonnes\n7% of all life’s dry weight');
    expect(curve.nowWords(2015)).toBe('2015: 960 billion tonnes\n86% of all life’s dry weight');
    expect(curve.nowWords(2016)).toMatch(/^2016: 1 trillion tonnes, projected\n/);
    expect(curve.nowWords(2050)).toBe(curve.nowWords(2037));
    expect(curve.nowWords(1800)).toBe('All we’ve made: known from 1900');
    // On none of the paths to 2100: its projection is its authors' own.
    expect(curve.paths).toEqual([]);
    expect(curve.aheadWords({} as never, 2030)).toBe('');
    expect([1899, 1950, 2026, 2038].map((year) => madeShort(mass, year))).toEqual([
      '–',
      '82 billion t',
      '1.5 trillion t',
      '–',
    ]);
    expect([994, 996].map((gt) => heavy(gt))).toEqual(['990 billion tonnes', '1 trillion tonnes']);
  });

  it('tells an estimate from a projection in the list’s note', () => {
    const ringSaid = 'Green ring: the dry weight of all living things.';
    expect(madeNote(mass, 1800)).toBe(`The estimates start in 1900. ${ringSaid}`);
    expect(madeNote(mass, 2015)).toBe(`2015, estimated. ${ringSaid}`);
    expect(madeNote(mass, 2026)).toBe(`2026, projected from 2016 on. ${ringSaid}`);
    expect(madeNote(mass, 2050)).toBe(`The projection ends in 2037. ${ringSaid}`);
  });

  it('says it all in words, the other study once it has loaded', () => {
    const said = madeSaid(mass, other, 2026);
    expect(said).toContain('2026: 1.5 trillion tonnes, projected, 130% of all life’s dry weight.');
    expect(said).toContain('about 2020, give or take 6 years.');
    expect(said).toContain('Another study has 1.1 trillion tonnes in 2016.');
    expect(madeSaid(mass, null, 1800)).toContain('The estimates start in 1900.');
    expect(madeSaid(mass, null, 1800)).not.toContain('Another study');
    expect(madeSaid({ ...mass, crossings: [] }, null, 2026)).not.toContain('It passes');
  });

  it('shows on its card every way of counting when they cross, and how the studies differ', () => {
    const facts = new Map(madeFacts(mass));
    const cross = facts.get('When they cross') ?? '';
    for (const when of [
      'As drawn: 2020, give or take 6 years',
      'thrown away: 2013, give or take 5 years',
      'twice as heavy: 2037, give or take 10 years',
      'With both: 2031, give or take 9 years',
    ])
      expect(cross).toContain(when);
    expect(facts.get('The green ring')).toMatch(
      /1\.1 trillion tonnes in \d{4}, give or take \d+ billion/,
    );
    expect(new Map(madeFacts({ ...mass, crossings: [] })).get('When they cross')).toContain(
      'As drawn: no year they give',
    );
    expect(studiesApart(mass, other)).toContain(
      '1.1 trillion tonnes at the end of 2015, against 960 billion tonnes here, 10% more',
    );
  });

  it('marks no crossing where its authors give none', () => {
    const none = madeCurve({ ...mass, crossings: [] }, null);
    expect(none.halfway).toBeNull();
    expect(none.halfWords?.(2020)).toContain('±0');
    expect(none.lines).toHaveLength(1);
    expect(haloMarks(none, frame, 2030).map(({ kind }) => kind)).not.toContain('is-half');
  });
});

describe('lines over the halo’s bands (#2080)', () => {
  it('dims and stripes the bands where they are projected, not before', () => {
    const at = (year: number) =>
      brightness(haloRecord({ ...curve, lines: [] }, frame, year).colours);
    const counted = at(2015);
    expect(new Set(counted.map((each) => each.toFixed(3))).size).toBe(curve.bands.length);
    const all = at(2018);
    expect(all).toHaveLength(counted.length + 3 * curve.bands.length);
    const projected = all.slice(counted.length);
    expect(Math.max(...projected)).toBeLessThan(Math.max(...counted) * 0.61);
    // Every other year is darker still.
    const [first = 0, , , , next = 0, , , , after = 0] = projected;
    expect(next).toBeLessThan(first);
    expect(after).toBeCloseTo(first, 6);
  });

  it('draws a line whole, full to the year shown and dimmer after it', () => {
    const { positions, colours } = overLines({ ...curve, lines: [ring] }, frame, 1950);
    expect(positions).toHaveLength((mass.last - mass.first) * 18);
    const years = brightness(colours);
    expect(years[49]).toBeGreaterThan((years[50] ?? 0) * 2);
    // As far out as the bands' scale puts its weight.
    const out = BASE + (ring.values[0] ?? 0) * frame.scale;
    expect(Math.abs((radii(positions)[0] ?? 0) - out)).toBeLessThan(0.01);
    expect(overLines({ ...curve, lines: undefined } as never, frame, 1950).positions).toEqual([]);
    // Before its first year none of it is reached, and after its last all of it is.
    const lit = (year: number) =>
      brightness(overLines({ ...curve, lines: [second] }, frame, year).colours).filter(
        (each) => each > 0.9,
      );
    expect([lit(1850).length, lit(2030).length]).toEqual([0, other.last - other.first]);
  });

  it('leaves room for the ring over the years when the bands are low', () => {
    // Little room over the Earth, where the first years are.
    const screen = { width: 1200, height: 800, perRadius: 230, above: 290, below: 500 };
    const reach = (of: typeof curve) => reachToFit(screen, haloProfile(of, false));
    expect(reach(curve)).toBeLessThan(reach({ ...curve, lines: [] }));
  });

  it('names the ring in its colour, and the crossing before the bands', () => {
    const marks = haloMarks(curve, frame, 2030);
    const kinds = marks.map(({ kind }) => kind);
    expect(kinds.indexOf('is-half')).toBe(1);
    expect(marks.find(({ kind }) => kind === 'is-line')).toMatchObject({
      text: 'All life, dry weight',
      colour: 'rgb(47 174 106)',
    });
    expect(haloMarks(curve, frame, 2019).map(({ kind }) => kind)).not.toContain('is-half');
  });

  it('is drawn small with the ring it is measured against, not the other study', () => {
    const lines = sparkLines(curve);
    expect(lines.map(({ colour }) => colour)).toEqual(['rgb(47 174 106)', null]);
  });
});
