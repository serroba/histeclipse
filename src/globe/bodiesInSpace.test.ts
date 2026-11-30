import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { planetRadius } from './planetLook';
import { Group, Mesh, Vector3 } from 'three';
import { createMoonEphemeris } from '../astro/moon';
import { julianDayNumber } from '../time/julianDay';
import { describe, expect, it, vi } from 'vitest';
import { apply, IDENTITY, type Matrix3 } from '../astro/matrix';
import { sceneFromKm } from './spaceFrame';
import { ALL_PLANETS } from '../astro/planets';
import type { Body } from '../state/viewState';
import { BodiesInSpace } from './bodiesInSpace';
import type { DwarfMeshes } from './dwarfMeshes';
import type { MoonMeshes } from './moonMeshes';
import type { PlanetMeshes } from './planetMeshes';
import type { SunMeshes } from './sunMeshes';

const EARTH_RADIUS_KM = 6378.137;
/** A quarter turn about the pole: x → y. */
const QUARTER: Matrix3 = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
];

function space() {
  const sun = new Mesh();
  const sunMeshes = {
    sun,
    place: vi.fn((position: Vector3) => sun.position.copy(position)),
  } as unknown as SunMeshes;
  const moon = new Mesh();
  const placePlanets = vi.fn<PlanetMeshes['place']>();
  const placeMoons = vi.fn<MoonMeshes['place']>();
  const planets = { place: placePlanets } as unknown as PlanetMeshes;
  const moonSystems = { place: placeMoons } as unknown as MoonMeshes;
  const dwarfs = { place: () => undefined } as unknown as DwarfMeshes;
  const orbits = new Group();
  // Every body its own mesh; the planets apart, as they are placed elsewhere.
  const made = new Map<string, Mesh>([
    ['sun', sun],
    ['moon', moon],
  ]);
  const meshes = new Proxy({} as Record<Body, Mesh>, {
    get: (_, key: string) => made.get(key) ?? made.set(key, new Mesh()).get(key),
  });
  const dataset: DOMStringMap = {};
  const earthUniforms = {};
  const sunPosition = new Vector3();
  const moonPosition = new Vector3();
  const bodies = new BodiesInSpace({
    sunMeshes,
    moon,
    planets,
    dwarfs,
    moonSystems,
    orbits,
    meshes,
    sunPosition,
    moonPosition,
    earthUniforms,
    dataset,
  });
  return {
    bodies,
    sun,
    moon,
    placePlanets,
    placeMoons,
    orbits,
    meshes,
    dataset,
    earthUniforms,
    sunPosition,
    moonPosition,
  };
}

const X = new Vector3(1, 0, 0);
const SUN_KM: [number, number, number] = [EARTH_RADIUS_KM * 1000, 0, 0];
const MOON_KM: [number, number, number] = [0, 0, EARTH_RADIUS_KM * 60];

