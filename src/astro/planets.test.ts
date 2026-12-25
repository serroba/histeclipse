import earth from 'astronomia/data/vsop87Bearth';
import jupiter from 'astronomia/data/vsop87Bjupiter';
import mars from 'astronomia/data/vsop87Bmars';
import mercury from 'astronomia/data/vsop87Bmercury';
import neptune from 'astronomia/data/vsop87Bneptune';
import saturn from 'astronomia/data/vsop87Bsaturn';
import uranus from 'astronomia/data/vsop87Buranus';
import venus from 'astronomia/data/vsop87Bvenus';
import { Planet } from 'astronomia/planetposition';
import { describe, expect, it } from 'vitest';

import apparentReference from '../../test-vectors/planets-apparent.json';
import farReference from '../../test-vectors/far-planets.json';
import reference from '../../test-vectors/planets.json';
import { aberrate, earthVelocity } from '../sky/horizon';
import { julianDayNumber } from '../time/julianDay';
import { sunPositionJ2000 } from './precession';
import {
  createPlanetEphemeris,
  FAR_PLANETS,
  loadPlanetEphemeris,
  ORBIT_DAYS,
  orbitPath,
  orbitsDue,
  planetMagnitude,
  planetUncertainty,
  PLANETS,
  saturnRingTilt,
} from './planets';

const ephemeris = createPlanetEphemeris(
  { earth, mercury, venus, mars, jupiter, saturn, uranus, neptune },
  Planet,
);
const ARCMINUTE = Math.PI / 180 / 60;
const LIGHT_KM_PER_DAY = 299_792.458 * 86_400;

function apart(a: readonly number[], b: readonly number[]): number {
  const [ax = 0, ay = 0, az = 0] = a;
  const [bx = 0, by = 0, bz = 0] = b;
  const cross = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  return Math.atan2(cross, ax * bx + ay * by + az * bz);
}

describe('planets against DE441 (JPL Horizons), 4000 BCE to 3000 CE', () => {
  for (const planet of PLANETS) {
    it(`keeps ${planet} within its published error budget at every sample`, () => {
      for (const { jdTT, x, y, z } of reference.planets[planet]) {
        const year = 2000 + (jdTT - 2_451_545) / 365.25;
        const error = apart(ephemeris.position(planet, julianDayNumber(jdTT)), [x, y, z]);
        expect(error / ARCMINUTE).toBeLessThan(planetUncertainty(planet, year));
      }
    });
  }

  it('is within half an arcminute for every planet since 1000 BCE', () => {
    for (const planet of PLANETS) expect(planetUncertainty(planet, -999)).toBe(0.5);
    expect(planetUncertainty('saturn', -3500)).toBe(20);
    expect(planetUncertainty('jupiter', -2500)).toBe(3);
  });
});

describe('Uranus and Neptune against DE441 (JPL Horizons), 4000 BCE to 3000 CE (#1329)', () => {
  for (const planet of FAR_PLANETS) {
    it(`keeps ${planet} within its error budget at every sample`, () => {
      expect(farReference.planets[planet]).toHaveLength(200);
      for (const { jdTT, x, y, z } of farReference.planets[planet]) {
        const year = 2000 + (jdTT - 2_451_545) / 365.25;
        const error = apart(ephemeris.position(planet, julianDayNumber(jdTT)), [x, y, z]);
        expect(error / ARCMINUTE).toBeLessThan(planetUncertainty(planet, year));
      }
    });
  }

  it('is within half an arcminute since 1000 CE, and within two and a half at the earliest', () => {
    for (const planet of FAR_PLANETS) expect(planetUncertainty(planet, 1500)).toBe(0.5);
    expect(planetUncertainty('uranus', -3500)).toBe(1.5);
    expect(planetUncertainty('neptune', -3500)).toBe(2.5);
    expect(planetUncertainty('neptune', 0)).toBe(1);
  });

  it('puts each at its distance from the Sun: Uranus some 19 AU out, Neptune some 30', () => {
    const au = (body: 'uranus' | 'neptune') =>
      Math.hypot(...ephemeris.heliocentric(body, 2_451_545)) / 149_597_870.7;
    expect(au('uranus')).toBeGreaterThan(18.2);
    expect(au('uranus')).toBeLessThan(20.1);
    expect(au('neptune')).toBeGreaterThan(29.8);
    expect(au('neptune')).toBeLessThan(30.4);
  });

  it('draws each one’s orbit as a loop that closes: once round in 84 years, and in 165', () => {
    expect(ORBIT_DAYS.uranus / 365.25).toBeCloseTo(84.02, 1);
    expect(ORBIT_DAYS.neptune / 365.25).toBeCloseTo(164.77, 1);
    for (const planet of FAR_PLANETS) {
      const path = orbitPath(ephemeris, planet, 2_451_545, 64);
      const first = path[0];
      const last = path.at(-1);
      if (first === undefined || last === undefined) throw new Error('no path');
      // The last sample is one step short of the first: a 64th of the way round.
      const step = Math.hypot(first[0] - last[0], first[1] - last[1], first[2] - last[2]);
      expect(step / Math.hypot(...first)).toBeLessThan((2 * Math.PI) / 64 + 0.02);
      expect(step / Math.hypot(...first)).toBeGreaterThan((2 * Math.PI) / 64 - 0.02);
    }
  });
});

