import { describe, expect, it } from 'vitest';

import { ALL_PLANETS, FAR_PLANETS, PLANETS, saturnRingTilt } from '../astro/planets';
import {
  colourAt,
  MOON_CAPTION,
  PLANET_NAMES,
  PLANET_PICTURES,
  PLANET_VIEWS,
  planetView,
  planetRadius,
  poleVector,
  polarRatio,
  ringOpacity,
  SATURN_RINGS_KM,
} from './planetLook';
import { bodyAxes, primeMeridian } from './planetTurn';

describe('planet sizes and shapes', () => {
  it('are true to scale in Earth radii', () => {
    expect(planetRadius('jupiter')).toBeCloseTo(11.21, 2);
    expect(planetRadius('mercury')).toBeCloseTo(0.383, 3);
    expect(polarRatio('saturn')).toBeCloseTo(0.902, 3);
    expect(polarRatio('venus')).toBe(1);
  });

  it('point Saturn’s pole where the ring tilt is computed from', () => {
    const [x, y, z] = poleVector('saturn');
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 12);
    // Saturn placed along its own pole from us: we look up at the rings' south face.
    expect(saturnRingTilt([x * 1e9, y * 1e9, z * 1e9])).toBeCloseTo(-90, 6);
  });

  it('are named for every planet', () => {
    expect(ALL_PLANETS.map((planet) => PLANET_NAMES[planet])).toEqual([
      'Mercury',
      'Venus',
      'Mars',
      'Jupiter',
      'Saturn',
      'Uranus',
      'Neptune',
    ]);
  });

  it('make Uranus and Neptune four Earths wide, a little squashed (#1329)', () => {
    expect(planetRadius('uranus')).toBeCloseTo(4.007, 3);
    expect(planetRadius('neptune')).toBeCloseTo(3.883, 3);
    expect(polarRatio('uranus')).toBeCloseTo(0.977, 3);
    expect(polarRatio('neptune')).toBeCloseTo(0.983, 3);
  });

  it('lay Uranus on its side, 82° from the ecliptic’s pole, and tilt Neptune some 28°', () => {
    const obliquity = (23.439_291 * Math.PI) / 180;
    const eclipticPole = [0, -Math.sin(obliquity), Math.cos(obliquity)] as const;
    const tilt = (planet: 'uranus' | 'neptune'): number => {
      const [x, y, z] = poleVector(planet);
      const cos = x * eclipticPole[0] + y * eclipticPole[1] + z * eclipticPole[2];
      return (Math.acos(cos) * 180) / Math.PI;
    };
    // To each one's own orbit the spins are tilted 97.8° and 28.3°; the orbits lie 0.8° and 1.8°
    // off the ecliptic. Uranus's north pole, by the IAU's rule, is the one north of the Solar
    // System's plane: 180° − 97.8° from its orbit's, and it turns backwards about it.
    expect(tilt('uranus')).toBeGreaterThan(81.4);
    expect(tilt('uranus')).toBeLessThan(83);
    expect(tilt('neptune')).toBeGreaterThan(26.5);
    expect(tilt('neptune')).toBeLessThan(30.1);
  });
});

describe('planet colours', () => {
  it('band Jupiter dark in its belts and light in its zones', () => {
    expect(colourAt('jupiter', 12)).not.toBe(colourAt('jupiter', 0));
    expect(colourAt('jupiter', 0)).toBe(colourAt('jupiter', 21));
    expect(colourAt('mars', 85)).not.toBe(colourAt('mars', 0));
    expect(colourAt('venus', 40)).toBe(colourAt('venus', -40));
  });
});

describe('Saturn’s rings', () => {
  it('are dense in the B ring, thin in the C ring and the gaps, and absent outside', () => {
    expect(ringOpacity(SATURN_RINGS_KM.inner - 1)).toBe(0);
    expect(ringOpacity(SATURN_RINGS_KM.outer + 1)).toBe(0);
    expect(ringOpacity(80_000)).toBeLessThan(0.2);
    expect(ringOpacity(100_000)).toBeGreaterThan(0.8);
    expect(ringOpacity(120_000)).toBeLessThan(0.1);
    expect(ringOpacity(133_589)).toBeLessThan(0.1);
    expect(ringOpacity(128_000)).toBeGreaterThan(0.5);
    // Past the A ring: empty, but for the thin F ring.
    expect(ringOpacity(138_500)).toBe(0);
    expect(ringOpacity(140_180)).toBeGreaterThan(0);
  });
});

describe('planet views, for the Light switch', () => {
  it('starts each planet as it looks, and gives Venus its radar ground', () => {
    for (const planet of PLANETS) {
      const [first] = PLANET_VIEWS[planet];
      expect(first?.caption).toBe(PLANET_PICTURES[planet].caption);
    }
    expect(PLANET_VIEWS.venus.map(({ key }) => key)).toEqual(['clouds', 'radar']);
    expect(planetView('venus', 'radar').map).toBe('textures/planets/venus-radar-2048.jpg');
    expect(planetView('venus', 'radar').caption).toContain('Magellan');
    // A key a planet does not have, or none, falls back to how it looks.
    expect(planetView('venus', '').key).toBe('clouds');
    expect(planetView('mars', 'radar').key).toBe('colour');
    expect(planetView('mercury', 'minerals').map).toBe('textures/planets/mercury-colour-2048.jpg');
    expect(planetView('jupiter', 'recent').caption).toContain('2024');
    expect(planetView('mars', 'height').map).toBe('textures/planets/mars-height-2048.jpg');
  });

  it('starts the Moon on its usual map, which the scene keeps', () => {
    const [first] = PLANET_VIEWS.moon;
    expect(first?.map).toBeNull();
    expect(first?.caption).toBe(MOON_CAPTION);
    expect(planetView('moon', 'radar').key).toBe('colour');
    expect(planetView('moon', 'height').map).toBe('textures/moon-height-2048.jpg');
    expect(planetView('moon', 'minerals').caption).toContain('Clementine');
  });
});

