// @vitest-environment happy-dom
import { Vector3 } from 'three';
import { it, expect } from 'vitest';
import { LY_PER_KPC } from '../../astro/milkyWay';
import { sunInModel } from './galaxyPlacement';
import { flareCamera, MAGNETAR, SOURCE } from './flareGalaxy';
import { DISTANCE } from './flareTime';
import { DISC } from './windMap';

it('places the magnetar from the Sun along the catalogued sight line', () => {
  const v = new Vector3(...MAGNETAR).sub(new Vector3(...sunInModel(0)));
  expect(v.length() * LY_PER_KPC).toBeCloseTo(DISTANCE);
  expect((180 * Math.atan2(v.x, -v.y)) / Math.PI).toBeCloseTo(10);
  expect((180 * Math.asin(v.z / v.length())) / Math.PI).toBeCloseTo(-0.24);
});

it.each([
  [360, 740, 15, 98, 330],
  [1280, 720, 134, 67, 580],
])('aligns the Milky Way and wave at %i px', (w, h, x, y, side) => {
  const frame = new DOMRect(x, y, side, side / 1.2);
  const camera = flareCamera(frame, new DOMRect(0, 0, w, h));
  const drawn = (p: Vector3, u: number, v: number) => {
    p.project(camera);
    expect(Math.abs(((1 + p.x) * w) / 2 - (x + (side * u) / 480))).toBeLessThan(0.1);
    expect(Math.abs(((1 - p.y) * h) / 2 - (y + (side * v) / 480))).toBeLessThan(0.1);
  };
  drawn(new Vector3(...MAGNETAR), SOURCE.x, SOURCE.y);
  drawn(new Vector3(), DISC.x, DISC.y);
  drawn(new Vector3(...sunInModel(0)), DISC.x, DISC.sunY);
});
