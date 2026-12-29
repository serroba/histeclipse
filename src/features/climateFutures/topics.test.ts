import { describe, expect, it } from 'vitest';

import { CLIMATE_TOPICS } from '../../state/slices/climate';
import { ASKED, FIRST_TOPIC, TOPICS } from './topics';

describe('The year’s topics (#2404)', () => {
  it('are seven, the place first', () => {
    expect(TOPICS.map((topic) => topic.name)).toEqual([
      'Here',
      'Heat',
      'Water',
      'Food',
      'Sea and ice',
      'Living things',
      'Stories',
    ]);
    expect(TOPICS.map(({ id }) => id)).toEqual(CLIMATE_TOPICS);
    expect(FIRST_TOPIC).toBe('here');
    expect(new Set(TOPICS.map((topic) => topic.id)).size).toBe(TOPICS.length);
  });

  it('each but the place answers a question, and says in a line what it holds', () => {
    expect(ASKED.map((topic) => topic.id)).toEqual([
      'heat',
      'water',
      'food',
      'sea',
      'life',
      'stories',
    ]);
    for (const { asks, holds } of ASKED) {
      expect(asks).toMatch(/^[A-Z].*\?$/);
      expect(holds).toMatch(/^[a-zL].*[a-z]$/);
      expect(holds.split(', ').length).toBeGreaterThan(1);
    }
  });
});
