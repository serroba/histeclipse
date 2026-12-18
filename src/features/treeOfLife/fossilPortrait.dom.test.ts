// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import { portrait } from './depthPortrait';
import { fossilPortrait } from './fossilPortrait';

const lines = parseLineages(dinosaurs);

function genus(name: string) {
  return elementAt(
    lines.nodes,
    lines.nodes.findIndex((node) => node.name === name),
  );
}

it('keeps the three recognizable profiles distinct and leaves naming to their buttons', () => {
  const paths = ['Tyrannosaurus', 'Carnotaurus', 'Triceratops'].map((name) => {
    const node = genus(name);
    const icon = fossilPortrait(lines, node);
    expect(icon.matches('span.fossil-portrait[aria-hidden=true]')).toBe(true);
    expect(icon.textContent).toBe('');
    expect(icon.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 148 65');
    const path = icon.querySelector('path');
    expect(path?.getAttribute('fill')).toBe('currentColor');
    expect(portrait(lines, node.index).textContent).toContain(name + ' silhouette');
    return path?.getAttribute('d');
  });
  expect(new Set(paths).size).toBe(3);
});

it('uses the nearest illustrated group, with the same profile on the depth tree', () => {
  const node = genus('Diplodocus');
  const icon = fossilPortrait(lines, node);
  const depth = portrait(lines, node.index);
  expect(depth.textContent).toContain('Sauropoda silhouette');
  expect(icon.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 110 56');
  expect(icon.querySelector('svg')?.outerHTML).toEqual(depth.querySelector('svg')?.outerHTML);
});

it('omits the illustration for an unrecognised group', () => {
  const node = { ...elementAt(lines.nodes, 0), name: 'Unillustrated' };
  const other = { ...lines, nodes: [node] };
  expect(fossilPortrait(other, node).childElementCount).toBe(0);
  expect(portrait(other, 0).textContent).toBe('Unillustrated');
});