describe('planet pictures', () => {
  it('wrap the missions’ maps where one is used, and say whose they are', () => {
    const mapped = PLANETS.filter((planet) => PLANET_PICTURES[planet].map !== null);
    expect(mapped).toEqual(['mercury', 'mars', 'jupiter', 'saturn']);
    for (const planet of mapped) {
      expect(PLANET_PICTURES[planet].map).toBe(`textures/planets/${planet}-2048.jpg`);
      expect(PLANET_PICTURES[planet].caption).toMatch(/(NASA|USGS)[^.]*\.$/);
    }
    expect(MOON_CAPTION).toContain('NASA');
  });

  it('say so where the painted colours stand in', () => {
    expect(PLANET_PICTURES.venus.caption).toContain('clouds hide the ground');
    expect(PLANET_PICTURES.saturn.caption).toContain('not imaged, are filled');
  });

  it('give Uranus and Neptune a plain colour, nearly alike, and say whose it is (#1329)', () => {
    for (const planet of FAR_PLANETS) {
      expect(PLANET_PICTURES[planet].map).toBeNull();
      expect(PLANET_PICTURES[planet].caption).toContain('No map of the whole planet exists');
      expect(PLANET_PICTURES[planet].caption).toContain('[Irwin et al. (2024)](irwin2024)');
      expect(PLANET_VIEWS[planet]).toHaveLength(1);
      // One colour at every latitude.
      expect(colourAt(planet, 80)).toBe(colourAt(planet, -10));
    }
    expect(colourAt('uranus', 0)).not.toBe(colourAt('neptune', 0));
  });
});

describe('how the planets turn', () => {
  const AU = 149_597_870.7;
  /** Where on the planet the middle of its disc is, seen from Earth: east longitude, latitude. */
  const subEarth = (
    planet: 'mars' | 'jupiter',
    jdTT: number,
    ra: number,
    dec: number,
    au: number,
  ): [number, number] => {
    const r = Math.PI / 180;
    // From the planet toward Earth: the reverse of where Earth sees it.
    const v = [
      -Math.cos(dec * r) * Math.cos(ra * r),
      -Math.cos(dec * r) * Math.sin(ra * r),
      -Math.sin(dec * r),
    ];
    const { pole, prime, east } = bodyAxes(planet, jdTT, au * AU);
    const dot = (a: readonly number[]) => a.reduce((sum, x, i) => sum + x * (v[i] ?? 0), 0);
    const longitude = (((Math.atan2(dot(east), dot(prime)) / r) % 360) + 360) % 360;
    return [longitude, Math.asin(dot(pole)) / r];
  };
  // JPL Horizons, 2026-01-10 12:00 TT, from Earth's centre: RA, Dec (ICRF), distance, and the
  // sub-observer point (west longitude, as Horizons gives it for these planets).
  const jd = 2_461_051;

  it('turns Mars as JPL Horizons has it: the same face toward Earth', () => {
    const [longitude, latitude] = subEarth('mars', jd, 291.39973, -22.93598, 2.40246742);
    expect(longitude).toBeCloseTo(360 - 285.451899, 1);
    // Horizons gives the latitude planetodetic (to the flattened surface's normal), this one
    // planetocentric: they differ by a few tenths of a degree.
    expect(latitude).toBeCloseTo(-10.953252, 0);
  });

  it('turns Jupiter by System III, light time and all', () => {
    const [longitude, latitude] = subEarth('jupiter', jd, 111.37843, 22.24624, 4.23189956);
    expect(longitude).toBeCloseTo(360 - 327.390203, 1);
    expect(latitude).toBeCloseTo(1.589517, 0);
  });

  it('counts the light’s time: Jupiter some 20° less turned than at the moment itself', () => {
    const now = primeMeridian('jupiter', jd);
    const seen = primeMeridian('jupiter', jd, 4.23 * AU);
    expect((((now - seen) % 360) + 360) % 360).toBeGreaterThan(20);
    expect((((now - seen) % 360) + 360) % 360).toBeLessThan(22);
  });

  it('has Uranus turning backward in 17.2 hours, and Neptune forward in 16.0 (#1329)', () => {
    expect(primeMeridian('uranus', 2_451_545)).toBeCloseTo(203.81, 6);
    expect(primeMeridian('uranus', 2_451_546)).toBeCloseTo((203.81 - 501.1600928 + 720) % 360, 6);
    expect((360 / 501.1600928) * 24).toBeCloseTo(17.24, 2);
    // The report's W for Neptune, 249.978 − 0.48 sin N, with N = 357.85° at J2000.
    const swing = -0.48 * Math.sin((357.85 * Math.PI) / 180);
    expect(primeMeridian('neptune', 2_451_545)).toBeCloseTo(249.978 + swing, 3);
    expect((360 / 541.1397757) * 24).toBeCloseTo(15.97, 2);
  });

  it('has Venus turning backward, slowly', () => {
    expect(primeMeridian('venus', 2_451_545)).toBeCloseTo(160.2, 6);
    expect(primeMeridian('venus', 2_451_546)).toBeCloseTo(160.2 - 1.4813688, 6);
  });
});
