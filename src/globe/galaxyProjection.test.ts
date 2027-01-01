import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { equatorial, KM_PER_MLY, projection } from './galaxyProjection';
import { EARTH_RADIUS_KM, sceneFromKm } from './spaceFrame';

function host(clientWidth = 800, clientHeight = 600) {
  return {
    container: { clientWidth, clientHeight } as HTMLElement,
    camera: new PerspectiveCamera(90, clientWidth / Math.max(1, clientHeight), 0.1, 100),
    spaceToScene: () => sceneFromKm,
  };
}

describe('galaxy coordinates', () => {
  it('uses the light travel distance in a million Julian years', () => {
    const km = 299_792.458 * 86_400 * 365.25 * 1_000_000;
    expect(KM_PER_MLY / km).toBeCloseTo(1, 14);
  });

  it('measures right ascension from +X toward +Y and declination toward +Z', () => {
    expect(equatorial(0, 0, 2).toArray()).toEqual([2, 0, 0]);
    expect(equatorial(90, 0, 2).distanceTo(new Vector3(0, 2, 0))).toBeCloseTo(0, 12);
    expect(equatorial(250, 90, 2).distanceTo(new Vector3(0, 0, 2))).toBeCloseTo(0, 12);
    const south = equatorial(135, -30, 2);
    expect(south.length()).toBeCloseTo(2, 12);
    expect(south.z).toBeCloseTo(-1, 12);
    expect(south.x).toBeCloseTo(-south.y, 12);
  });
});

describe('projecting galaxies through the globe camera', () => {
  it('waits for the scene transform and a non-empty viewport', () => {
    expect(projection({ ...host(), spaceToScene: () => null })).toBeNull();
    expect(projection(host(0, 600))).toBeNull();
    expect(projection(host(800, 0))).toBeNull();
  });

  it('skips points at the eye plane and behind the observer', () => {
    const view = projection(host());
    expect(view?.project(new Vector3(1, 0, 1))).toBeNull();
    expect(view?.project(equatorial(270, 0, 5))).toBeNull();
  });

  it('keeps angular positions beyond the globe far plane and halves the scale at twice the depth', () => {
    // With 90° vertical field of view, one million light-years at a depth of five spans 300 / 5 pixels.
    const view = projection(host());
    const point = new Vector3(1, 5, 1);
    const near = view?.project(point);
    const far = view?.project(point.clone().multiplyScalar(2));
    expect(near?.x).toBeCloseTo(460, 9);
    expect(near?.y).toBeCloseTo(240, 9);
    expect(near?.scale).toBeCloseTo(60, 9);
    expect(far?.x).toBeCloseTo(460, 9);
    expect(far?.y).toBeCloseTo(240, 9);
    expect(far?.scale).toBeCloseTo(30, 9);
  });

  it('matches Three.js after moving and turning a portrait camera with an off-centre viewport', () => {
    const globe = host(360, 800);
    const { camera } = globe;
    camera.setViewOffset(360, 800, 20, 120, 360, 800);
    camera.position.set(KM_PER_MLY / EARTH_RADIUS_KM, 0, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const view = projection(globe);
    expect(view).toMatchObject({ width: 360, height: 800 });
    const centre = view?.project(new Vector3());
    expect(centre?.x).toBeCloseTo(160, 9);
    expect(centre?.y).toBeCloseTo(280, 9);
    expect(centre?.scale).toBeCloseTo(400, 9);

    const galaxy = equatorial(125, -10, 0.2);
    const { x, y, z } = galaxy.clone().multiplyScalar(KM_PER_MLY);
    const projected = new Vector3(...sceneFromKm([x, y, z])).project(camera);
    const pixel = view?.project(galaxy);
    expect(pixel?.x).toBeCloseTo((1 + projected.x) * 180, 9);
    expect(pixel?.y).toBeCloseTo((1 - projected.y) * 400, 9);
  });

  it('draws space as it was spaced then, or held at today’s spacing', () => {
    const then = projection(host(), 7);
    const held = projection(host(), 7, true);
    expect(then?.stretch).toBeCloseTo(0.57, 2);
    expect(then?.horizonMly).toBeCloseTo(21_200, -2);
    expect(held).toMatchObject({ stretch: 1, closer: 1 });
    expect(held?.horizonMly).toBeCloseTo((then?.horizonMly ?? 0) / (then?.stretch ?? 1), 6);
  });
});
