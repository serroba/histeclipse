import { describe, expect, it } from 'vitest';

import aadr from '../../public/data/genomes/aadr.json';
import {
  cellRows,
  genomesNear,
  genomesNote,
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
  papers: [{ name: 'P', doi: '10.1/p', cite: null }],
  datings: [null, 'radiocarbon on the remains'],
  places: [
    ['A barrow, Russia', 50.6, 86.6],
    ['A cave, Italy', 41.2, 11.3],
  ],
  genomes: [
    [0, 4450, 1, 0, 1, 0],
    [0, 4500, 1, 0, 0, 0],
    [1, 4400, 0, 0, 1, 1],
    [1, 1000, 0, 0, 0, 1],
  ],
};

describe('ancient genomes', () => {
  it('load and check, the real file too', async () => {
    await expect(loadAncientGenomes('x', serve(small))).resolves.toEqual(small);
    const data = await loadAncientGenomes('aadr.json', serve(aadr));
    expect(data.genomes.length).toBeGreaterThan(10_000);
    const bad = { ...small, genomes: [[0, -5, 0, 0, 0, 0]] };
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
      '3 genomes dated 2750–2250 BCE, in 2 regions: where genomes have been sequenced, not how many people lived. Labels are the lab’s, not peoples.',
    );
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
