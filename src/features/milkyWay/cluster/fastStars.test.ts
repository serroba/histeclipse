import { describe, expect, it } from 'vitest';
import { OMEGA_CENTAURI_AT } from '../omegaCentauri';
import { ESCAPE_SPEED, FAST_STARS, holdsWithin, LY_PER_ARCSEC, offsetOf } from './fastStars';

const star = (letter: string) => {
  const found = FAST_STARS.find((each) => each.letter === letter);
  if (!found) throw new Error(`No star ${letter}`);
  return found;
};
const offCentre = (letter: string) => Math.hypot(...offsetOf(star(letter)));

describe('the seven fast stars', () => {
  it('are the paper’s, each faster than the cluster could hold', () => {
    expect(FAST_STARS.map(({ letter }) => letter).join('')).toBe('ABCDEFG');
    for (const { speed } of FAST_STARS) expect(speed).toBeGreaterThan(ESCAPE_SPEED);
  });

  it('move across the sky as fast as their motions make them at the cluster’s distance', () => {
    // 4.74 km/s is an arcsecond a year at a parsec.
    for (const { motion, speed, letter } of FAST_STARS)
      expect(4.740_47 * OMEGA_CENTAURI_AT.kpc * Math.hypot(...motion), letter).toBeCloseTo(
        speed,
        -0.5,
      );
  });

  it('are within three arcseconds of the centre, a quarter of a light-year', () => {
    for (const { letter } of FAST_STARS) expect(offCentre(letter), letter).toBeLessThan(3);
    expect(3 * LY_PER_ARCSEC).toBeCloseTo(0.258, 2);
  });
});

describe('how near a black hole would have to be to hold one', () => {
  it('is, for the lightest one the paper finds, just as near as A and C are', () => {
    // The place was chosen so: 8,200 Suns hold both, with nothing to spare.
    const room = (letter: string) => holdsWithin(8200, star(letter).speed) - offCentre(letter);
    for (const letter of ['A', 'C']) {
      expect(room(letter)).toBeGreaterThan(0);
      expect(room(letter)).toBeLessThan(0.02);
    }
    for (const { letter } of FAST_STARS) expect(room(letter), letter).toBeGreaterThan(0);
  });

  it('grows with the mass, and shrinks with the speed', () => {
    expect(holdsWithin(40_000, 113)).toBeCloseTo(5 * holdsWithin(8000, 113), 6);
    expect(holdsWithin(8200, 113)).toBeLessThan(holdsWithin(8200, 70));
  });
});
