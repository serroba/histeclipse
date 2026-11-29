import { describe, expect, it } from 'vitest';

import {
  isMoonBody,
  MOON_MAPS,
  MOON_RADIUS_KM,
  MOON_VIEWS,
  moonPlanet,
  moonRadius,
  moonFromEarthKm,
  moonsInView,
  pathMoments,
  primaryName,
} from './moonLook';
import { pickedView } from './planetLook';
import { EARTH_RADIUS_KM } from './spaceFrame';

describe('the moons drawn: whose they are and how big', () => {
  it('Given a body, Then only the planets’ moons count as moons, not ours', () => {
    expect(isMoonBody('titan')).toBe(true);
    expect(isMoonBody('moon')).toBe(false);
    expect(isMoonBody('saturn')).toBe(false);
  });

  it('Given a moon, Then it goes round its own planet', () => {
    expect(moonPlanet('deimos')).toBe('mars');
    expect(moonPlanet('callisto')).toBe('jupiter');
    expect(moonPlanet('iapetus')).toBe('saturn');
    expect(moonPlanet('miranda')).toBe('uranus');
    expect(moonPlanet('oberon')).toBe('uranus');
    expect(moonPlanet('triton')).toBe('neptune');
    expect(moonPlanet('proteus')).toBe('neptune');
    expect(moonPlanet('nereid')).toBe('neptune');
  });

  it('Given the body in view, Then the moons named are its own, or its planet’s', () => {
    expect(moonsInView('jupiter')).toBe('jupiter');
    expect(moonsInView('uranus')).toBe('uranus');
    expect(moonsInView('triton')).toBe('neptune');
    expect(moonsInView('venus')).toBeNull();
    expect(moonsInView('mars')).toBe('mars');
    expect(moonsInView('saturn')).toBe('saturn');
    expect(moonsInView('titan')).toBe('saturn');
    expect(moonsInView('earth')).toBeNull();
    expect(moonsInView('moon')).toBeNull();
  });

  it('Given Ganymede, Then its radius is in Earth radii, the scene’s unit', () => {
    expect(moonRadius('ganymede')).toBeCloseTo(MOON_RADIUS_KM.ganymede / EARTH_RADIUS_KM, 9);
    expect(MOON_RADIUS_KM.ganymede).toBeGreaterThan(MOON_RADIUS_KM.titan);
  });
});

describe('Pluto, drawn as the moons are, and Charon round it (#1329)', () => {
  const round = (planet: 'sun' | 'pluto' | 'neptune', axisKm: number, at: number) => ({
    planet,
    axisKm,
    eccentricity: 0,
    inclination: 0,
    longitude: [at, 1, 0] as [number, number, number],
    swings: [],
    pericentre: [0, 0] as [number, number],
    node: [0, 0] as [number, number],
    // The ICRF's own pole: longitude 90° puts a body along +X, 180° along +Y... of its plane.
    pole: [0, 90] as [number, number],
  });
  const orbits = {
    pluto: round('sun', 1000, 0),
    charon: round('pluto', 10, 0),
    triton: round('neptune', 5, 0),
  } as unknown as Parameters<typeof moonFromEarthKm>[2];

  it('Given Charon, Then it is placed from Pluto, itself placed from the Sun', () => {
    const sun = [7, 0, 0] as const;
    const pluto = moonFromEarthKm('pluto', 2451545, orbits, sun, () => null);
    const charon = moonFromEarthKm('charon', 2451545, orbits, sun, () => null);
    expect(Math.hypot((pluto?.[0] ?? 0) - 7, pluto?.[1] ?? 0, pluto?.[2] ?? 0)).toBeCloseTo(
      1000,
      6,
    );
    expect(
      Math.hypot(
        (charon?.[0] ?? 0) - (pluto?.[0] ?? 0),
        (charon?.[1] ?? 0) - (pluto?.[1] ?? 0),
        (charon?.[2] ?? 0) - (pluto?.[2] ?? 0),
      ),
    ).toBeCloseTo(10, 6);
  });

  it('Given a planet’s moon, Then it waits for the planet’s place, and for the orbits', () => {
    expect(moonFromEarthKm('triton', 2451545, orbits, [0, 0, 0], () => null)).toBeNull();
    expect(moonFromEarthKm('triton', 2451545, null, [0, 0, 0], () => [1, 2, 3])).toBeNull();
    const triton = moonFromEarthKm('triton', 2451545, orbits, [0, 0, 0], () => [100, 0, 0]);
    expect(Math.hypot((triton?.[0] ?? 0) - 100, triton?.[1] ?? 0, triton?.[2] ?? 0)).toBeCloseTo(
      5,
      6,
    );
  });

  it('Given what is in view, Then Pluto shows Charon’s path, and the Sun Pluto’s', () => {
    expect(moonPlanet('pluto')).toBe('sun');
    expect(moonPlanet('charon')).toBe('pluto');
    expect(moonsInView('pluto')).toBe('pluto');
    expect(moonsInView('charon')).toBe('pluto');
    expect(moonsInView('sun')).toBe('sun');
    expect(isMoonBody('pluto')).toBe(true);
  });

  it('Given a moon, Then what it goes round is named as a sentence has it', () => {
    expect(primaryName('pluto')).toBe('the Sun');
    expect(primaryName('charon')).toBe('Pluto');
    expect(primaryName('triton')).toBe('Neptune');
  });

  it('Given Pluto and Charon, Then each wears New Horizons’ map, sharper close up', () => {
    expect(MOON_MAPS.pluto?.map).toBe('textures/moons/pluto-2048.jpg');
    expect(MOON_MAPS.charon?.sharp).toBe('textures/moons/charon-4096.jpg');
    expect(MOON_MAPS.pluto?.caption).toContain('New Horizons');
    expect(MOON_RADIUS_KM.pluto).toBeGreaterThan(MOON_RADIUS_KM.charon * 1.9);
  });
});

