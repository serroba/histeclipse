// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { PersonAt } from '../../data/genomePeople';
import { regionReader } from './regionRead';
import type { Counted } from './storyDestinations';

/** One region, `0`, where one person lived about the year 50: 1,900 years before 1950. */
const data = {
  cells: [[47, 3]],
  genomes: [[0, 1900, 0, 0, 0, 0]],
} as unknown as AncientGenomes;

function reader(first: Partial<Counted> = {}) {
  let now: Counted = { data, year: 50, dated: null, ...first };
  let mine = true;
  const show = vi.fn();
  const again = vi.fn();
  const reads = regionReader({
    counted: () => now,
    peopleFor: () => Promise.resolve((() => undefined) as PersonAt),
    cardOf: ({ year }) => ({ title: `About ${String(year)}`, facts: [], links: [] }),
    take: () => () => mine,
    show,
    again,
  });
  return {
    reads,
    show,
    again,
    count: (next: Partial<Counted>) => {
      now = { ...now, ...next };
    },
    moveOn: () => {
      mine = false;
    },
  };
}

function picked(reads: ReturnType<typeof regionReader>) {
  const now = reads.picked(0);
  if (now === null) throw new Error('nobody there');
  return now;
}

describe('reading who the people of a region are', () => {
  it('waits for them, then tells of them', async () => {
    const { reads, show } = reader();
    reads.read(picked(reads), 'show');
    expect(reads.card('0')?.title).toBe('1 person whose DNA has been read');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledOnce();
    });
    expect(reads.card('0')?.title).toBe('About 50');
  });

  it('Given the reader has moved on, When they come, Then they are kept and not told of', async () => {
    const { reads, show, moveOn } = reader();
    reads.read(picked(reads), 'show');
    moveOn();
    await vi.waitFor(() => {
      expect(reads.card('0')?.title).toBe('About 50');
    });
    expect(show).not.toHaveBeenCalled();
  });

  it('tells of nobody where none are counted, nor before the genomes load', () => {
    expect(reader({ year: -9000 }).reads.card('0')).toBeNull();
    expect(reader({ data: null }).reads.card('0')).toBeNull();
  });

  it('Given a region come near to by hand, Then its people are read, and told of again', async () => {
    const { reads, show, again } = reader();
    expect(reads.card('0')?.title).toBe('1 person whose DNA has been read');
    await vi.waitFor(() => {
      expect(again).toHaveBeenCalledOnce();
    });
    expect(show).not.toHaveBeenCalled();
  });

  it('Given nobody is counted there in the new year, When it is kept up, Then nothing is read', () => {
    const { reads, again, count } = reader();
    reads.read(picked(reads), 'show');
    count({ year: -9000 });
    reads.keepUp('0');
    expect(again).not.toHaveBeenCalled();
    // A story told of has the corner ask again, for who can be met at its end.
    count({ year: 50 });
    reads.keepUp('story:gurgy');
    expect(again).toHaveBeenCalledOnce();
  });
});
