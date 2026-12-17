import { PerspectiveCamera, Raycaster, Sphere, Vector2, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { horizonPart } from './horizon';
import { earthDisc } from './labelWrites';

function setup(width = 1200, height = 800) {
  const camera = new PerspectiveCamera(40, width / height, 0.0001, 2e15);
  camera.position.set(0, 0, 3);
  camera.updateMatrixWorld();
  const invalidate = vi.fn();
  const part = horizonPart({ camera, invalidate });
  part.resize(width, height);
  return { camera, part, invalidate };
}

it('leaves an ordinary frame alone and only asks for a fresh frame when depth changes', () => {
  const { camera, part, invalidate } = setup();
  const lens = camera.projectionMatrix.clone();
  part.setHorizon(-1);
  expect(part.active).toBe(false);
  expect(part.beforeRender()).toBe(false);
  part.afterRender();
  expect(camera.projectionMatrix).toEqual(lens);
  expect(invalidate).not.toHaveBeenCalled();
  part.setHorizon(1.1);
  part.setHorizon(1);
  expect(part.active).toBe(true);
  expect(invalidate).toHaveBeenCalledTimes(1);
  part.setHorizon(0);
  expect(invalidate).toHaveBeenCalledTimes(2);
});

it.each([
  [0, 0, 3, 1280, 740],
  [0, 1, 4.5, 389, 826],
  [0, -1, 1.008, 393, 852],
  [1, 0.6, 8, 1024, 1100],
] as const)(
  'keeps the target above the horizon from direction (%s, %s) at %s radii',
  (x, y, d, width, height) => {
    const { camera, part } = setup(width, height);
    const site = new Vector3(x, y, y === 0 ? 1 : 0).normalize();
    camera.position.copy(site).multiplyScalar(d);
    if (Math.abs(y) === 1) camera.up.set(0, 0, 1);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, -35, 45, width, height);
    camera.updateMatrixWorld();
    const saved = camera.clone();
    const view = camera.view;
    for (const depth of [0.25, 0.5, 1, 0.5, 0]) {
      part.setHorizon(depth);
      part.beforeRender();
      const pin = site.clone().project(camera);
      expect((pin.x * width) / 2).toBeCloseTo(35 * (1 - depth));
      expect(((1 - pin.y) * height) / 2).toBeCloseTo(
        (height / 2 - 45) * (1 - depth) + height * 0.82 * depth,
      );
      const disc = earthDisc(camera, width, height);
      if (depth === 1) {
        expect(disc.y - disc.radius).toBeCloseTo(0.67 * height);
        expect(disc.radius / height).toBeCloseTo(1.05 * (3 / d) ** 0.2);
      }
      expect(site.dot(camera.position)).toBeGreaterThan(1);
      part.afterRender();
      expect(camera.view).toBe(view);
      expect(camera.view).toEqual(saved.view);
      expect(camera.zoom).toBe(saved.zoom);
      expect(camera.position).toEqual(saved.position);
      expect(camera.quaternion.toArray()).toEqual(saved.quaternion.toArray());
      expect(camera.projectionMatrix).toEqual(saved.projectionMatrix);
      expect(camera.matrixWorldInverse).toEqual(saved.matrixWorldInverse);
    }
  },
);

it('raycasts taps against the frame on screen after restoring the orbit camera', () => {
  const { camera, part } = setup();
  expect(part.pickCamera).toBe(camera);
  const raycaster = new Raycaster();
  const surface = new Sphere(new Vector3(), 1);
  for (const depth of [0.25, 1]) {
    part.setHorizon(depth);
    part.beforeRender();
    part.afterRender();
    raycaster.setFromCamera(new Vector2(0, -0.64 * depth), part.pickCamera);
    const hit = raycaster.ray.intersectSphere(surface, new Vector3());
    expect(hit?.distanceTo(new Vector3(0, 0, 1))).toBeCloseTo(0);
  }
  part.setHorizon(0);
  part.beforeRender();
  part.afterRender();
  expect(part.pickCamera).toBe(camera);
});

it('uses the current viewport and pose even when changed between drawing and restoration', () => {
  const { camera, part } = setup();
  part.setHorizon(1);
  expect(part.active).toBe(true);
  part.resize(0, 800);
  part.beforeRender();
  expect(camera.view).toBeNull();
  part.resize(480, 0);
  part.beforeRender();
  expect(camera.view).toBeNull();
  part.resize(480, 820);
  camera.position.z = 1;
  part.beforeRender();
  expect(camera.view).toBeNull();
  camera.position.z = 4;
  part.beforeRender();
  expect(camera.view?.fullWidth).toBe(480);
  part.setHorizon(0);
  part.afterRender();
  expect(camera.position.z).toBe(4);
  expect(camera.view).toBeNull();
});
