// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import { diagram } from './fossilDiagram';

const lines = parseLineages(dinosaurs);
const nodes = lines.nodes.filter((n) =>
  ['Triceratops', 'Tyrannosaurus', 'Carnotaurus'].includes(n.name),
);
const buttons = () => nodes.map(() => document.createElement('button'));
const frame = { width: 800, height: 600, depth: 1, site: { x: 100, y: 120 } };

it('moves the same thread and pin during a pan without rebuilding the branches or tip controls', () => {
  const scene = diagram(lines, nodes);
  const { plane } = scene;
  const tips = buttons();
  scene.draw(frame, 1, tips);
  const tree = plane.firstChild;
  const path = plane.querySelector('.fossil-thread path');
  const marker = plane.querySelector('.fossil-thread circle');
  const mutations = vi.spyOn(plane, 'replaceChildren');
  const moved = { ...frame, site: { x: 230, y: 410 } };
  expect(path?.getAttribute('d')).toMatch(/ 100 120$/);
  scene.draw(moved, 1, tips);
  expect(plane.querySelector('.fossil-thread path')).toBe(path);
  expect(path?.getAttribute('d')).toMatch(/ 230 410$/);
  expect(marker?.getAttribute('cx')).toBe('230');
  expect(plane.querySelector('.fossil-thread ellipse')?.getAttribute('cy')).toBe('410');
  scene.draw({ ...frame, site: null }, 1, tips);
  expect(plane.querySelector('.fossil-thread')).toBeNull();
  scene.draw(frame, 1, tips);
  expect(plane.querySelector('.fossil-thread circle')).toBe(marker);
  expect(marker?.getAttribute('cx')).toBe('100');
  expect(plane.firstChild).toBe(tree);
  expect(mutations).not.toHaveBeenCalled();
});

it('recomputes the origin for a resize, a new tip, a landing or a new set of controls', () => {
  const scene = diagram(lines, nodes);
  const { plane } = scene;
  const tips = buttons();
  const path = () => plane.querySelector('.fossil-thread path')?.getAttribute('d');
  scene.draw(frame, 1, tips);
  expect(path()).toMatch(/^M400 /);
  scene.draw({ ...frame, width: 900 }, 1, tips);
  expect(path()).toMatch(/^M450 /);
  scene.draw({ ...frame, width: 900, height: 1000 }, 1, tips);
  expect(path()).toMatch(/^M450 749 /);
  scene.draw({ ...frame, width: 900, height: 1000 }, 2, tips);
  expect(path()).toMatch(/^M738 749 /);
  scene.draw(frame, 1, tips);
  const replacement = buttons();
  scene.draw(frame, 1, replacement);
  expect(replacement[1]?.style.left).toBe('400px');
  scene.draw({ ...frame, depth: 0.2 }, 1, replacement);
  expect(Number(plane.querySelector('.fossil-thread')?.getAttribute('opacity'))).toBeCloseTo(0.6);
  scene.draw({ ...frame, depth: 0 }, 1, replacement);
  expect(plane.firstChild).toBeNull();
  scene.draw(frame, 1, replacement);
  expect(path()).toMatch(/^M400 /);
  expect(plane.querySelector('.fossil-thread')?.getAttribute('opacity')).toBe('1');
});
