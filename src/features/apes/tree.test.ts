import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/apes.json';
import { APE_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“How they walked”, its layout (#1786)', () => {
  it('puts every find on its branch’s row, once; Danuvius outside, the earliest genera argued', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(APE_FINDS.map((find) => find.id).sort());
    expect(TREE_ROWS.map((row) => row.id)).toEqual(ROWS.map((row) => row.id));
    const row = (id: string) => TREE_ROWS.find((each) => each.id === id);
    expect(row('outside')?.outside).toBe(true);
    for (const id of ['sahelanthropus', 'orrorin', 'ardipithecus', 'prometheus']) {
      expect(row(id)?.argued, id).toBe(true);
    }
    expect(TREE.childrenOf('australopithecus')).toContain('afarensis');
  });

  it('runs from 13 million years ago to today, every find on it, the crowd of 3.4 Ma in lanes', () => {
    expect(TREE.axisTicks()).toHaveLength(14);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(APE_FINDS.length);
    for (const dot of dots) {
      const near = dots.filter(
        (other) => other !== dot && other.row === dot.row && Math.abs(other.ma - dot.ma) < 0.3,
      );
      for (const other of near) expect(other.lane, `${dot.id} ${other.id}`).not.toBe(dot.lane);
    }
  });
});
