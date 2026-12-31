// @vitest-environment happy-dom
import {
  Vector3,
  PerspectiveCamera,
  type LineSegments,
  type BufferGeometry,
  type ShaderMaterial,
  type Mesh,
  type Scene,
} from 'three';
import { expect, it, vi } from 'vitest';
import { magnetar } from './magnetar';
import { FLASH, flareMoment } from './flareTime';
import { RADII_PER_LIGHT_YEAR } from './galaxyViews';

it('follows the globe orbit and releases the pulse without moving the globe camera', () => {
  const orbit = new PerspectiveCamera(40, 1, 0.01, 1e16);
  const at = new Vector3(4e13, -2e12, 0);
  orbit.position.copy(at);
  orbit.position.z += 2500 * RADII_PER_LIGHT_YEAR;
  orbit.lookAt(at);
  const drawOver = vi.fn<(scene: Scene, camera: PerspectiveCamera) => void>();
  const view = magnetar({ camera: orbit, drawOver });
  const draw = (tick: number) => {
    view.draw(at, flareMoment(tick));
  };
  draw(-180);
  const frame = drawOver.mock.lastCall;
  if (!frame) throw new Error('Missing 3D frame');
  const [scene, camera] = frame;
  const field = scene.getObjectByProperty('type', 'LineSegments') as LineSegments<
    BufferGeometry,
    ShaderMaterial
  >;
  const halo = scene.children.find((object) => object.type === 'Mesh') as Mesh<
    BufferGeometry,
    ShaderMaterial
  >;
  const positions = field.geometry.getAttribute('position');
  const point = new Vector3();
  expect(point.fromBufferAttribute(positions, 0).length()).toBeCloseTo(1);
  expect(point.fromBufferAttribute(positions, 40).length()).toBeGreaterThan(1);
  expect(point.fromBufferAttribute(positions, 80).length()).toBeCloseTo(1);
  const wave = () => halo.material.uniforms['wave']?.value as number;
  const twist = () => field.material.uniforms['twist']?.value as number;
  expect(wave()).toBe(0);
  const initial = twist();
  draw(FLASH);
  const pulse = wave();
  expect(pulse).toBeGreaterThan(0.72);
  expect(twist()).toBeLessThan(initial);
  draw(FLASH + 12);
  expect(wave()).toBeGreaterThan(pulse);
  expect(wave()).toBeLessThanOrEqual(2);
  draw(-20);
  expect(wave()).toBeLessThan(pulse);
  expect(twist()).toBe(0);

  expect(field.parent?.scale.x).toBeLessThan(0.5);
  const shell = scene.children.at(-1);
  expect(shell?.visible).toBe(false);
  orbit.position.copy(at);
  orbit.position.x += 1.98e14;
  orbit.lookAt(at);
  draw(180);
  expect(shell?.visible).toBe(true);
  expect(camera.position.x).toBeGreaterThan(0);
  expect(camera.quaternion.angleTo(orbit.quaternion)).toBeCloseTo(0);
  expect(camera.position.z).toBe(0);
  expect(orbit.position.x).toBe(at.x + 1.98e14);
  draw(-180);
  expect(twist()).toBe(initial);
  expect(wave()).toBe(0);
  expect(shell?.visible).toBe(false);
  view.dispose();
});
