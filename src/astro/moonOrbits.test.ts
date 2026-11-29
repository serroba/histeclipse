import { describe, expect, it } from 'vitest';

import data from '../../public/data/moon-orbits.json';
import reference from '../../test-vectors/moons.json';
import { eccentricAnomaly, loadMoonOrbits, moonPosition, MOONS, type MoonName } from './moonOrbits';

const file = JSON.stringify(data);
const serve = (body: string) => () => Promise.resolve(new Response(body));
const orbits = await loadMoonOrbits('moon-orbits.json', serve(file));

/** The angle between two directions from the planet, degrees. */
function apart(a: readonly number[], b: readonly number[]): number {
  const [ax = 0, ay = 0, az = 0] = a;
  const [bx = 0, by = 0, bz = 0] = b;
  const cross = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
  return (Math.atan2(cross, ax * bx + ay * by + az * bz) * 180) / Math.PI;
}

/**
 * How far from JPL's place each moon may be, degrees as seen from its planet, 1750 to 2200: what
 * the mean orbit leaves out, with room to spare. Mimas swings some 44° (its resonance with
 * Tethys), which two sine terms follow to under half a degree; Hyperion's swing waxes and wanes,
 * which they follow only to some four.
 */
const WITHIN: Readonly<Record<MoonName, number>> = {
  phobos: 0.3,
  deimos: 0.3,
  io: 0.1,
  europa: 0.2,
  ganymede: 0.3,
  callisto: 0.15,
  mimas: 0.6,
  enceladus: 0.1,
  tethys: 0.15,
  dione: 0.1,
  rhea: 0.2,
  titan: 0.1,
  hyperion: 5,
  iapetus: 0.3,
  // Miranda swings a degree and a half in 12.5 years (its resonance with Ariel).
  miranda: 0.2,
  ariel: 0.3,
  umbriel: 0.3,
  titania: 0.35,
  oberon: 0.35,
  proteus: 0.2,
  triton: 0.2,
  // A year a lap on a stretched ellipse (e = 0.75) that the Sun pulls about.
  nereid: 3.5,
  // Pluto round the Sun (the asteroids' fit, carried over), and Charon round Pluto.
  pluto: 0.1,
  charon: 0.05,
};

