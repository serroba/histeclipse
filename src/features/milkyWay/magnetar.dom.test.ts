// @vitest-environment happy-dom
import type * as Three from 'three';
import {
  Vector3,
  type Scene,
  type OrthographicCamera,
  type ShaderMaterial,
  type Mesh,
} from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { flareScene } from './flareScene';
import { FLASH, flareMoment } from './flareTime';

const gpu = vi.hoisted(() => ({
  render: vi.fn<(scene: Scene, camera: OrthographicCamera) => void>(),
  release: vi.fn(),
}));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    setSize = vi.fn();
    render = gpu.render;
    dispose = vi.fn();
    forceContextLoss = gpu.release;
  },
}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('keeps the source on the Galaxy map if a second WebGL context is unavailable', () => {
  const scene = flareScene('/');
  scene.show(flareMoment(-180));
  expect(scene.figure.querySelector<HTMLElement>('.flare-star')?.hidden).toBe(true);
  expect(scene.figure.textContent).toContain('3D view unavailable');
  scene.show(flareMoment(0));
  expect(scene.figure.textContent).toContain('light speed');
  scene.release();
});

it('anchors the loops, releases the pulse, lands on the source and can rewind the same model', () => {
  const view = flareScene('/');
  view.show(flareMoment(0));
  expect(view.figure.querySelector('.flare-star canvas')).toBeNull();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as WebGL2RenderingContext);
  view.show(flareMoment(-180));
  const frame = gpu.render.mock.lastCall;
  if (!frame) throw new Error('Missing 3D frame');
  const [scene, camera] = frame;
  const field = scene.getObjectByProperty('type', 'LineSegments') as Three.LineSegments<
    Three.BufferGeometry,
    ShaderMaterial
  >;
  const halo = scene.children.find((object) => object.type === 'Mesh') as Mesh<
    Three.BufferGeometry,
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
  view.show(flareMoment(FLASH));
  const pulse = wave();
  expect(pulse).toBeGreaterThan(0.72);
  expect(twist()).toBeLessThan(initial);
  view.show(flareMoment(FLASH + 12));
  expect(wave()).toBeGreaterThan(pulse);
  expect(wave()).toBeLessThan(1.5);
  view.show(flareMoment(-20));
  expect(wave()).toBeLessThan(pulse);
  expect(twist()).toBe(0);
  expect(camera.view?.offsetX).toBeGreaterThan(0);
  expect(field.parent?.scale.x).toBeLessThan(0.5);
  view.show(flareMoment(-180));
  expect(twist()).toBe(initial);
  expect(wave()).toBe(0);
  expect(field.parent?.scale.x).toBe(0.72);
  view.release();
  expect(gpu.release).toHaveBeenCalledOnce();
  expect(view.figure.querySelector('.flare-star canvas')).toBeNull();
});
