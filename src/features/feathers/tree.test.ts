import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/feathers.json';
import { FEATHER_FINDS, type FeatherGroup } from './finds';
import {
  FIND_ROWS,
  TREE_ROWS,
  axisFraction,
  axisTicks,
  childrenOf,
  cursorMa,
  originBands,
  rowDepth,
  rowOf,
  treeDots,
  type TreeRowId,
} from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

/** The rows each group's finds may sit on. */
const GROUP_ROWS: Readonly<Record<FeatherGroup, readonly TreeRowId[]>> = {
  pterosaur: ['pterosaurs'],
  ornithischian: ['ornithischians'],
  theropod: [
    'megalosauroids',
    'compsognathids',
    'therizinosaurs',
    'alvarezsaurs',
    'oviraptorosaurs',
    'dromaeosaurs',
    'troodontids',
    'otherParavians',
    // Aurornis: the earliest avialan in its paper.
    'avialans',
  ],
  avialan: ['avialans'],
};

describe('the feathered animals’ tree through time (#1575)', () => {
  it('maps every find to a row exactly once, and nothing else', () => {
    const mapped = FIND_ROWS.map(([id]) => id);
    expect(new Set(mapped).size).toBe(mapped.length);
    expect([...mapped].sort()).toEqual(FEATHER_FINDS.map((find) => find.id).sort());
  });

  it('puts each find on a row its group allows, on a branch with no branches of its own', () => {
    for (const find of FEATHER_FINDS) {
      const row = rowOf(find.id);
      expect(GROUP_ROWS[find.group], find.id).toContain(row);
      if (row !== undefined) expect(childrenOf(row), find.id).toEqual([]);
    }
  });

  it('places the finds as their papers do: Eosinopteryx a troodontid, Aurornis an avialan', () => {
    expect(rowOf('eosinopteryx')).toBe('troodontids');
    expect(rowOf('aurornis')).toBe('avialans');
    expect(rowOf('anchiornis')).toBe('otherParavians');
    expect(rowOf('sciurumimus')).toBe('megalosauroids');
  });

  it('nests the branches: theropods hold coelurosaurs, which hold paravians, which hold avialans', () => {
    expect(TREE_ROWS.map((row) => row.label)).toEqual([
      'Pterosaurs',
      'Ornithischians',
      'Theropods',
      'Megalosauroids',
      'Coelurosaurs',
      'Compsognathids',
      'Therizinosaurs',
      'Alvarezsaurs',
      'Oviraptorosaurs',
      'Paravians',
      'Dromaeosaurs',
      'Troodontids',
      'Other paravians',
      'Avialans',
    ]);
    expect(childrenOf('theropods')).toEqual(['megalosauroids', 'coelurosaurs']);
    expect(childrenOf('paravians')).toEqual([
      'dromaeosaurs',
      'troodontids',
      'otherParavians',
      'avialans',
    ]);
    expect(rowDepth('pterosaurs')).toBe(0);
    expect(rowDepth('avialans')).toBe(3);
  });

  it('runs from 260 Ma at the left to 0 Ma at the right, a tick every 20', () => {
    expect(axisTicks()).toEqual([260, 240, 220, 200, 180, 160, 140, 120, 100, 80, 60, 40, 20, 0]);
    expect(axisFraction(260)).toBe(0);
    expect(axisFraction(0)).toBe(1);
    expect(axisFraction(130)).toBe(0.5);
  });

  it('marks the moment shown only where the axis reaches', () => {
    expect(cursorMa(124)).toBe(124);
    expect(cursorMa(260)).toBe(260);
    expect(cursorMa(300)).toBeNull();
    expect(cursorMa(-1)).toBeNull();
    expect(cursorMa(null)).toBeNull();
  });

  it('draws one origin at the root, before the split, and separate ones on each of the three', () => {
    const bands = originBands();
    const one = bands.filter((band) => band.kind === 'one');
    const several = bands.filter((band) => band.kind === 'several');
    expect(one).toEqual([
      {
        kind: 'one',
        fromMa: 250,
        toMa: 245,
        rows: ['pterosaurs', 'ornithischians', 'theropods'],
        label: 'One origin, ~250–245 Ma?',
      },
    ]);
    expect(several.map((band) => band.rows)).toEqual([
      ['pterosaurs'],
      ['ornithischians'],
      ['theropods'],
    ]);
    for (const band of several) {
      expect([band.fromMa, band.toMa, band.label]).toEqual([
        212,
        190,
        'Separate origins, 212–190 Ma?',
      ]);
    }
    // Both before the oldest find, so neither reads as drawn from the finds.
    const oldest = Math.max(...AGES.values());
    for (const band of bands) expect(band.toMa).toBeGreaterThan(oldest);
  });

  it('gives every find a dot at its age, stacking those too close on a row', () => {
    const dots = treeDots(AGES);
    expect(dots).toHaveLength(FEATHER_FINDS.length);
    for (const dot of dots) expect(dot.ma).toBe(AGES.get(dot.id));
    const lanesAt160 = dots
      .filter((dot) => dot.row === 'otherParavians')
      .map((dot) => [dot.id, dot.lane]);
    expect(lanesAt160).toEqual([
      ['caihong', 0],
      ['anchiornis', 1],
      ['xiaotingia', 2],
    ]);
    // Far apart on a row, each on its line.
    const pterosaurs = dots.filter((dot) => dot.row === 'pterosaurs');
    expect(pterosaurs.find((dot) => dot.id === 'tupandactylus')?.lane).toBe(0);
  });

  it('leaves out what has no row or no age', () => {
    expect(treeDots(new Map([['unknown', 100]]))).toEqual([]);
    expect(treeDots(new Map())).toEqual([]);
  });
});