describe('the moons going round their planets, against JPL Horizons', () => {
  for (const moon of Object.values(MOONS).flat()) {
    it(`Given ${moon}’s mean orbit, Then it is within ${String(WITHIN[moon])}° of JPL’s place, 1750 to 2200`, () => {
      for (const { jdTT, x, y, z } of reference.moons[moon]) {
        expect(apart(moonPosition(orbits[moon], jdTT), [x, y, z])).toBeLessThan(WITHIN[moon]);
      }
    });
  }

  it('Given a moon, Then it is as far from its planet as its orbit says', () => {
    const [x, y, z] = moonPosition(orbits.titan, 2451545);
    expect(Math.hypot(x, y, z) / orbits.titan.axisKm).toBeCloseTo(1, 1);
  });

  /** The pole a moon goes anticlockwise about at J2000: r × v, a unit vector. */
  const orbitPole = (moon: MoonName): readonly [number, number, number] => {
    const [x, y, z] = moonPosition(orbits[moon], 2451545);
    const [x2, y2, z2] = moonPosition(orbits[moon], 2451545.01);
    const h = [y * z2 - z * y2, z * x2 - x * z2, x * y2 - y * x2] as const;
    const length = Math.hypot(...h);
    return [h[0] / length, h[1] / length, h[2] / length];
  };
  /** A direction from its right ascension and declination, degrees. */
  const direction = (ra: number, dec: number): readonly [number, number, number] => {
    const r = Math.PI / 180;
    return [
      Math.cos(dec * r) * Math.cos(ra * r),
      Math.cos(dec * r) * Math.sin(ra * r),
      Math.sin(dec * r),
    ];
  };

  it('Given Uranus’s moons, Then they go round its equator, the way it spins (#1329)', () => {
    // Backwards about the IAU's north pole, as Uranus turns: Miranda, tilted 4°, the most off.
    const north = direction(257.311, -15.175);
    for (const moon of MOONS.uranus) {
      expect(apart(orbitPole(moon), north)).toBeGreaterThan(175);
      expect(orbits[moon].planet).toBe('uranus');
    }
  });

  it('Given Neptune’s, Then Proteus goes round with its spin, and Triton against it, tilted 23°', () => {
    const north = direction(299.36, 43.46);
    expect(apart(orbitPole('proteus'), north)).toBeLessThan(2);
    expect(180 - apart(orbitPole('triton'), north)).toBeCloseTo(23.1, 0);
    // Triton in 5.877 days, Proteus in 26.9 hours.
    expect(360 / orbits.triton.longitude[1]).toBeCloseTo(5.877, 3);
    expect((360 / orbits.proteus.longitude[1]) * 24).toBeCloseTo(26.9, 1);
  });

  it('Given Nereid, Then its year-long lap swings from 1.4 to 9.7 million km of Neptune', () => {
    expect(360 / orbits.nereid.longitude[1]).toBeCloseTo(360.13, 1);
    const far = orbits.nereid.axisKm * (1 + orbits.nereid.eccentricity);
    const near = orbits.nereid.axisKm * (1 - orbits.nereid.eccentricity);
    expect(near / 1e6).toBeCloseTo(1.4, 1);
    expect(far / 1e6).toBeCloseTo(9.7, 1);
    const distances = Array.from({ length: 360 }, (_, day) =>
      Math.hypot(...moonPosition(orbits.nereid, 2451545 + day)),
    );
    expect(Math.min(...distances)).toBeLessThan(near * 1.02);
    expect(Math.max(...distances)).toBeGreaterThan(far * 0.999);
  });

  it('Given Pluto and Charon, Then Charon goes round Pluto’s equator, over its 0° meridian (#1329)', () => {
    // The IAU's Pluto (Archinal et al. 2018): its pole, and its prime meridian W, which it
    // defines as the one under Charon. The site turns Pluto to face Charon; this holds the
    // fitted orbit to that, so the map sits as the IAU has it: within a degree and a half
    // (the IAU's W is from an older orbit of Charon's).
    const pole = direction(132.993, -6.163);
    const node = direction(132.993 + 90, 0);
    const toward = [
      pole[1] * node[2] - pole[2] * node[1],
      pole[2] * node[0] - pole[0] * node[2],
      pole[0] * node[1] - pole[1] * node[0],
    ] as const;
    expect(apart(orbitPole('charon'), pole)).toBeLessThan(0.2);
    for (const days of [0, 1.3, 5678.9, -40_000]) {
      const w = ((302.695 + 56.3625225 * days) * Math.PI) / 180;
      const prime = [0, 1, 2].map(
        (axis) => Math.cos(w) * (node[axis] ?? 0) + Math.sin(w) * (toward[axis] ?? 0),
      ) as [number, number, number];
      expect(apart(moonPosition(orbits.charon, 2451545 + days), prime)).toBeLessThan(2);
    }
    // A lap in 6.387 days, 19,600 km from Pluto's centre; Pluto's own in 248 years.
    expect(360 / orbits.charon.longitude[1]).toBeCloseTo(6.3872, 3);
    expect(orbits.charon.axisKm).toBeCloseTo(19_596, -1);
    expect(orbits.charon.planet).toBe('pluto');
    expect(orbits.pluto.planet).toBe('sun');
    expect(360 / orbits.pluto.longitude[1] / 365.25).toBeCloseTo(248, 0);
  });

  it('Given a file missing a moon, Then it is refused', async () => {
    const bad = JSON.parse(file) as { moons: Record<string, unknown> };
    delete bad.moons['iapetus'];
    await expect(loadMoonOrbits('moon-orbits.json', serve(JSON.stringify(bad)))).rejects.toThrow(
      'every moon',
    );
  });
});

describe('Kepler’s equation', () => {
  for (const e of [0, 0.2, 0.5, 0.85, 0.95]) {
    it(`Given an eccentricity of ${String(e)}, Then it is solved all the way round, and turns beyond`, () => {
      for (let degrees = -720; degrees <= 720; degrees += 7) {
        const mean = (degrees * Math.PI) / 180;
        const anomaly = eccentricAnomaly(mean, e);
        const left = anomaly - e * Math.sin(anomaly) - mean;
        const turns = left / (2 * Math.PI);
        expect(Math.abs(turns - Math.round(turns))).toBeLessThan(1e-11);
      }
    });
  }

  it('Given a stretched orbit a hair past its pericentre, where a start from M overshoots, Then it settles', () => {
    const anomaly = eccentricAnomaly(0.001, 0.95);
    expect(anomaly - 0.95 * Math.sin(anomaly)).toBeCloseTo(0.001, 12);
    expect(anomaly).toBeGreaterThan(0);
    expect(anomaly).toBeLessThan(0.05);
  });
});
