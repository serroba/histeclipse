import { describe, expect, it } from 'vitest';

import type { Person } from '../../data/genomePeople';
import { genomeDating } from './dating';

function person(howDated: string | null): Person {
  return [
    'I0001',
    'Somewhere',
    null,
    '3000 BCE',
    howDated,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
}

describe('how the people on a region’s card were dated (#1485)', () => {
  it('reads each person’s AADR note as methods', () => {
    expect(
      genomeDating([
        person('radiocarbon on the remains'),
        person('archaeological context'),
        person('Method: Radiocarbon dated close genetic relatives'),
      ]).each,
    ).toEqual([['radiocarbon'], ['context'], ['genetic-links', 'radiocarbon']]);
  });

  it('says how many of the people here a method dated', () => {
    const dated = genomeDating([person('archaeological context'), person(null)]);
    expect(dated.of(1, 2)).toBe('1 of the 2 people here');
    expect(dated.of(2, 2)).toBe('All 2 people here');
    expect(genomeDating([person(null)]).of(1, 1)).toBe('The one person here');
  });

  it('gives the AADR’s own words for a method, the first three and how many more', () => {
    const dated = genomeDating([
      person('Known: death date of this historic individual'),
      person('Known: 480 BCE battle'),
      person('Historical: Pre-European settlement'),
      person('Known: Between conquest of Girona and conquest of Barcelona'),
      person('Known: 480 BCE battle'),
    ]);
    expect(dated.said?.('record')).toBe(
      'Known: death date of this historic individual; Known: 480 BCE battle; Historical: Pre-European settlement; and 1 more (Allen Ancient DNA Resource)',
    );
    expect(dated.said?.('radiocarbon')).toBeUndefined();
  });
});
