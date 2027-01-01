import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { IDENTITY } from '../../../astro/matrix';
import { CAMERA_DISTANCE_RANGE } from '../../../state/viewState';
import { lightCamera, lightFromWhere, pathPlane } from './lightCamera';

it('watches from as far out as the view goes, the source to the right of home', () => {
  const camera = lightCamera('mom-z14', IDENTITY);
  expect(camera.distance).toBeCloseTo(CAMERA_DISTANCE_RANGE.max, -17);
  const { latitude, longitude } = camera.target;
  const [north, east] = [latitude, longitude].map((angle) => (angle * Math.PI) / 180);
  const out = new Vector3(
    Math.cos(north ?? 0) * Math.cos(east ?? 0),
    Math.cos(north ?? 0) * Math.sin(east ?? 0),
    Math.sin(north ?? 0),
  );
  const way = lightFromWhere('mom-z14');
  const right = new Vector3(0, 0, 1).cross(out).normalize();
  expect(way.dot(right)).toBeGreaterThan(0.9);
  expect(Math.abs(way.dot(out))).toBeLessThan(0.05);
});

it('draws one ray of the oldest light, along the line of the galaxy it opens with', () => {
  expect(lightFromWhere('cmb').angleTo(lightFromWhere('mom-z14'))).toBeLessThan(0.001);
  expect(lightFromWhere('cmb').length()).toBeCloseTo(1, 12);
});

it('has a plane for any path, from over the pole too', () => {
  for (const along of [lightFromWhere('3c-273'), new Vector3(0, 0, 1), new Vector3(0, 0, -1)]) {
    const { across } = pathPlane(along);
    expect(across.length()).toBeCloseTo(1, 12);
    expect(across.dot(along)).toBeCloseTo(0, 12);
  }
});
