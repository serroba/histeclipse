// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { PerspectiveCamera } from 'three';
import { neighbourhood } from './neighbourhood';
import { sightOf } from './sight';

it('projects neighbours from the moving eye, measuring their labels from the fixed star', () => {
  const host = document.createElement('div');
  const go = vi.fn();
  const space = neighbourhood(
    host,
    {
      count: 3,
      positions: new Float32Array([30, 0, 0, 60, 0, 0, 30, -500, 0]),
      absolute: new Float32Array([1, 2, 3]),
      colours: new Float32Array(9).fill(1),
    },
    new Map([
      [0, 'Target'],
      [1, 'Neighbour'],
      [2, 'Behind'],
    ]),
    go,
  );
  const system = { name: 'Target', hip: 1, index: 0, parallax: 108.72, planets: [] };
  const field = space.build(system);
  const sight = sightOf({ system, focus: 'star', outside: 'Constellation', linear: false }, 1.5);
  space.measure(sight);
  const camera = new PerspectiveCamera(38, 1.5, 0.001, 300);
  const marks = host.querySelector('.space-markers');
  Object.defineProperties(marks, { clientWidth: { value: 900 }, clientHeight: { value: 600 } });
  function draw(distance: number) {
    camera.position.z = distance;
    camera.updateMatrixWorld();
    space.update(camera, distance);
    space.label(camera, 18);
  }
  const left = (name: string) =>
    Number.parseFloat(host.querySelector<HTMLElement>(name)?.style.left ?? '');
  draw(sight.limit);
  expect(space.departure(camera)?.lightYears).toBeCloseTo(sight.lightYears?.(sight.limit) ?? 0);
  expect(marks?.textContent).toContain('Our Sun≈ 30 ly');
  expect(marks?.textContent).toContain('Neighbour≈ 30 ly');
  expect(marks?.textContent).not.toMatch(/Behind|Target/);
  const x = left('.space-neighbour');
  expect(x).toBeGreaterThan(450);
  expect(left('.space-sun')).toBeCloseTo(900 - x);
  draw(sight.limit * 0.92);
  expect(left('.space-neighbour')).toBeGreaterThan(x);
  expect(marks?.textContent).toContain('Neighbour≈ 30 ly');
  host.querySelector<HTMLButtonElement>('.space-target')?.click();
  expect(go).toHaveBeenCalledWith(sight.reach);
  draw(sight.reach);
  expect(host.querySelector<HTMLElement>('.exo-space')?.hidden).toBe(true);
  field.geometry.dispose();
  field.material.dispose();
});
