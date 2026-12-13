import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/dinosaurs.json';
import { DINOSAUR_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“The dinosaur tree”, its layout (#1767)', () => {
  it('puts every find on one row, once, a row the figure has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(DINOSAUR_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('draws the classic split solid, and Ornithoscelida as a dashed second parent of the theropods and the ornithischians only', () => {
    expect(TREE_ROWS).toHaveLength(ROWS.length);
    expect(TREE.childrenOf('dinosaurs')).toEqual([
      'early-dinosaurs',
      'saurischians',
      'ornithoscelida',
      'ornithischians',
    ]);
    expect(TREE.childrenOf('saurischians')).toEqual([
      'herrerasaurids',
      'sauropodomorphs',
      'theropods',
    ]);
    expect(TREE.childrenOf('ornithoscelida')).toEqual([]);
    expect(TREE.altChildrenOf('ornithoscelida')).toEqual(['theropods', 'ornithischians']);
    expect(TREE_ROWS.filter((row) => row.alternative === true).map((row) => row.id)).toEqual([
      'ornithoscelida',
    ]);
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'silesaurids',
      'early-dinosaurs',
      'herrerasaurids',
      'ornithoscelida',
    ]);
    expect(TREE.childrenOf('theropods')).toEqual(['birds']);
    expect(TREE_ROWS.find((row) => row.id === 'the-end')?.outside).toBe(true);
  });

  it('runs from 260 to 60 million years ago, every find on it', () => {
    expect(TREE.axisTicks()).toEqual([260, 240, 220, 200, 180, 160, 140, 120, 100, 80, 60]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    expect(TREE.treeDots(AGES)).toHaveLength(DINOSAUR_FINDS.length);
  });
});
