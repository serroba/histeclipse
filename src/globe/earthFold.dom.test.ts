// @vitest-environment happy-dom
import {
  Mesh,
  Object3D,
  PerspectiveCamera,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
} from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { Stage } from '../stage/stage';
import type { GlobeCamera } from '../state/viewState';
import { bendOf, bendPoint, projectGround } from './earthBend';
import { installEarthFold } from './earthFold';
import { geoToVector } from './geo';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup(reduced = false) {
  let time = 0;
  let next: FrameRequestCallback | undefined;
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => {
    next = draw;
    return 1;
  });
  vi.spyOn(performance, 'now').mockImplementation(() => time);
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  Object.defineProperty(canvas, 'clientHeight', { value: 400 });
  const camera = new PerspectiveCamera(35, 1, 0.01, 100);
  camera.position.set(3, 0, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const render = vi.fn();
  const renderer = { domElement: canvas, setSize: vi.fn(), render, dispose: vi.fn() };
  const stage = new Stage(container, { camera, renderer, styleSize: false });
  const sphere = new SphereGeometry();
  const fold = new Vector4(0, 0, 0, 0);
  const earth = new Mesh(sphere, new ShaderMaterial({ uniforms: { earthFold: { value: fold } } }));
  const atmosphere = new Object3D();
  const pin = new Object3D();
  const tile = new Object3D();
  const unrolling = new Object3D();
  const shell = new Object3D();
  const moon = new Object3D();
  const off = new Object3D();
  off.visible = false;
  pin.position.set(1, 0, 0);
  tile.userData['earthTile'] = true;
  unrolling.userData['unrolls'] = true;
  earth.add(tile, unrolling, shell, pin);
  stage.scene.add(earth, atmosphere, moon, off);
  const place = vi.fn<(camera: GlobeCamera) => void>();
  const control = installEarthFold(stage, {
    container,
    earth,
    atmosphere,
    pin,
    rig: { place },
    picking: { pickGround: vi.fn() },
    tiled: false,
  });
  const progress = vi.fn();
  control.watch(progress);
  stage.start(true);
  function frame(ms: number) {
    time += ms;
    const callback = next;
    next = undefined;
    if (!callback) throw new Error('No frame scheduled');
    callback(time);
  }
  return {
    frame,
    control,
    stage,
    earth,
    sphere,
    camera,
    fold,
    pin,
    tile,
    unrolling,
    shell,
    moon,
    atmosphere,
    off,
    render,
    canvas,
    place,
    progress,
  };
}

it('holds the site steady, reverses mid-flight, and restores the sphere and shell visibility', () => {
  const w = setup();
  w.control.change(1, false);
  w.render.mockImplementationOnce(() => {
    expect(w.tile.visible).toBe(true);
    expect(w.unrolling.visible).toBe(true);
    expect(w.pin.visible).toBe(true);
    expect(w.pin.position.x).toBeCloseTo(1.004);
    expect([w.moon, w.atmosphere, w.shell].every((o) => !o.visible)).toBe(true);
  });
  w.frame(400);
  expect(w.fold.x).toBeCloseTo(0.5);
  expect(bendOf(w.camera)).toBe(w.fold);
  expect(w.earth.geometry).not.toBe(w.sphere);
  expect(w.pin.position.x).toBe(1);
  expect(w.off.visible).toBe(false);
  expect(w.moon.visible && w.atmosphere.visible && w.shell.visible).toBe(true);
  w.control.change(0, false);
  w.frame(200);
  expect(w.fold.x).toBeCloseTo(0.14645);
  w.frame(220);
  expect(w.earth.geometry).toBe(w.sphere);
  expect(bendOf(w.camera)).toBeUndefined();
  expect(w.progress).toHaveBeenLastCalledWith(0, 0);
  w.stage.dispose();
});

it('snaps with reduced motion and routes pan keys only on the map', () => {
  const w = setup(true);
  const right = () => w.canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  right();
  expect(w.place).not.toHaveBeenCalled();
  w.control.change(1, false);
  w.frame(10);
  expect(w.canvas.tabIndex).toBe(0);
  expect(w.fold.x).toBe(1);
  right();
  const camera = w.place.mock.calls[0]?.[0];
  expect(camera?.distance).toBe(3);
  expect(camera?.target.latitude).toBe(0);
  expect(camera?.target.longitude).toBeGreaterThan(0);
  w.control.change(0, false);
  w.frame(10);
  expect(w.canvas.hasAttribute('aria-label')).toBe(false);
  w.stage.dispose();
});

it('hides a far-side pin until the horizon opens, restoring its exact position after drawing', () => {
  const w = setup();
  w.pin.position.set(-1, 0, 0);
  w.control.change(0.1, true);
  w.render.mockImplementationOnce(() => {
    expect(w.pin.visible).toBe(false);
  });
  w.frame(12);
  expect(w.pin.visible).toBe(true);
  expect(w.pin.position.toArray()).toEqual([-1, 0, 0]);
  w.pin.visible = false;
  w.control.change(1, false);
  w.frame(810);
  expect(w.fold.x).toBe(1);
  expect(w.pin.visible).toBe(false);
  w.stage.dispose();
  expect(bendOf(w.camera)).toBeUndefined();
});

it('projects the same point at the centre and on either side of the antimeridian', () => {
  const w = setup();
  const site = new Vector3(1, 0, 0);
  expect(projectGround(site, w.camera)).toBe(true);
  expect(site.x).toBeCloseTo(0);
  expect(projectGround(new Vector3(-1, 0, 0), w.camera)).toBe(false);
  const radians = Math.PI / 180;
  for (const f of [0, 0.4, 0.999, 1]) {
    const fold = new Vector4(f, 179 * radians, 45 * radians, 2);
    const point = new Vector3(...geoToVector({ latitude: 45, longitude: 179 }));
    expect(projectGround(point, w.camera, fold)).toBe(true);
    expect(point.length()).toBeCloseTo(Math.abs(point.z));
    const east = new Vector3(...geoToVector({ latitude: 46, longitude: -179 }));
    expect(bendPoint(east, fold)).toBe(true);
    expect(east.x).toBeGreaterThan(0);
    expect(east.x).toBeLessThan(0.036);
    if (f === 1) {
      expect(east.x).toBeCloseTo(2 * radians);
      expect(east.y).toBeCloseTo(radians);
      expect(east.z).toBe(-2);
    }
  }
  w.stage.dispose();
});