describe('apparent positions', () => {
  it('show a planet where it was when its light left', () => {
    const jd = julianDayNumber(2_451_545);
    const geometric = ephemeris.position('saturn', jd);
    const apparent = ephemeris.apparent('saturn', jd);
    // Saturn is about 8.2 AU away at J2000: light takes about 68 minutes, and in that time
    // Saturn moves on by a few arcseconds.
    const delay = Math.hypot(...apparent) / LIGHT_KM_PER_DAY;
    expect(delay * 1440).toBeGreaterThan(60);
    expect(delay * 1440).toBeLessThan(75);
    const shift = apart(geometric, apparent) / ARCMINUTE;
    expect(shift).toBeGreaterThan(0.01);
    expect(shift).toBeLessThan(0.2);
  });
});

describe('loadPlanetEphemeris', () => {
  it('loads the series on demand and gives the same positions', async () => {
    const loaded = await loadPlanetEphemeris();
    const jd = julianDayNumber(2_451_545);
    expect(loaded.position('mars', jd)).toEqual(ephemeris.position('mars', jd));
  });
});

describe('planetMagnitude', () => {
  it('gives well-known brightnesses', () => {
    // Venus at greatest brilliancy (crescent, about 0.4 AU away): about −4.7.
    const venus = planetMagnitude('venus', 0.723, 0.4, 118);
    expect(venus).toBeGreaterThan(-4.9);
    expect(venus).toBeLessThan(-4.5);
    // Mars at its close 2003 opposition: about −2.9.
    expect(planetMagnitude('mars', 1.381, 0.373, 6)).toBeCloseTo(-2.9, 1);
    // Jupiter at a typical opposition: about −2.9.
    expect(planetMagnitude('jupiter', 5.0, 4.0, 0)).toBeCloseTo(-2.9, 1);
    // Saturn's globe at opposition, rings edge-on: about +0.7; rings wide open: about −0.3.
    expect(planetMagnitude('saturn', 9.5, 8.5, 0)).toBeCloseTo(0.7, 1);
    expect(planetMagnitude('saturn', 9.5, 8.5, 0, 26.7)).toBeCloseTo(-0.3, 1);
    // Mercury near greatest elongation: around 0.
    const mercury = planetMagnitude('mercury', 0.4, 0.8, 90);
    expect(mercury).toBeGreaterThan(-0.5);
    expect(mercury).toBeLessThan(1);
  });

  it('puts Uranus at the edge of what the eye can see, and Neptune beyond it (#1329)', () => {
    // At opposition: Uranus about 5.6, Neptune about 7.8.
    expect(planetMagnitude('uranus', 19.2, 18.2, 0)).toBeCloseTo(5.5, 1);
    expect(planetMagnitude('neptune', 30.05, 29.05, 0)).toBeCloseTo(7.8, 1);
  });
});

describe('saturnRingTilt', () => {
  it('opens the rings wide in 2003, edge-on in 2025, and about 21° in late 2020', () => {
    const tilt = (jd: number) => saturnRingTilt(ephemeris.position('saturn', julianDayNumber(jd)));
    // 2003 Mar 1: B ≈ −26° (south face, near its widest).
    expect(tilt(2_452_699.5)).toBeLessThan(-24);
    // 2025 Mar 23: the ring-plane crossing.
    expect(Math.abs(tilt(2_460_757.5))).toBeLessThan(1.5);
    // 2020 Dec 21, the great conjunction: about +21°.
    expect(tilt(2_459_205.5)).toBeGreaterThan(19);
    expect(tilt(2_459_205.5)).toBeLessThan(23);
  });
});