describe('BodiesInSpace', () => {
  it('places the Sun, its orbits and the Moon, and shares where they are', () => {
    const world = space();
    world.bodies.place({
      earthFixedToJ2000: IDENTITY,
      sunKm: SUN_KM,
      moonKm: MOON_KM,
      planetsKm: null,
      jdTT: 2_451_545,
    });
    expect(world.sun.position.x).toBeCloseTo(1000);
    expect(world.sunPosition.equals(world.sun.position)).toBe(true);
    expect(world.orbits.position.equals(world.sun.position)).toBe(true);
    // J2000 +z is the scene's +y.
    expect(world.moon.position.y).toBeCloseTo(60);
    expect(world.moon.visible).toBe(true);
    expect(world.moonPosition.equals(world.moon.position)).toBe(true);
    expect(world.earthUniforms).toHaveProperty('moonRadius');
    expect(world.dataset).toMatchObject({ planets: 'off', space: 'moon' });
    expect(world.placePlanets).toHaveBeenCalledWith(
      null,
      world.sun.position,
      world.bodies.sunFrame,
      undefined,
    );
    expect(world.placeMoons).toHaveBeenCalledWith(
      2_451_545,
      null,
      world.sun.position,
      world.bodies.sunFrame,
    );
  });

  it('turns the Moon as it is, its near side to Earth but for its libration (#1465)', () => {
    const facing = (jdTT: number): { lon: number; off: number } => {
      const world = space();
      const moonKm = createMoonEphemeris(data, Moon).position(julianDayNumber(jdTT));
      world.bodies.place({
        earthFixedToJ2000: IDENTITY,
        sunKm: SUN_KM,
        moonKm,
        planetsKm: null,
        jdTT,
      });
      // The map's longitude 0 is +X in the Moon's own axes.
      const { rotation } = world.bodies.frame('moon');
      const toEarth = world.moon.position.clone().negate().normalize();
      // Earth in the Moon's own axes: x the near side's middle, scene −Z 90° east.
      const seen = toEarth.clone().applyQuaternion(rotation.clone().invert());
      return { lon: (Math.atan2(-seen.z, seen.x) * 180) / Math.PI, off: seen.angleTo(X) };
    };
    // Apollo 8's Earthrise: Earth stood some 8° east of the near side's middle (Meeus's
    // libration, as `moonOrientation.test.ts` checks it).
    expect(facing(2_440_215.5 + 16.66 / 24).lon).toBeCloseTo(7.9, 1);
    // Beyond ten thousand years, the Moon is turned straight at Earth.
    expect(facing(2_451_545 - 150 * 36_525).off).toBeLessThan(1e-6);
  });

  it('hides the Moon until its ephemeris loads, and places the planets and their moons', () => {
    const world = space();
    const planetsKm = Object.fromEntries(ALL_PLANETS.map((planet) => [planet, SUN_KM])) as never;
    world.bodies.place({
      earthFixedToJ2000: IDENTITY,
      sunKm: SUN_KM,
      moonKm: null,
      planetsKm,
      jdTT: 1,
    });
    expect(world.moon.visible).toBe(false);
    expect(world.dataset).toMatchObject({ planets: 'on', space: 'sun' });
    const [positions, , , turn] = world.placePlanets.mock.calls[0] ?? [];
    expect(Object.keys(positions ?? {})).toEqual([...ALL_PLANETS]);
    expect(turn).toEqual({ jdTT: 1, km: planetsKm });
    const [, around] = world.placeMoons.mock.calls[0] ?? [];
    expect(around?.jupiter).toBe(world.meshes.jupiter.position);
  });

  it('says how Earth turned since the last moment, from the second on', () => {
    const world = space();
    expect(world.bodies.turnSince({ earthFixedToJ2000: QUARTER, sunKm: SUN_KM })).toBeNull();
    world.bodies.place({
      earthFixedToJ2000: IDENTITY,
      sunKm: SUN_KM,
      moonKm: null,
      planetsKm: null,
      jdTT: 0,
    });
    const turn = world.bodies.turnSince({ earthFixedToJ2000: QUARTER, sunKm: SUN_KM });
    expect(turn).not.toBeNull();
    expect(world.bodies.turnSince({ earthFixedToJ2000: IDENTITY, sunKm: SUN_KM })).toEqual(
      IDENTITY,
    );
  });

  it('held to the Sun, turns as the Sun has moved too, so the Sun stays where it was seen (#998)', () => {
    const world = space();
    const sunThen: [number, number, number] = [1.5e8, 0, 0];
    world.bodies.place({
      earthFixedToJ2000: IDENTITY,
      sunKm: sunThen,
      moonKm: null,
      planetsKm: null,
      jdTT: 0,
    });
    // A month on, the Sun 30° further along the ecliptic, Earth's axes as they were.
    const angle = Math.PI / 6;
    const obliquity = (84_381.406 / 3600) * (Math.PI / 180);
    const sunNow: [number, number, number] = [
      1.5e8 * Math.cos(angle),
      1.5e8 * Math.sin(angle) * Math.cos(obliquity),
      1.5e8 * Math.sin(angle) * Math.sin(obliquity),
    ];
    expect(world.bodies.turnSince({ earthFixedToJ2000: IDENTITY, sunKm: sunNow })).toEqual(
      IDENTITY,
    );
    world.bodies.holdToSun(true);
    const turn = world.bodies.turnSince({ earthFixedToJ2000: IDENTITY, sunKm: sunNow });
    // A camera where the Sun was seen is carried to where the Sun is now.
    const carried = apply(turn ?? IDENTITY, sceneFromKm(sunThen));
    const target = sceneFromKm(sunNow);
    expect(Math.hypot(...carried.map((c, i) => c - (target[i] ?? 0)))).toBeLessThan(1e-6);
    world.bodies.holdToSun(false);
    expect(world.bodies.turnSince({ earthFixedToJ2000: IDENTITY, sunKm: sunNow })).toEqual(
      IDENTITY,
    );
  });

  it('gives each body its frame: the Moon turned to its map, the rest in J2000', () => {
    const world = space();
    world.bodies.place({
      earthFixedToJ2000: QUARTER,
      sunKm: SUN_KM,
      moonKm: MOON_KM,
      planetsKm: null,
      jdTT: 0,
    });
    expect(world.bodies.frame('moon').position).toBe(world.moon.position);
    expect(world.bodies.frame('moon').rotation.equals(world.moon.quaternion)).toBe(false);
    expect(world.bodies.frame('sun')).toEqual({
      position: world.sun.position,
      rotation: world.bodies.sunFrame,
    });
    expect(world.bodies.frame('mars').position).toBe(world.meshes.mars.position);
    expect(world.bodies.frame('io').rotation).toBe(world.bodies.sunFrame);
    expect(world.bodies.frame('earth').position.length()).toBe(0);
  });

  it('turns J2000 km into the scene, once a moment is shown', () => {
    const world = space();
    expect(world.bodies.spaceToScene()).toBeNull();
    world.bodies.place({
      earthFixedToJ2000: IDENTITY,
      sunKm: SUN_KM,
      moonKm: null,
      planetsKm: null,
      jdTT: 0,
    });
    const toScene = world.bodies.spaceToScene();
    expect(toScene?.([0, 0, EARTH_RADIUS_KM])).toEqual([0, 1, -0]);
  });

  it('says where a named body is for the layers: the Moon by its frame, a planet by its mesh', () => {
    const world = space();
    world.bodies.place({
      earthFixedToJ2000: IDENTITY,
      sunKm: SUN_KM,
      moonKm: MOON_KM,
      planetsKm: null,
      jdTT: 2_451_545,
    });
    const moon = world.bodies.named('moon');
    expect(moon.position.y).toBeCloseTo(60);
    expect(moon.radius).toBeCloseTo(1737.4 / EARTH_RADIUS_KM);
    expect(moon.shown).toBe(true);
    const mars = world.meshes.mars;
    mars.position.set(1, 2, 3);
    mars.visible = false;
    const named = world.bodies.named('mars');
    expect(named.position).toBe(mars.position);
    expect(named.rotation).toBe(mars.quaternion);
    expect(named.radius).toBe(planetRadius('mars'));
    expect(named.shown).toBe(false);
  });
});
