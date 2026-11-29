import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { apparitionAt, cometPosition, lapDays, loadComets, type Apparition } from './comets';

const file = readFileSync('public/data/comets.json', 'utf8');
const serve = (text: string) => () => Promise.resolve(new Response(text));
const comets = await loadComets('comets.json', serve(file));
const reference = JSON.parse(readFileSync('test-vectors/comets.json', 'utf8')) as {
  comets: Record<string, { jdTT: number; x: number; y: number; z: number }[]>;
};
const byKey = (key: string) => {
  const comet = comets.find((each) => each.key === key);
  if (comet === undefined) throw new Error(key);
  return comet;
};

function apart(a: readonly number[], b: readonly number[]): number {
  const dot = a.reduce((sum, value, k) => sum + value * (b[k] ?? 0), 0);
  return (Math.acos(Math.min(1, dot / Math.hypot(...a) / Math.hypot(...b))) * 180) / Math.PI;
}

const AU = 149_597_870.7;
/** An orbit like Halley's, of 1986, to try the solver on. */
const shaped = (eccentricity: number): Apparition => ({
  fromJdTT: 0,
  toJdTT: 1e7,
  perihelionJdTT: 2446470,
  qAu: 0.587,
  eccentricity,
  inclination: 162.2,
  node: 59.1,
  pericentre: 112.2,
  record: '1',
  offDegrees: 0,
});

describe('comets by apparition (#1329)', () => {
  it('Given each comet’s returns, Then each is placed within its own check of JPL’s, from the Sun', () => {
    for (const comet of comets) {
      for (const { jdTT, x, y, z } of reference.comets[comet.key] ?? []) {
        const apparition = apparitionAt(comet, jdTT);
        expect(apparition, `${comet.key} at ${String(jdTT)}`).not.toBeNull();
        if (apparition === null) continue;
        // Its own worst at the moments checked, the reference's among them.
        expect(apart(cometPosition(apparition, jdTT), [x, y, z])).toBeLessThanOrEqual(
          apparition.offDegrees + 0.01,
        );
      }
    }
  });

  it('Given Halley’s, Then thirty returns are drawn from 240 BCE, and more to come to 2200', () => {
    const halley = byKey('halley');
    const recorded = halley.apparitions.filter((a) => a.predicted !== true);
    expect(recorded).toHaveLength(30);
    // 240 BCE: astronomical year −239, perihelion that May (JD 1633907 is 25 May −239).
    expect(recorded[0]?.perihelionJdTT).toBeCloseTo(1_633_907, -2);
    const next = halley.apparitions.find((a) => a.predicted === true);
    // Its next perihelion, 28 July 2061.
    expect(next?.perihelionJdTT).toBeCloseTo(2_474_033, -1);
    // Near perihelion in 1986, under 0.6 AU from the Sun; in 2024, at aphelion, beyond Neptune.
    const at = (jd: number) => {
      const a = apparitionAt(halley, jd);
      return a === null ? Infinity : Math.hypot(...cometPosition(a, jd)) / AU;
    };
    expect(at(2_446_470)).toBeCloseTo(0.587, 2);
    expect(at(2_460_300)).toBeGreaterThan(34);
  });

  it('Given a time no solution covers, Then the comet is not drawn', () => {
    // Encke's comet before 1786, the first return JPL has.
    expect(apparitionAt(byKey('encke'), 2_300_000)).toBeNull();
    // Hale–Bopp, a decade either side of its perihelion of April 1997 only.
    expect(apparitionAt(byKey('hale-bopp'), 2_450_540)).not.toBeNull();
    expect(apparitionAt(byKey('hale-bopp'), 2_450_540 + 20 * 365.25)).toBeNull();
  });

  it('Given any shape of orbit, Then at perihelion it is its perihelion distance from the Sun', () => {
    for (const e of [0, 0.5, 0.967, 0.9999, 1, 1.0001, 1.5]) {
      expect(Math.hypot(...cometPosition(shaped(e), 2446470)) / AU).toBeCloseTo(0.587, 9);
    }
    // An ellipse comes back to the same place a lap on.
    const lap = lapDays(shaped(0.967)) ?? 0;
    expect(lap / 365.25).toBeCloseTo(75.3, 0);
    expect(
      apart(cometPosition(shaped(0.967), 2446570), cometPosition(shaped(0.967), 2446570 + lap)),
    ).toBeLessThan(1e-6);
    expect(lapDays(shaped(1.2))).toBeNull();
    // Either side of a parabola, near the Sun the comet goes all but the same way.
    const places = [0.999999, 1, 1.000001].map((e) => cometPosition(shaped(e), 2446500));
    for (const place of places) {
      expect(
        Math.hypot(...place.map((value, k) => value - (places[1]?.[k] ?? 0))) / AU,
      ).toBeLessThan(1e-5);
    }
  });

  it('Given a file whose returns overlap, Then it is refused', async () => {
    const bad = JSON.parse(file) as { comets: Record<string, { apparitions: Apparition[] }> };
    const halley = bad.comets['halley'];
    if (halley?.apparitions[1] !== undefined) halley.apparitions[1].fromJdTT = 0;
    await expect(loadComets('x', serve(JSON.stringify(bad)))).rejects.toThrow('none overlapping');
  });
});
