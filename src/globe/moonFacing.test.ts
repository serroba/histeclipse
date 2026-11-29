import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { faceEachOther, FACES_ITS_MOON } from './moonFacing';

const axis = (turn: Quaternion, x: number, y: number, z: number): Vector3 =>
  new Vector3(x, y, z).applyQuaternion(turn);

describe('how a moon is turned to what it goes round', () => {
  it('Given a moon going anticlockwise about +Y, Then its 0° faces its planet, north up', () => {
    const moon = new Quaternion();
    faceEachOther(new Vector3(10, 0, 0), new Vector3(10, 0, -0.01), moon);
    // Longitude 0 (+X) towards the planet, at the origin; north (+Y) up the orbit's pole.
    expect(axis(moon, 1, 0, 0).distanceTo(new Vector3(-1, 0, 0))).toBeLessThan(1e-9);
    expect(axis(moon, 0, 1, 0).distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-9);
    // Its +Z leads: the way it is going.
    expect(axis(moon, 0, 0, 1).distanceTo(new Vector3(0, 0, -1))).toBeLessThan(1e-9);
  });

  it('Given one going the other way round, Then its north is the other pole', () => {
    const moon = new Quaternion();
    faceEachOther(new Vector3(10, 0, 0), new Vector3(10, 0, 0.01), moon);
    expect(axis(moon, 0, 1, 0).distanceTo(new Vector3(0, -1, 0))).toBeLessThan(1e-9);
    expect(axis(moon, 1, 0, 0).distanceTo(new Vector3(-1, 0, 0))).toBeLessThan(1e-9);
  });

  it('Given Pluto and Charon, Then each faces the other, north the same way (#1329)', () => {
    expect(FACES_ITS_MOON).toEqual({ pluto: 'charon' });
    const charon = new Quaternion();
    const pluto = new Quaternion();
    faceEachOther(new Vector3(0, 3, 4), new Vector3(0.01, 3, 4), charon, pluto);
    const towardPluto = new Vector3(0, -3, -4).normalize();
    expect(axis(charon, 1, 0, 0).distanceTo(towardPluto)).toBeLessThan(1e-9);
    expect(axis(pluto, 1, 0, 0).distanceTo(towardPluto.clone().negate())).toBeLessThan(1e-9);
    expect(axis(pluto, 0, 1, 0).distanceTo(axis(charon, 0, 1, 0))).toBeLessThan(1e-9);
    // Neither is mirrored: each is a turn (x × y = z).
    for (const turn of [charon, pluto]) {
      const z = axis(turn, 1, 0, 0).cross(axis(turn, 0, 1, 0));
      expect(z.distanceTo(axis(turn, 0, 0, 1))).toBeLessThan(1e-9);
    }
  });
});
