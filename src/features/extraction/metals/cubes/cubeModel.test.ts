import { describe, expect, it } from 'vitest';

import world from '../../../../../public/data/extraction/minerals.json';
import { METALS } from '../../../../data/metals';
import citations from '../../../../sources/citations.json';
import type { Minerals } from '../model';
import {
  cubeNote,
  cubeRows,
  cubesSaid,
  cubeWords,
  DENSITIES,
  edgeBy,
  metresWords,
  rowOf,
} from './cubeModel';

const minerals = world as unknown as Minerals;

describe('each metal as one cube at true size (#2075)', () => {
  it('is all its tonnes over its density', () => {
    // Copper by 2025, added up by hand from the record: tonnes = 8.96 × side³.
    const copper = minerals.materials.find(({ code }) => code === 'copper');
    const tonnes = (copper?.tonnes ?? []).reduce<number>((sum, each) => sum + (each ?? 0), 0);
    expect(8.96 * edgeBy(minerals, 'copper', 2025) ** 3).toBeCloseTo(tonnes, -3);
    expect(edgeBy(minerals, 'copper', 2025)).toBeCloseTo(458.2, 0);
    expect(edgeBy(minerals, 'gold', 2025)).toBeCloseTo(21.2, 1);
    // After the record it stays, before it there is none.
    expect(edgeBy(minerals, 'gold', 2060)).toBe(edgeBy(minerals, 'gold', 2025));
    expect(edgeBy(minerals, 'steel', 1942)).toBe(0);
    expect(edgeBy(minerals, 'steel', 1943)).toBeGreaterThan(200);
  });

  it('takes the densities its source is cited for', () => {
    const cited = citations.nistDensities;
    for (const id of METALS) {
      const name = id === 'steel' ? 'iron' : id;
      const [, said = ''] = new RegExp(`${name} (\\d+\\.\\d+)`).exec(cited) ?? [];
      expect(DENSITIES[id], id).toBe(Number(said));
    }
  });

  it('stands them in a row from the smallest, clear of each other, with their marked years', () => {
    const row = rowOf(minerals);
    expect(row.map(({ id }) => id)).toEqual([
      'gold',
      'silver',
      'cobalt',
      'nickel',
      'copper',
      'aluminium',
      'steel',
    ]);
    row.slice(1).forEach(({ x, full }, i) => {
      const before = row[i];
      expect(x - (before?.x ?? 0) - (before?.full ?? 0)).toBeCloseTo(full * 0.62);
    });
    for (const { full, rings } of row) {
      const edges = [...rings.map(({ edge }) => edge), full];
      expect(rings.map(({ year }) => year)).toEqual([1950, 1975, 2000]);
      expect(edges).toEqual([...edges].sort((a, b) => a - b));
    }
  });

  it('says a size to the metre, or to the ten from 100', () => {
    expect([21.2, 99.4, 458.2, 2053.6].map(metresWords)).toEqual([
      '21 m',
      '99 m',
      '460 m',
      '2,050 m',
    ]);
  });

  it('names a cube, the picked one with what it holds', () => {
    expect(cubeWords(minerals, 'copper', 1975, true)).toBe(
      'Copper: 270 m a side\nall mined 1900–1975',
    );
    expect(cubeWords(minerals, 'copper', 2025, false)).toBe('Copper: 460 m a side');
    expect(cubeWords(minerals, 'steel', 2030, true)).toMatch(/\nall made 1943–2025$/);
    expect(cubeWords(minerals, 'steel', 1930, true)).toBe('Steel: the record starts in 1943');
    expect(cubeWords(minerals, 'steel', 1930, false)).toBe('');
  });

  it('lists the sizes, and says the plain is made up', () => {
    const rows = cubeRows(minerals, 1930);
    expect(rows[0]).toEqual({ id: 'steel', name: 'Steel', value: '–' });
    expect(cubeRows(minerals, 2025).at(-1)).toEqual({ id: 'gold', name: 'Gold', value: '21 m' });
    expect(cubeNote(minerals, 2026)).toBe(
      'One side of each cube by 2025: all of the metal since its record starts, as one solid block. The plain is made up.',
    );
  });

  it('is said in words for a reader who cannot see them', () => {
    expect(cubesSaid(minerals, 'copper', 2026)).toBe(
      'By 2025, as one solid cube at true size: Copper: 460 m a side, all mined 1900–2025. One side of every cube: gold 21 m, silver 52 m, cobalt 80 m, nickel 220 m, copper 460 m, aluminium 890 m, steel 2,050 m. The plain they stand on is not a real place.',
    );
    expect(cubesSaid(minerals, 'copper', 1920)).not.toContain('steel');
    expect(cubesSaid(minerals, 'copper', 1800)).toBe(
      'In 1800 no cube stands yet. Copper: the record starts in 1900.',
    );
  });
});