describe('apparent places against DE441 with light time and aberration (1900–2100)', () => {
  const ARCSECOND = Math.PI / 180 / 3600;
  const sunAt = (jd: number) => sunPositionJ2000(julianDayNumber(jd));

  for (const planet of PLANETS) {
    it(`puts ${planet} within 2″ of JPL's apparent direction`, () => {
      let without = 0;
      for (const { jdTT, x, y, z } of apparentReference.planets[planet]) {
        const jd = julianDayNumber(jdTT);
        const seen = aberrate(ephemeris.apparent(planet, jd), earthVelocity(sunAt, jdTT));
        expect(apart(seen, [x, y, z]) / ARCSECOND).toBeLessThan(2);
        without = Math.max(without, apart(ephemeris.apparent(planet, jd), [x, y, z]) / ARCSECOND);
      }
      // Without aberration the same comparison is off by up to ~20″: the test exercises it.
      expect(without).toBeGreaterThan(10);
    });
  }
});

describe('orbitPath', () => {
  const J2000 = 2_451_545;
  const AU_KM = 149_597_870.7;

  it('draws a body round the Sun once, through where it is', () => {
    const path = orbitPath(ephemeris, 'mars', J2000, 64);
    // In parts, the same points.
    const parts = [0, 16, 32, 48].flatMap((from) =>
      orbitPath(ephemeris, 'mars', J2000, 64, [from, from + 16]),
    );
    expect(parts).toEqual(path);
    expect(path).toHaveLength(64);
    // The middle sample is the moment itself.
    expect(apart(path[32] ?? [], ephemeris.heliocentric('mars', J2000))).toBeLessThan(1);
    // Mars stays between about 1.38 and 1.67 AU from the Sun all the way round.
    for (const point of path) {
      const au = Math.hypot(...point) / AU_KM;
      expect(au).toBeGreaterThan(1.37);
      expect(au).toBeLessThan(1.68);
    }
  });

  it('puts the planet where the geocentric positions put it, seen from Earth', () => {
    const fromEarth = ephemeris.position('venus', julianDayNumber(J2000));
    const helio = ephemeris.heliocentric('venus', J2000);
    const earthHelio = ephemeris.heliocentric('earth', J2000);
    const derived = helio.map((value, axis) => value - (earthHelio[axis] ?? 0));
    expect(apart(derived, fromEarth)).toBeLessThan(1);
    expect(ORBIT_DAYS.earth).toBeCloseTo(365.256);
  });
});

describe('which orbits are drawn again (#764)', () => {
  const all = {
    mercury: 0,
    venus: 0,
    earth: 0,
    mars: 0,
    jupiter: 0,
    saturn: 0,
    uranus: 0,
    neptune: 0,
  };
  it('Given none drawn, Then the first alone, then the next; given one never drawn, Then that one', () => {
    expect(orbitsDue({}, 0)).toEqual(['mercury']);
    expect(orbitsDue({ mercury: 0 }, 0)).toEqual(['venus']);
    const withoutMars = Object.fromEntries(Object.entries(all).filter(([body]) => body !== 'mars'));
    expect(orbitsDue(withoutMars, 0)).toEqual(['mars']);
  });

  it('Given time moved a quarter of Mercury’s year, or 24 years, Then none: the lines still hold', () => {
    expect(orbitsDue(all, 22)).toEqual([]);
    expect(orbitsDue(all, -24 * 365.25)).toEqual([]);
  });

  it('Given 26 years on, Then one a frame, each in turn, until all are drawn again', () => {
    const then = 26 * 365.25;
    expect(orbitsDue(all, then)).toEqual(['mercury']);
    expect(orbitsDue({ ...all, mercury: then }, then)).toEqual(['venus']);
    const inner = { mercury: then, venus: then, earth: then, mars: then };
    expect(orbitsDue({ ...all, ...inner }, then)).toEqual(['jupiter']);
    expect(orbitsDue({ ...all, ...inner, jupiter: then }, then)).toEqual(['saturn']);
    const outer = { jupiter: then, saturn: then };
    expect(orbitsDue({ ...all, ...inner, ...outer }, then)).toEqual(['uranus']);
    // Neptune's line holds a quarter of its 165 years: 41, longer than the 25 the others keep.
    expect(orbitsDue({ ...all, ...inner, ...outer, uranus: then }, then)).toEqual([]);
    expect(orbitsDue({ ...all, ...inner, ...outer, uranus: then }, 42 * 365.25)).toContain(
      'neptune',
    );
  });
});
