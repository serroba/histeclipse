// @vitest-environment happy-dom
import { Group, type Mesh, type RingGeometry } from 'three';
import { expect, it } from 'vitest';

import { R0_KPC } from '../../astro/milkyWay';
import { WIND_IDS, WINDS } from '../../data/galaxyWinds';
import { windMap } from './windMap';

/** How far from the middle the points of the circle and the ruler lie, nearest and farthest. */
function spans(group: Group, name: string): { nearest: number; farthest: number } {
  const mesh = group.getObjectByName(name) as Mesh;
  const ends = mesh.geometry.getAttribute('instanceStart');
  const last = mesh.geometry.getAttribute('instanceEnd');
  const radii = [ends, last].flatMap((points) =>
    Array.from({ length: points.count }, (_, i) => Math.hypot(points.getX(i), points.getY(i))),
  );
  return { nearest: Math.min(...radii), farthest: Math.max(...radii) };
}

it('draws each wind’s reach and its uncertainty round the Galaxy’s centre, in kiloparsecs', () => {
  const group = new Group();
  const draw = windMap(group);
  expect(group.children.map(({ visible }) => visible)).toEqual([false, false, false]);
  for (const id of WIND_IDS) {
    const { reachKpc, reachErrorKpc } = WINDS[id];
    draw(id);
    expect(group.children.every(({ visible }) => visible)).toBe(true);
    const circle = spans(group, 'wind-edge');
    expect(circle.nearest).toBeCloseTo(reachKpc, 5);
    expect(circle.farthest).toBeCloseTo(reachKpc, 5);
    const band = group.getObjectByName('wind-band') as Mesh<RingGeometry>;
    expect(band.geometry.parameters.innerRadius).toBeCloseTo(reachKpc - reachErrorKpc);
    expect(band.geometry.parameters.outerRadius).toBeCloseTo(reachKpc + reachErrorKpc);
  }
  // Against the way from the centre to the Sun.
  const ruler = spans(group, 'wind-ruler');
  expect(ruler.nearest).toBe(0);
  expect(ruler.farthest).toBeCloseTo(R0_KPC, 4);
  draw(null);
  expect(group.children.some(({ visible }) => visible)).toBe(false);
});
