import { describe, expect, it } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import { commonBranch, fossilBranches } from './fossilBranches';

const tree = parseLineages(dinosaurs);
const featured = ['Triceratops', 'Tyrannosaurus', 'Carnotaurus'];

describe('entering a branch from a fossil', () => {
  it.each(featured)('keeps the real 70 Ma branch points and sites stable from %s', (name) => {
    const focus = elementAt(
      tree.nodes,
      tree.nodes.findIndex((n) => n.name === name),
    );
    const tips = fossilBranches(tree, focus, 69.1);
    expect(tips.map((node) => node.name)).toEqual(featured);
    expect(commonBranch(tree, tips).name).toBe('Dinosauria');
    expect(commonBranch(tree, tips.slice(1)).name).toBe('Averostra');
    expect(commonBranch(tree, [focus])).toBe(focus);
    expect(fossilBranches(tree, focus, 80).map((node) => node.name)).not.toEqual(featured);
  });

  const lines = parseLineages({
    ...dinosaurs,
    id: 'mammals',
    names: ['Root', 'Family', 'A', 'B', 'C', 'D', 'E'],
    parent: [-1, 0, 1, 1, 0, 0, 1],
    pbdb: [1, 2, 3, 4, 5, 6, 7],
    rank: [0, 0, 1, 1, 1, 1, 1],
    first: [20, 20, 20, 20, 20, 20, 20],
    last: [0, 0, 0, 0, 0, 0, 0],
    species: [0, 0, 1, 1, 1, 1, 1],
    tracks: [
      [],
      [],
      [10, 0, 179, 1, 5, 0, 1, 1],
      [10, 0, 178, 5, 5, 0, 2, 1],
      [10, 0, -179, 23, 5, 0, 3, 1],
      [10, 0, 0, 1],
      [10, 0, 177, 1, 15, 0, 4, 1],
    ],
  });
  const tips = (index: number, ma: number) =>
    fossilBranches(lines, elementAt(lines.nodes, index), ma).map((node) => node.name);

  it('pairs a close relative with another branch away from both, even at the date line', () => {
    expect(tips(2, 10)).toEqual(['D', 'A', 'B']);
    expect(tips(2, 12.49)).toEqual(tips(2, 10));
  });
  it('keeps the closest pair adjacent even if the focus lies outside their family', () => {
    expect(tips(4, 5)).toEqual(['C', 'A', 'B']);
  });
  it('retains the focus but never substitutes another interval for a missing destination', () => {
    expect(tips(2, 12.5)).toEqual(['A', 'E']);
    expect(tips(6, 15)).toEqual(['E']);
    expect(commonBranch(lines, []).name).toBe('Root');
    expect(tips(6, 5)).toEqual(['C', 'E', 'A']);
  });
});
