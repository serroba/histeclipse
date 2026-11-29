import { readFileSync } from 'node:fs';

import { Quaternion, Scene, Texture, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { dwarfPosition, loadDwarfPlanets } from '../astro/dwarfPlanets';
import { sunPositionJ2000 } from '../astro/precession';
import type { JulianDay } from '../time/julianDay';
import { createDwarfMeshes } from './dwarfMeshes';
import { dwarfAxes } from './dwarfLook';
import { EARTH_RADIUS_KM, toScene } from './spaceFrame';

const file = readFileSync('public/data/dwarf-planets.json', 'utf8');
const orbits = await loadDwarfPlanets('dwarf-planets.json', () =>
  Promise.resolve(new Response(file)),
);
const IDENTITY = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;
const JD = 2457217.99; // 14 July 2015, New Horizons at Pluto

describe('the dwarf planets as bodies in space (#1329)', () => {
  it('Given no orbits yet, Then Pluto is hidden, and not ready', () => {
    const dwarfs = createDwarfMeshes(new Scene());
    dwarfs.place(JD, {
      sunKm: [0, 0, 0],
      toEarthFixed: IDENTITY,
      sun: new Vector3(),
      j2000ToScene: new Quaternion(),
    });
    expect(dwarfs.meshes.pluto.visible).toBe(false);
    expect(dwarfs.ready()).toBe(false);
  });

  it('Given its orbit and the Sun, Then Pluto is where its orbit puts it from the Sun', () => {
    const dwarfs = createDwarfMeshes(new Scene());
    const sunKm = sunPositionJ2000(JD as JulianDay);
    dwarfs.place(JD, {
      sunKm,
      toEarthFixed: IDENTITY,
      sun: new Vector3(),
      j2000ToScene: new Quaternion(),
    });
    dwarfs.setOrbits(orbits);
    expect(dwarfs.ready()).toBe(true);
    const pluto = dwarfs.meshes.pluto;
    expect(pluto.visible).toBe(true);
    const [hx, hy, hz] = dwarfPosition(orbits.pluto, JD);
    const expected = new Vector3(
      ...toScene([sunKm[0] + hx, sunKm[1] + hy, sunKm[2] + hz]),
    ).divideScalar(EARTH_RADIUS_KM);
    expect(pluto.position.distanceTo(expected) / expected.length()).toBeLessThan(1e-9);
    // Some 32 AU from Earth then.
    expect((pluto.position.length() * EARTH_RADIUS_KM) / 1.496e8).toBeCloseTo(32, 0);
  });

  it('Given the moment, Then Pluto is turned as the IAU has it, its north up its pole', () => {
    const dwarfs = createDwarfMeshes(new Scene());
    dwarfs.setOrbits(orbits);
    dwarfs.place(JD, {
      sunKm: [0, 0, 0],
      toEarthFixed: IDENTITY,
      sun: new Vector3(),
      j2000ToScene: new Quaternion(),
    });
    const pluto = dwarfs.meshes.pluto;
    const { pole, prime } = dwarfAxes('pluto', JD, pluto.position.length() * EARTH_RADIUS_KM);
    const north = new Vector3(0, 1, 0).applyQuaternion(pluto.quaternion);
    const zero = new Vector3(1, 0, 0).applyQuaternion(pluto.quaternion);
    expect(north.distanceTo(new Vector3(...toScene(pole)))).toBeLessThan(1e-9);
    expect(zero.distanceTo(new Vector3(...toScene(prime)))).toBeLessThan(1e-9);
  });

  it('Given its path asked for, Then it is drawn round the Sun once placed, and counted', () => {
    const dwarfs = createDwarfMeshes(new Scene());
    dwarfs.showPaths(true);
    expect(dwarfs.pathsShown()).toBe(0);
    dwarfs.setOrbits(orbits);
    dwarfs.place(JD, {
      sunKm: [0, 0, 0],
      toEarthFixed: IDENTITY,
      sun: new Vector3(5, 0, 0),
      j2000ToScene: new Quaternion(),
    });
    expect(dwarfs.pathsShown()).toBe(1);
    dwarfs.showPaths(false);
    expect(dwarfs.pathsShown()).toBe(0);
    dwarfs.showPaths(true);
    expect(dwarfs.pathsShown()).toBe(1);
    dwarfs.place(JD, null);
    expect(dwarfs.meshes.pluto.visible).toBe(false);
    expect(dwarfs.pathsShown()).toBe(0);
  });

  it('Given its map and then none, Then it wears the map, then its colour again', () => {
    const dwarfs = createDwarfMeshes(new Scene());
    const material = dwarfs.meshes.pluto.material as unknown as {
      uniforms: { map: { value: Texture } };
    };
    const colour = material.uniforms.map.value;
    const map = new Texture();
    dwarfs.setMap('pluto', map);
    expect(material.uniforms.map.value).toBe(map);
    dwarfs.setMap('pluto', null);
    expect(material.uniforms.map.value).toBe(colour);
  });
});
