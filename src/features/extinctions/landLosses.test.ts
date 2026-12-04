import { describe, expect, it } from 'vitest';

import SOURCES from '../../sources/sources.json' with { type: 'json' };
import { LAND_LOSSES } from './landLosses';
import { LOSSES } from './losses';

const NAMES = new Set(Object.values(SOURCES).map((source) => source.name));

describe('what the extinctions took on land (#1483)', () => {
  it('lists the land beside the sea for the end-Permian and the K-Pg', () => {
    expect(Object.keys(LAND_LOSSES).sort()).toEqual(['end-permian-extinction', 'k-pg-extinction']);
    expect(LOSSES['k-pg-extinction']?.land).toBe(LAND_LOSSES['k-pg-extinction']);
    expect(LOSSES['end-triassic-extinction']?.land).toBeUndefined();
  });

  it('credits each row to a source in the registry, by its name there', () => {
    for (const land of Object.values(LAND_LOSSES)) {
      for (const { whose } of land.rows) expect(NAMES, whose).toContain(whose);
    }
  });

  it('draws a share only as a range within 0–1, and says each in words', () => {
    for (const land of Object.values(LAND_LOSSES)) {
      for (const { lost, said } of land.rows) {
        expect(said).not.toBe('');
        if (lost === undefined) continue;
        const [low, high] = lost;
        expect(low).toBeGreaterThanOrEqual(0);
        expect(high).toBeGreaterThanOrEqual(low);
        expect(high).toBeLessThanOrEqual(1);
      }
    }
  });

  it('shows the plants of the end-Permian both ways, as argued', () => {
    const plants = (LAND_LOSSES['end-permian-extinction']?.rows ?? []).filter(({ what }) =>
      /plant/i.test(what),
    );
    expect(plants.map(({ whose }) => whose)).toEqual([
      'Nowak et al. 2019',
      'Cascales-Miñana et al. 2016',
    ]);
  });

  it('gives the K-Pg’s land and fresh water from the same rocks', () => {
    const montana = (LAND_LOSSES['k-pg-extinction']?.rows ?? []).filter(
      ({ whose }) => whose === 'Sheehan & Fastovsky 1992',
    );
    expect(montana.map(({ lost }) => lost?.[0])).toEqual([0.88, 0.1]);
  });

  it('draws the insect orders the end-Permian took, from their paper (#1511)', () => {
    const orders = (LAND_LOSSES['end-permian-extinction']?.rows ?? []).find(
      ({ whose }) => whose === 'Labandeira & Sepkoski 1993',
    );
    expect(orders?.what).toBe('Insect orders');
    expect(orders?.lost).toEqual([8 / 27, 8 / 27]);
  });

  it('draws the end-Permian’s four-limbed genera, with the doubt beside them (#1510)', () => {
    const permian = LAND_LOSSES['end-permian-extinction'];
    const genera = permian?.rows.find(({ whose }) => whose === 'Benton et al. 2013');
    expect(genera?.lost).toEqual([84 / 94, 84 / 94]);
    expect(permian?.says).toMatch(/Maxwell/);
  });

  it('keeps the sea’s gauges saying they count the sea', () => {
    for (const gauge of Object.values(LOSSES)) {
      expect(gauge.what).toBe('Marine genera');
      expect(gauge.groups?.title).toMatch(/^Marine genera/);
    }
  });
});
