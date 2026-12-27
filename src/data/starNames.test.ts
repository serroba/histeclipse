import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import nearby from '../../public/data/nearby-stars.json' with { type: 'json' };
import file from '../../public/data/star-names.json' with { type: 'json' };
import { isCatalogueNumber } from '../features/milkyWay/nameRule';
import { loadStarNames, namedStars, StarNamesSchema } from './starNames';

describe('the IAU’s names of the stars round the Sun (star-names.json)', () => {
  const names = v.parse(StarNamesSchema, file);
  const stars = namedStars(names, nearby.stars.length);
  const byName = (name: string) => stars.find((star) => star.name === name);

  it('Given the served file, Then it was numbered against the nearby stars served with it', () => {
    expect(names.of).toBe(nearby.stars.length);
    expect(stars.length).toBeGreaterThan(500);
    // Sirius is the brightest star, the first row; its place there is the catalogue's.
    expect(byName('Sirius')).toMatchObject({ index: 0, hip: 32_349, bayer: 'α CMa' });
    expect(nearby.stars[0]?.slice(0, 2)).toEqual([101.287, -16.716]);
    // Vega: right ascension 18h 37m, declination +38.8°.
    const vega = byName('Vega');
    expect(vega?.hip).toBe(91_262);
    expect(nearby.stars[vega?.index ?? -1]?.slice(0, 2)).toEqual([279.235, 38.784]);
  });

  it('Given the rows, Then they are in the stars’ order, a star once', () => {
    const rows = stars.map(({ index }) => index);
    expect(rows).toEqual([...new Set(rows)].sort((a, b) => a - b));
    expect(new Set(stars.map(({ hip }) => hip)).size).toBe(stars.length);
    expect(Math.max(...rows)).toBeLessThan(nearby.stars.length);
  });

  it('Given Alpha Centauri, Then its point reads the name people know, once', () => {
    expect(byName('Rigil Kentaurus')).toMatchObject({ bayer: 'α Cen A', shown: 'Alpha Centauri' });
    expect(byName('Toliman')).toMatchObject({ bayer: 'α Cen B', shown: null });
    expect(byName('Proxima Centauri')?.shown).toBe('Proxima Centauri');
  });

  it('Given any name shown, Then the rule takes it for a name, not a catalogue number', () => {
    const numbers = stars.filter(({ shown }) => shown !== null && isCatalogueNumber(shown));
    expect(numbers.map(({ shown }) => shown)).toEqual([]);
  });

  it('Given a file numbered against other stars, Then no star is named', () => {
    expect(namedStars(names, nearby.stars.length + 1)).toEqual([]);
  });

  it('Given a fetch, Then it is loaded and checked', async () => {
    const fetchJson = vi.fn(() => Promise.resolve(Response.json(file)));
    expect((await loadStarNames('/data/star-names.json', fetchJson)).stars[0]?.[2]).toBe('Sirius');
    const broken = vi.fn(() => Promise.resolve(Response.json({ ...file, stars: [[0, 'x']] })));
    await expect(loadStarNames('/data/star-names.json', broken)).rejects.toThrow();
  });
});
