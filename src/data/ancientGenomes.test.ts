import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import aadr from '../../public/data/genomes/aadr.json';
import {
  cellRows,
  genomesNear,
  fullerYear,
  fullestYear,
  genomesLead,
  genomesNote,
  GenomesSchema,
  loadAncientGenomes,
  peopleFilesFor,
  yearSpanText,
  type AncientGenomes,
} from './ancientGenomes';

const serve = (body: unknown) => (): Promise<Response> => Promise.resolve(Response.json(body));

const small: AncientGenomes = {
  schemaVersion: 1,
  credit: 'AADR',
  source: 'https://doi.org/10.7910/DVN/FFIDCW',
  version: 'v66.p1',
  cellDegrees: 2,
  peopleChunk: 2,
  cells: [
    [50, 86],
    [40, 10],
  ],
  groups: ['Italy_BA', 'Russia_Afanasievo'],
  papers: [{ name: 'P', doi: '10.1/p' }],
  datings: [null, 'radiocarbon on the remains'],
  genomes: [
    [0, 4450, 1, 0, 1],
    [0, 4500, 1, 0, 0],
    [1, 4400, 0, 0, 1],
    [1, 1000, 0, 0, 0],
  ],
};

describe('ancient genomes', () => {
  it('load and check, the real file too', async () => {
    await expect(loadAncientGenomes('x', serve(small))).resolves.toEqual(small);
    const data = await loadAncientGenomes('aadr.json', serve(aadr));
    expect(data.genomes.length).toBeGreaterThan(10_000);
    const bad = { ...small, genomes: [[0, -5, 0, 0, 0]] };
    await expect(loadAncientGenomes('x', serve(bad))).rejects.toThrow();
  });

  it('counts the genomes near a year by region, most first', () => {
    // 2500 BCE is astronomical −2499; 4450 BP is 2501 BCE.
    const near = genomesNear(small, -2499);
    expect(near.total).toBe(3);
    expect(near.cells).toEqual([
      {
        cell: 0,
        latitude: 51,
        longitude: 87,
        count: 2,
      },
      { cell: 1, latitude: 41, longitude: 11, count: 1 },
    ]);
    expect(genomesNear(small, 1000).total).toBe(1);
    expect(genomesNear(small, 1900).cells).toEqual([]);
  });

  it('Given only some datings kept, Then only their genomes are counted, and in a region’s rows (#1485)', () => {
    const direct = (dating: number) => dating === 1;
    const near = genomesNear(small, -2499, direct);
    expect(near.total).toBe(2);
    expect(near.cells.map((cell) => [cell.cell, cell.count])).toEqual([
      [0, 1],
      [1, 1],
    ]);
    expect(cellRows(small, 0, -2499, direct)).toEqual([0]);
    expect(cellRows(small, 0, -2499)).toEqual([0, 1]);
  });

  it('says what is counted', () => {
    expect(genomesNote(genomesNear(small, -2499))).toBe(
      'DNA read from 3 people, dated 2750–2250 BCE, in 2 regions. A bigger number means more people have been studied there, not that more people lived there.',
    );
    expect(genomesNote(genomesNear(small, 1000))).toMatch(
      /^DNA read from 1 person, .* in 1 region\./,
    );
  });

  it('says a time that reaches today as today, and a time with nobody (#2212)', () => {
    const near = { cells: [], total: 4, from: 1776, to: 2276 };
    expect(genomesLead(near, 2026)).toBe('DNA read from 4 people, dated 1776 CE to today');
    expect(genomesNote(genomesNear(small, 1500))).toBe(
      'No one in this collection is dated 1250–1750 CE.',
    );
  });

  it('finds the round year with the most people, and offers it only from a thin time (#2212)', () => {
    const real = v.parse(GenomesSchema, aadr);
    const fullest = fullestYear(real);
    expect(fullest?.year).toBe(900);
    // As many as the globe counts there.
    expect(fullest?.total).toBe(genomesNear(real, 900).total);
    expect(fullerYear(genomesNear(real, 2026), fullest)).toEqual(fullest);
    expect(fullerYear(genomesNear(real, -2499), fullest)).toBeNull();
    expect(fullerYear(genomesNear(real, -2499), null)).toBeNull();
    // 2500 BCE is -2499: BCE centuries are round too, the earliest where two tie.
    expect(fullestYear(small)).toEqual({ year: -2699, total: 3 });
    expect(fullestYear(small, () => false)).toBeNull();
  });

  it('writes spans in one era or across two', () => {
    expect(yearSpanText(-2749, -2249)).toBe('2750–2250 BCE');
    expect(yearSpanText(1000, 1500)).toBe('1000–1500 CE');
    expect(yearSpanText(-249, 250)).toBe('250 BCE–250 CE');
  });
});

describe('a region’s rows', () => {
  it('are found near the year, with the files of people they are in', () => {
    expect(cellRows(small, 0, -2499)).toEqual([0, 1]);
    expect(cellRows(small, 1, 950)).toEqual([3]);
    expect(peopleFilesFor(small, [0, 1, 3])).toEqual([0, 1]);
  });
});
