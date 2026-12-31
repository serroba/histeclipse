// @vitest-environment happy-dom
import { PerspectiveCamera, Group, Scene, Vector3 } from 'three';
import { it, expect, vi } from 'vitest';
import { LY_PER_KPC } from '../../astro/milkyWay';
import { sunInModel } from './galaxyPlacement';
import { MAGNETAR } from './flareGalaxy';
import type { LayerHost } from '../../globe/layerHost';
import { flareScene } from './flareScene';
import { DISTANCE, flareMoment } from './flareTime';

it('places the magnetar from the Sun along the catalogued sight line', () => {
  const v = new Vector3(...MAGNETAR).sub(new Vector3(...sunInModel(0)));
  expect(v.length() * LY_PER_KPC).toBeCloseTo(DISTANCE);
  expect((180 * Math.atan2(v.x, -v.y)) / Math.PI).toBeCloseTo(10);
  expect((180 * Math.asin(v.z / v.length())) / Math.PI).toBeCloseTo(-0.24);
});

function visit() {
  const container = document.createElement('div');
  Object.defineProperties(container, { clientWidth: { value: 800 }, clientHeight: { value: 800 } });
  const scene = new Scene();
  const galaxy = new Group();
  galaxy.name = 'galaxy';
  galaxy.scale.setScalar(4.8e12);
  galaxy.updateMatrix();
  scene.add(galaxy);
  const source = new Vector3(...MAGNETAR).applyMatrix4(galaxy.matrix);
  const camera = new PerspectiveCamera(40, 1, 0.001, 1e18);
  const frames: (() => void)[] = [];
  const drawOver = vi.fn();
  const view = flareScene(
    {
      scene,
      container,
      camera,
      afterRender: (fn: () => void) => frames.push(fn),
      drawOver,
      requestRender: vi.fn(),
    } as unknown as LayerHost,
    '/',
  );
  const orbit = (distance: number, angle: number) => {
    camera.position.copy(source);
    camera.position.z += distance;
    camera.rotation.z = angle;
    camera.updateMatrixWorld();
    for (const place of frames) place();
  };
  view.show(flareMoment(180));
  return { container, camera, orbit, view, drawOver };
}

it('keeps the source centred and moves the Solar System with the orbit', () => {
  const { container, orbit, view, drawOver } = visit();
  orbit(1.98e14, 0);
  const [sourceName, home] = container.querySelectorAll('text');
  const placed = (label: Element | undefined) => label?.getAttribute('transform');
  const initial = placed(home);
  expect(placed(sourceName)).toBe('translate(410 404)');
  expect(initial).toBeTruthy();
  orbit(1.98e14, Math.PI / 2);
  expect(placed(sourceName)).toBe('translate(410 404)');
  expect(placed(home)).not.toBe(initial);
  view.show(flareMoment(-180));
  orbit(3.71e12, 0);
  expect(container.querySelector('svg')?.style.display).toBe('none');
  view.release();
  orbit(3.71e12, 0);
  expect(drawOver).toHaveBeenCalledTimes(3);
  expect(container.children).toHaveLength(0);
});

it('keeps each label on its side through small movements around the centre', () => {
  const { container, camera, orbit, view } = visit();
  const sides = (offset: number) => {
    camera.setViewOffset(800, 800, -offset, 0, 800, 800);
    orbit(1.98e14, 0);
    return [...container.querySelectorAll('text')].map((node) => node.getAttribute('text-anchor'));
  };
  expect(sides(0)).toEqual(['start', 'start']);
  expect(sides(0.001)).toEqual(['start', 'start']);
  expect(sides(-0.001)).toEqual(['start', 'start']);
  expect(sides(40)).toEqual(['end', 'start']);
  expect(sides(-1)).toEqual(['end', 'start']);
  expect(sides(-40)).toEqual(['start', 'start']);
  view.release();
});
