import { describe, expect, it } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import { GURGY } from './gurgy';
import { NEIGHBOURS } from './neighbours';
import { ROOPKUND } from './roopkund';
import { storyDestinations } from './storyDestinations';

// Deliberately put Mödling first in the file and the later group first at Roopkund.
const data: AncientGenomes = {
  schemaVersion: 1,
  credit: 'Synthetic rows for the story tests',
  source: 'https://example.org/',
  version: 'test',
  cellDegrees: 2,
  peopleChunk: 10,
  cells: [
    [48, 16],
    [46, 16],
    [30, 78],
    [46, 2],
    [50, -4],
  ],
  groups: [],
  papers: [],
  datings: ['archaeological context', 'radiocarbon on the remains'],
  genomes: [
    [0, 1220, 0, 0, 0],
    [1, 1220, 0, 0, 1],
    [2, 150, 0, 0, 0],
    [2, 1150, 0, 0, 1],
    [3, 6649, 0, 0, 1],
  ],
};
const now = { data, year: 730, dated: null };

describe('where a genome story leads (#2471)', () => {
  it('offers no destinations before the genomes load', () => {
    expect(storyDestinations(ROOPKUND, { ...now, data: null })).toBeNull();
  });

  it('meets people in the displayed year and visits the next story in its own year', () => {
    const end = storyDestinations(GURGY, { ...now, year: -4700 });
    expect(end?.meetings).toEqual([{ place: GURGY.places[0], year: -4700, rows: [4] }]);
    expect(end?.next).toMatchObject({ story: { id: 'winterborne-kingston', year: -49 }, cell: 4 });
    expect(storyDestinations(GURGY, now)?.meetings).toEqual([]);
  });

  it('offers both sites in story order, omitting a site when its people are filtered out', () => {
    const end = storyDestinations(NEIGHBOURS, now);
    expect(end?.meetings.map(({ place, year, rows }) => [place.short, year, rows])).toEqual([
      ['Leobersdorf', 730, [1]],
      ['Mödling', 730, [0]],
    ]);
    const filtered = storyDestinations(NEIGHBOURS, { ...now, dated: 'context' });
    expect(filtered?.meetings).toEqual([{ place: NEIGHBOURS.places[1], year: 730, rows: [0] }]);
  });

  it('offers each Roopkund group at its own date and applies the filter to each', () => {
    const place = ROOPKUND.places[0];
    expect(storyDestinations(ROOPKUND, now)?.meetings).toEqual([
      { place, year: 800, rows: [3] },
      { place, year: 1800, rows: [2] },
    ]);
    expect(storyDestinations(ROOPKUND, { ...now, dated: 'context' })?.meetings).toEqual([
      { place, year: 1800, rows: [2] },
    ]);
  });

  it('cannot visit an unknown story or a place missing from the data', () => {
    expect(storyDestinations({ ...GURGY, next: 'unknown' }, now)?.next).toBeNull();
    expect(storyDestinations(NEIGHBOURS, now)?.next).toBeNull();
  });
});
