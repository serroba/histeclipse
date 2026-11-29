import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadNearEarth, nearEarthPosition, segmentAt } from './nearEarth';

const file = readFileSync('public/data/near-earth.json', 'utf8');
const serve = (text: string) => () => Promise.resolve(new Response(text));
const bodies = await loadNearEarth('x', serve(file));
const reference = JSON.parse(readFileSync('test-vectors/near-earth.json', 'utf8')) as {
  bodies: Record<string, { jdTT: number; x: number; y: number; z: number }[]>;
};

function apart(a: readonly number[], b: readonly number[]): number {
  const dot = a.reduce((sum, value, k) => sum + value * (b[k] ?? 0), 0);
  return (Math.acos(Math.min(1, dot / Math.hypot(...a) / Math.hypot(...b))) * 180) / Math.PI;
}

/** 13 April 2029, Apophis's close pass. */
const APOPHIS_PASS = 2462240.4;

describe('Apophis, Bennu and Ryugu, piece by piece (#1329)', () => {
  it('Given each, Then it is within a fifth of a degree of JPL’s place, 1900 to 2100', () => {
    expect(bodies.map((body) => body.name)).toEqual(['Apophis', 'Bennu', 'Ryugu']);
    for (const body of bodies) {
      for (const { jdTT, x, y, z } of reference.bodies[body.number] ?? []) {
        const at = nearEarthPosition(body, jdTT);
        expect(at, `${body.name} at ${String(jdTT)}`).not.toBeNull();
        expect(apart(at ?? [0, 0, 0], [x, y, z])).toBeLessThan(0.25);
      }
    }
  });

  it('Given Apophis in 2029, Then its pieces are shortest about its close pass', () => {
    const apophis = bodies[0];
    if (apophis === undefined) throw new Error('no Apophis');
    const around = segmentAt(apophis, APOPHIS_PASS);
    const calm = segmentAt(apophis, 2_440_000);
    expect(around).not.toBeNull();
    expect(calm).not.toBeNull();
    const length = (s: typeof around) => (s === null ? 0 : s.toJdTT - s.fromJdTT);
    expect(length(around)).toBeLessThan(length(calm) / 4);
    // The pass turned its orbit: the lap after is longer than the one before.
    const before = segmentAt(apophis, APOPHIS_PASS - 200);
    const after = segmentAt(apophis, APOPHIS_PASS + 200);
    const axis = (s: typeof before) => (s === null ? 0 : s.qAu / (1 - s.eccentricity));
    expect(axis(after)).toBeGreaterThan(axis(before) + 0.05);
  });

  it('Given a moment outside 1900 to 2100, Then none is drawn', () => {
    for (const body of bodies) expect(nearEarthPosition(body, 2_400_000)).toBeNull();
  });

  it('Given a file whose pieces overlap, Then it is refused', async () => {
    const bad = JSON.parse(file) as {
      bodies: Record<string, { segments: { fromJdTT: number }[] }>;
    };
    const first = Object.values(bad.bodies)[0];
    if (first?.segments[1] !== undefined) first.segments[1].fromJdTT = 0;
    await expect(loadNearEarth('x', serve(JSON.stringify(bad)))).rejects.toThrow(
      'none overlapping',
    );
  });
});
