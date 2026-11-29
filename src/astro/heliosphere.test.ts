import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { edgeAu, fromUpwind, loadHeliosphere, upwindDirection } from './heliosphere';

const file = readFileSync('public/data/heliosphere.json', 'utf8');
const serve = (text: string) => () => Promise.resolve(new Response(text));
const heliosphere = await loadHeliosphere('x', serve(file));

describe('the heliosphere’s edges (#1329)', () => {
  it('Given the four crossings, Then they are at the distances their papers report', () => {
    expect(heliosphere.crossings.map((c) => [c.craft, c.boundary, c.date, c.distanceAu])).toEqual([
      ['Voyager 1', 'termination-shock', '2004-12-16', 94],
      ['Voyager 2', 'termination-shock', '2007-08-30', 83.7],
      ['Voyager 1', 'heliopause', '2012-08-25', 121.6],
      ['Voyager 2', 'heliopause', '2018-11-05', 119],
    ]);
    for (const c of heliosphere.crossings) {
      expect(Math.hypot(...c.km) / 149_597_870.7).toBeCloseTo(c.distanceAu, 1);
    }
  });

  it('Given each edge, Then it is drawn at the mean distance the two met it', () => {
    expect(edgeAu(heliosphere, 'termination-shock')).toBeCloseTo(88.85, 2);
    expect(edgeAu(heliosphere, 'heliopause')).toBeCloseTo(120.3, 2);
  });

  it('Given the interstellar wind, Then it comes from near the ecliptic, and the Voyagers crossed on its side', () => {
    const [x, y, z] = upwindDirection(heliosphere);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 12);
    // Ecliptic longitude 255.7°: towards Ophiuchus, right ascension some 17 h.
    expect(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360).toBeCloseTo(254, -1);
    // Both crossed within the 110° drawn about upwind.
    for (const c of heliosphere.crossings) expect(fromUpwind(heliosphere, c)).toBeLessThan(110);
  });

  it('Given a file missing a crossing, Then it is refused', async () => {
    const bad = JSON.parse(file) as { crossings: unknown[] };
    bad.crossings.pop();
    await expect(loadHeliosphere('x', serve(JSON.stringify(bad)))).rejects.toThrow();
  });
});
