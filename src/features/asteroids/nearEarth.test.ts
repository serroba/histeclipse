import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadNearEarth } from '../../astro/nearEarth';
import { nearEarthCard, nearEarthInView } from './nearEarth';

const bodies = await loadNearEarth('x', () =>
  Promise.resolve(new Response(readFileSync('public/data/near-earth.json', 'utf8'))),
);
const JD = 2460000.5;

describe('Apophis, Bennu and Ryugu in the asteroids’ layer (#1329)', () => {
  it('Given a moment in their years, Then each is placed from Earth and named', () => {
    const placed = nearEarthInView(bodies, JD, [1.5e8, 0, 0]);
    expect(placed.map((each) => each.name)).toEqual(['Apophis', 'Bennu', 'Ryugu']);
    expect(placed.every((each) => each.named && each.km.every(Number.isFinite))).toBe(true);
    expect(nearEarthInView(bodies, 2_400_000, [0, 0, 0])).toEqual([]);
  });

  it('Given Bennu’s card, Then it says its size, its orbit then, and how sure its place is', () => {
    const bennu = bodies[1];
    if (bennu === undefined) throw new Error('no Bennu');
    const facts = new Map(nearEarthCard(bennu, JD).facts);
    expect(facts.get('Across')).toBe('484 m');
    expect(facts.get('Orbit')).toMatch(
      /^0\.\d\d to 1\.\d\d AU from the Sun, once round every 1\.\d\d years$/,
    );
    expect(facts.get('Where')).toMatch(/^Within 0\.\d\d° of JPL’s place/);
    // Outside its years, no orbit to tell of.
    expect(new Map(nearEarthCard(bennu, 2_400_000).facts).has('Orbit')).toBe(false);
  });
});
