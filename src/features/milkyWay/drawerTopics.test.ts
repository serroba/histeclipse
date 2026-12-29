import { describe, expect, it } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import { ARMS } from '../../astro/milkyWay';
import type { BlackHole } from '../../data/blackHoles';
import { systems } from '../../data/planetarySystems';
import { GALAXY_TOPICS } from '../../state/slices/galaxy';
import { DRAWER_TOPICS, halfWithin, KNOWN_HOLES } from './drawerTopics';

const topic = (id: string) => DRAWER_TOPICS.find((each) => each.id === id);
const rows = (id: string) =>
  topic(id)
    ?.rows?.()
    .flatMap((group) => group.rows) ?? [];

describe('what the Galaxy’s drawer says of each topic (#2333)', () => {
  it('has a key, a sentence and a list for every topic a link can open', () => {
    expect(DRAWER_TOPICS.map(({ id }) => id)).toEqual([...GALAXY_TOPICS]);
    for (const each of DRAWER_TOPICS) {
      expect(each.key.length).toBeGreaterThan(0);
      expect(each.said).toMatch(/\.$/);
    }
    // The black holes' list is its own, filled when their file comes.
    expect(topic('black-holes')?.rows).toBeNull();
    expect(KNOWN_HOLES.map(({ name }) => name)).toContain('Sagittarius A*');
  });

  it('lists the arms by how near each passes the Sun, the Local arm first', () => {
    const arms = rows('arms');
    expect(arms).toHaveLength(ARMS.length);
    expect(arms[0]).toMatchObject({ name: 'Local arm', first: '1,200 light-years' });
    expect(arms.at(-1)?.name).toBe('3-kpc arm');
    // Those the parallaxes cover whole, and those carried on to where they are seen edge on.
    expect(new Set(arms.map(({ note }) => note))).toEqual(
      new Set(['Measured', 'Measured, then carried on']),
    );
  });

  it('lists every star with planets from the nearest out, saying how many it has', () => {
    const all = rows('planets').slice(5);
    expect(all).toHaveLength(systems.length);
    expect(all[0]).toMatchObject({ name: 'Proxima Cen', first: '4.2 light-years' });
    expect(all.map(({ note }) => note)).toContain('1 planet');
    expect(all[0]?.second).toBeUndefined();
    expect(all.filter((row) => row.second !== undefined)).toHaveLength(25);
    expect(all.find((row) => row.name === 'tau Cet')).toMatchObject({
      note: '3 reported planets',
      second: 'All disputed',
    });
    expect(all.find((row) => row.name === 'GJ 15 A')?.second).toBe('1 disputed');
    expect(all.find((row) => row.name === 'Kapteyn')?.second).toBe('Disputed');
    expect(all.at(-1)?.first).toMatch(/^1,\d{3} light-years$/);
    expect(topic('planets')?.said).toContain(`All ${String(systems.length)} listed here`);
  });

  it('says how near half of the black holes are, from their file', () => {
    expect(halfWithin(data.holes as readonly BlackHole[])).toBe(
      'Half of those a star left are within 6,900 light-years of the Sun.',
    );
    expect(halfWithin([])).toContain('within 0 light-years');
  });
});
