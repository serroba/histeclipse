import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/trees.json';
import { BRANCHES } from './branches';
import { TREE_FINDS } from './finds';
import { FIND_ROWS, rowSpans, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“The branches of the tree family”, its tree’s layout (#1602)', () => {
  it('puts every find on one row, once, a row the tree has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(TREE_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('has a row for every branch, named as the branches are, those without finds too', () => {
    for (const branch of BRANCHES) {
      expect(TREE_ROWS.find((row) => row.id === branch.id)?.label).toBe(branch.name);
    }
    for (const id of ['horsetails', 'tree-ferns', 'cordaites'] as const) {
      expect(FIND_ROWS.filter(([, row]) => row === id)).toEqual([]);
    }
  });

  it('nests the branches as the plant family tree does, the cladoxylopsids’ place argued', () => {
    expect(TREE.childrenOf('lycophytes')).toEqual(['lycopsids']);
    expect(TREE.childrenOf('euphyllophytes')).toEqual(['ferns', 'lignophytes']);
    expect(TREE.childrenOf('ferns')).toEqual(['cladoxylopsids', 'horsetails', 'tree-ferns']);
    expect(TREE.childrenOf('lignophytes')).toEqual(['progymnosperms', 'seed-plants']);
    expect(TREE.childrenOf('seed-plants')).toEqual([
      'seed-ferns',
      'cordaites',
      'glossopterids',
      'conifers',
      'ginkgos',
      'flowering',
    ]);
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'cladoxylopsids',
    ]);
    expect(TREE_ROWS.at(-1)).toMatchObject({ id: 'many', label: 'Many branches', outside: true });
  });

  it('runs from 400 million years ago to today, the living Wollemi pine on it', () => {
    expect(TREE.axisTicks()[0]).toBe(400);
    expect(TREE.axisTicks().at(-1)).toBe(0);
    expect(TREE.cursorMa(0)).toBe(0);
    expect(TREE.cursorMa(450)).toBeNull();
  });

  it('gives every find a dot, the two glossopterid forests in lanes', () => {
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(TREE_FINDS.length);
    const glossopterids = dots.filter((dot) => dot.row === 'glossopterids');
    expect(glossopterids.map((dot) => dot.lane)).toEqual([0, 1]);
  });

  it('spans each branch’s finds, from its earliest to its latest, the rows without finds left out', () => {
    const spans = rowSpans(AGES);
    expect(spans.find((span) => span.row === 'conifers')).toEqual({
      row: 'conifers',
      fromMa: 311,
      toMa: 0,
    });
    expect(spans.find((span) => span.row === 'cladoxylopsids')).toEqual({
      row: 'cladoxylopsids',
      fromMa: 390.5,
      toMa: 374,
    });
    expect(spans.map((span) => span.row)).not.toContain('horsetails');
    expect(spans.map((span) => span.row)).not.toContain('seed-plants');
  });
});
