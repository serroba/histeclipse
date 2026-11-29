import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { faceItsPlanet } from './moonFacing';

const axis = (turn: Quaternion, x: number, y: number, z: number): Vector3 =>
  new Vector3(x, y, z).applyQuaternion(turn);

describe('how a moon is turned to what it goes round', () => {
  it('Given a moon going anticlockwise about +Y, Then its 0° faces its planet, north up', () => {
    const moon = new Quaternion();
    faceItsPlanet(new Vector3(10, 0, 0), new Vector3(10, 0, -0.01), moon);
    // Longitude 0 (+X) towards the planet, at the origin; north (+Y) up the orbit's pole.
    expect(axis(moon, 1, 0, 0).distanceTo(new Vector3(-1, 0, 0))).toBeLessThan(1e-9);
    expect(axis(moon, 0, 1, 0).distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-9);
    // Its +Z leads: the way it is going.
    expect(axis(moon, 0, 0, 1).distanceTo(new Vector3(0, 0, -1))).toBeLessThan(1e-9);
  });

  it('Given one going the other way round, Then its north is the other pole, not mirrored', () => {
    const moon = new Quaternion();
    faceItsPlanet(new Vector3(0, 3, 4), new Vector3(0.01, 3, 4), moon);
    expect(axis(moon, 1, 0, 0).distanceTo(new Vector3(0, -3, -4).normalize())).toBeLessThan(1e-9);
    const z = axis(moon, 1, 0, 0).cross(axis(moon, 0, 1, 0));
    expect(z.distanceTo(axis(moon, 0, 0, 1))).toBeLessThan(1e-9);
  });
});