describe('the moments a moon’s path is drawn through', () => {
  const orbit = {
    axisKm: 5_513_800,
    eccentricity: 0,
    inclination: 5,
    longitude: [100, 1, 0],
    swings: [],
    pericentre: [40, 0],
    node: [0, 0],
    pole: [270, 66.56],
  } satisfies Parameters<typeof pathMoments>[0];

  it('Given a round orbit, Then they are even in time across one lap', () => {
    const days = pathMoments(orbit, 2451545, 8).toSorted((a, b) => a - b);
    expect(days).toHaveLength(8);
    // A lap is 360 days, the moon 60° past its pericentre: the points fall every 45 days.
    for (const day of days) expect(day % 45).toBeCloseTo(days[0] ?? 0, 9);
    expect((days[7] ?? 0) - (days[0] ?? 0)).toBeCloseTo(315, 9);
  });

  it('Given a stretched orbit, Then they crowd in time where it whips past its planet', () => {
    const stretched: typeof orbit = { ...orbit, eccentricity: 0.75, longitude: [40, 1, 0] };
    // Now at its pericentre: the first point is now, the next only days on, not 45.
    const days = pathMoments(stretched, 2451545, 8);
    expect(days[0]).toBeCloseTo(0, 9);
    expect(days[1]).toBeCloseTo(360 * ((Math.PI / 4 - 0.75 * Math.SQRT1_2) / (2 * Math.PI)), 6);
    expect(days[1]).toBeLessThan(15);
    // Half way round the ellipse is half a lap on.
    expect(days[4]).toBeCloseTo(180, 9);
    // Years on, the pericentre still falls on a point: every moment within one lap ahead.
    for (const day of pathMoments(stretched, 2451545 + 1234.5, 64)) {
      expect(day).toBeGreaterThanOrEqual(0);
      expect(day).toBeLessThan(360);
    }
  });
});

describe('the maps Voyager 2 left of Uranus’s moons and Triton (#1376)', () => {
  it('Given Uranus’s moons, Then each wears its mosaic at its own 1440 pixels, no sharper', () => {
    for (const moon of ['miranda', 'ariel', 'umbriel', 'titania', 'oberon'] as const) {
      expect(MOON_MAPS[moon]?.map).toBe(`textures/moons/${moon}-1440.jpg`);
      expect(MOON_MAPS[moon]?.sharp).toBeNull();
      expect(MOON_MAPS[moon]?.caption).toContain('never seen, is black');
    }
  });

  it('Given Triton, Then its colour map sharpens close up, and says its colours are not exact', () => {
    expect(MOON_MAPS.triton?.map).toBe('textures/moons/triton-2048.jpg');
    expect(MOON_MAPS.triton?.sharp).toBe('textures/moons/triton-4096.jpg');
    expect(MOON_MAPS.triton?.caption).toContain('not exactly');
  });

  it('Given Proteus and Nereid, Then they keep a plain colour', () => {
    expect(MOON_MAPS.proteus).toBeUndefined();
    expect(MOON_MAPS.nereid).toBeUndefined();
  });
});

describe('Titan by more than one light', () => {
  it('Given Titan, Then its usual view is its near-infrared map, then radar, then its haze', () => {
    const views = MOON_VIEWS.titan ?? [];
    expect(views.map(({ key }) => key)).toEqual(['infrared', 'radar', 'haze']);
    expect(pickedView(views, 'look').map).toBe(MOON_MAPS.titan?.map);
    expect(pickedView(views, 'radar').sharp).toBe('textures/moons/titan-radar-4096.jpg');
    // As it looks: no map, its painted colour.
    expect(pickedView(views, 'haze').map).toBeNull();
  });

  it('Given a moon seen by one light only, Then it has no Light switch', () => {
    expect(MOON_VIEWS.europa).toBeUndefined();
  });
});
