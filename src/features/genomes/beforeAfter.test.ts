import { describe, expect, it, vi } from 'vitest';

import genomes from '../../../public/data/genomes/aadr.json';
import { cellRows, type AncientGenomes } from '../../data/ancientGenomes';
import { beforeAfter, beforeAfterSteps, cellOf } from './beforeAfter';

const data = genomes as unknown as AncientGenomes;
const all = () => true;
/** A file of one region's people, by the years they are dated to. */
const dated = (...years: readonly number[]): AncientGenomes => ({
  ...data,
  genomes: years.map((year) => [0, 1950 - year, 0, 0, 0]),
});

describe('who was in a region before and after (#2213)', () => {
  it('Given people either side, Then the nearest round time that counts them', () => {
    const { earlier, later } = beforeAfter(dated(-3000, -1000, 100, 900, 1800), 0, 100, all);
    // 1001 BCE and 900 CE are the nearest: 1200 BCE and 1100 CE count them, not the card's own.
    expect(earlier).toEqual({ year: -1199, rows: [1] });
    expect(later).toEqual({ year: 1100, rows: [3] });
  });

  it('Given nobody else, or only people before the years’ bar, Then none', () => {
    expect(beforeAfter(dated(100, 200), 0, 100, all)).toEqual({ earlier: null, later: null });
    expect(beforeAfter(dated(-20000, 100), 0, 100, all).earlier).toBeNull();
    // Held at the bar's end, 9600 BCE would count the card's own people as earlier.
    expect(beforeAfter(dated(-20000, -9500), 0, -9500, all).earlier).toBeNull();
    expect(beforeAfter(dated(-3000, 100), 0, 100, () => false).earlier).toBeNull();
    expect(beforeAfter(dated(-3000, 100), 1, 100, all).earlier).toBeNull();
  });

  it('Given any region in the file, Then each step is past the year and has people, within reach', () => {
    const byCell = new Map<number, number[]>();
    for (const [cell, bp] of data.genomes)
      byCell.set(cell, [...(byCell.get(cell) ?? []), 1950 - bp]);
    for (let row = 0; row < data.genomes.length; row += 40) {
      const cell = cellOf(data, [row]);
      const year = 1950 - (data.genomes[row]?.[1] ?? 0);
      if (year < -9599) continue;
      const { earlier, later } = beforeAfter(data, cell, year, all);
      const others = byCell.get(cell) ?? [];
      expect(earlier !== null).toBe(others.some((when) => when < year - 250 && when >= -9849));
      expect(later !== null).toBe(others.some((when) => when > year + 250));
      if (earlier !== null) expect(earlier.year).toBeLessThan(year);
      if (later !== null) expect(later.year).toBeGreaterThan(year);
      for (const to of [earlier, later])
        if (to !== null) expect(to.rows).toEqual(cellRows(data, cell, to.year));
    }
  });

  it('Then each step says how many and that time moves, and goes there', () => {
    const go = vi.fn();
    const later = { year: 2000, rows: [1, 2] };
    const steps = beforeAfterSteps({ earlier: { year: -1199, rows: [4] }, later }, go);
    expect(steps.map(({ label, explain }) => `${label} ${explain}`)).toEqual([
      'Who was here earlier? 1 person found in this region, dated 1450–950 BCE. Takes the globe to 1200 BCE.',
      'Who was here later? 2 people found in this region, dated 1750 CE to today. Takes the globe to 2000 CE.',
    ]);
    steps[1]?.run();
    expect(go).toHaveBeenCalledWith(later);
    expect(beforeAfterSteps({ earlier: null, later: null }, go)).toEqual([]);
  });
});
