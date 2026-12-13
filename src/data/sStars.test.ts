import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import file from '../../public/data/s-stars.json' with { type: 'json' };
import { loadSStars, sStarsOf, SStarsSchema } from './sStars';

describe('the stars round Sagittarius A* (s-stars.json)', () => {
  it('Given the served file, Then 40 orbits, the black hole’s mass and distance with them', () => {
    const stars = sStarsOf(v.parse(SStarsSchema, file));
    expect(stars.massMillionSuns).toBe(4.28);
    expect(stars.distanceKpc).toBe(8.32);
    expect(stars.stars).toHaveLength(40);
    expect(stars.stars[1]).toEqual({
      name: 'S2',
      a: 0.1255,
      e: 0.8839,
      i: 134.18,
      node: 226.94,
      periapsis: 65.51,
      tP: 2002.33,
      period: 16,
      type: 'e',
    });
    // Only S111's orbit is open, with no period.
    const open = stars.stars.filter(({ e }) => e >= 1);
    expect(open.map(({ name, period }) => [name, period])).toEqual([['S111', null]]);
  });

  it('Given a fetch, Then it is loaded and checked', async () => {
    const fetchJson = vi.fn(() => Promise.resolve(Response.json(file)));
    const stars = await loadSStars('/data/s-stars.json', fetchJson);
    expect(stars.stars[0]?.name).toBe('S1');
    const broken = vi.fn(() => Promise.resolve(Response.json({ ...file, stars: [['X', 1]] })));
    await expect(loadSStars('/data/s-stars.json', broken)).rejects.toThrow();
  });
});
