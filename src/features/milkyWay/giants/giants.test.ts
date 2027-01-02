import { describe, expect, it } from 'vitest';
import { FAMOUS } from '../famousObjects';
import {
  darkAcross,
  giantOf,
  GIANTS,
  horizonRadius,
  hottestKelvin,
  INNER_EDGE,
  lapYears,
  nearestTo,
  paceInWords,
  shown,
  yearsPerSecond,
} from './giants';

describe('the three giants', () => {
  it('draws each at the masses its card gives, in its order, and no other object', () => {
    for (const { id, billions } of GIANTS) {
      const card = FAMOUS.find((item) => item.id === id);
      const given = card?.estimates?.[0]?.values.map(({ value }) => /[\d.]+/.exec(value)?.[0]);
      expect(given, id).toEqual(billions.map(String));
    }
    expect(giantOf({ id: 'oj-287' })).toBeUndefined();
  });

  it('works their sizes out from their mass', () => {
    // TON 618 at 66 billion Suns: 2GM/c² is 1,300 AU, and the dark middle 39 light-days across.
    expect(horizonRadius(66) * 63_241).toBeCloseTo(1303, -1);
    expect(darkAcross(66) * 365.25).toBeCloseTo(39.1, 0);
    expect(darkAcross(100) / darkAcross(50)).toBeCloseTo(2);
  });

  it('comes near enough for the heaviest to fill most of the view, and no nearer', () => {
    for (const one of GIANTS) {
      const across = darkAcross(Math.max(...one.billions)) / (nearestTo(one) * 0.728);
      expect(across, one.id).toBeGreaterThan(0.6);
      expect(across, one.id).toBeLessThan(1);
    }
  });

  it('heats a disc less round a heavier black hole, and white, not orange', () => {
    // The sum for TON 618, after Laor & Davis (2011): some 13,000 K.
    expect(hottestKelvin(66, 250)).toBeCloseTo(13_300, -3);
    expect(hottestKelvin(41, 250)).toBeGreaterThan(hottestKelvin(66, 250));
    expect(hottestKelvin(66, 250)).toBeGreaterThan(8000);
    expect(hottestKelvin(100, 5)).toBeLessThan(5000);
  });

  it('goes round by Kepler’s third law, and has a lap play in the same time at any width', () => {
    // Round the Sun from one AU, a year.
    expect(lapYears(1e-9, 1 / 63_241)).toBeCloseTo(1, 2);
    const wide = 24;
    expect(yearsPerSecond(66, wide) * 14).toBeCloseTo(lapYears(66, wide / 8));
    // Nothing goes round nearer than the disc's inner edge.
    expect(yearsPerSecond(66, 1e-4) * 14).toBeCloseTo(lapYears(66, INNER_EDGE * horizonRadius(66)));
  });

  it('says how fast time goes by, rounded', () => {
    expect(paceInWords(0.052)).toBe('1 second here is about 20 days');
    expect(paceInWords(212)).toBe('1 second here is about 200 years');
    expect(paceInWords(1.6e6)).toBe('1 second here is about 2 million years');
  });

  it('brings a thing in between two widths', () => {
    const at = (wide: number) => shown(wide, [1000, 10]);
    expect([at(2000), at(1000), at(10), at(1)]).toEqual([0, 0, 1, 1]);
    expect(at(100)).toBeCloseTo(0.5);
  });
});
