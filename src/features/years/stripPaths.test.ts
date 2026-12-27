import { describe, expect, it } from 'vitest';

import pathwaysJson from '../../../public/data/ssp-pathways/index.json';
import warmingJson from '../../../public/data/warming-series.json';
import type { Pathways } from '../../data/emissions';
import type { WarmingSeries } from '../../data/warmingSeries';
import { co2Paths, pathName, pathPoints, pathRow, pathsSaid, temperaturePaths } from './stripPaths';

const pathways = pathwaysJson as unknown as Pathways;
const series = new Map(
  warmingJson.scenarios.map(({ name, points }) => [name, points]),
) as unknown as WarmingSeries;
const picks = { picked: 'SSP2-4.5', compare: 'SSP5-8.5' } as const;

describe('the emissions paths on the records’ strips (#2180)', () => {
  it('Given the years shown, Then every path starts in 2015, the picked one drawn last with its range', () => {
    const paths = temperaturePaths(series, 1750, 2100, picks);
    expect(paths?.lines.map(({ id, role }) => `${id} ${role}`)).toEqual([
      'SSP1-1.9 other',
      'SSP1-2.6 other',
      'SSP3-7.0 other',
      'SSP5-8.5 compare',
      'SSP2-4.5 picked',
    ]);
    for (const { points } of paths?.lines ?? []) {
      expect(points[0]?.[0]).toBe(2015);
      expect(points.at(-1)?.[0]).toBe(2099);
    }
    expect(paths?.bands.map(({ id }) => id)).toEqual(['SSP5-8.5', 'SSP2-4.5']);
    expect(paths?.bands[1]?.bounds[0]).toEqual([2015, 1.01, 1.19]);
    // The scale's ends are the lowest and highest any path's range reaches, not the picked one's.
    expect(paths?.low).toBe(1.0);
    expect(paths?.high).toBeGreaterThan(5.5);
    expect(paths?.key).toBe('SSP2-4.5:SSP5-8.5');
    expect(temperaturePaths(series, 1750, 2100, { ...picks, compare: null })?.key).toBe(
      'SSP2-4.5:',
    );
  });

  it('Given CO₂, Then the paths run to 2100 with no range, the Very high path the highest', () => {
    const paths = co2Paths(pathways, 1750, 2100, picks);
    expect(paths?.bands).toEqual([]);
    expect(paths?.lines.at(-1)?.points.at(-1)?.[0]).toBe(2100);
    const highest = paths?.lines.find(({ id }) => id === 'SSP5-8.5')?.points.at(-1)?.[1];
    expect(paths?.high).toBe(highest);
    expect(paths?.high).toBeGreaterThan(1000);
  });

  it('Given years zoomed in, Then the lines reach their edges; years before the paths have none', () => {
    const zoomed = co2Paths(pathways, 2040, 2060, picks);
    expect(zoomed?.lines[0]?.points[0]?.[0]).toBe(2039);
    expect(zoomed?.lines[0]?.points.at(-1)?.[0]).toBe(2061);
    // The scale holds what is shown, not the whole century.
    expect(zoomed?.high).toBeLessThan(700);
    expect(co2Paths(pathways, 1750, 2000, picks)).toBeNull();
    expect(co2Paths(pathways, 2150, 2200, picks)).toBeNull();
    expect(temperaturePaths(new Map(), 1750, 2100, picks)).toBeNull();
  });

  it('Given a year, Then a path gives its own nearest: none runs past its last', () => {
    const rows = series.get('SSP2-4.5') ?? [];
    expect(pathRow(rows, 2050)?.[0]).toBe(2050);
    expect(pathRow(rows, 2100)?.[0]).toBe(2099);
    expect(pathRow(rows, 1990)?.[0]).toBe(2015);
    expect(pathRow([], 2050)).toBeNull();
  });

  it('Given the paths picked, Then a caption speaks of the one followed, then the one compared, by their emissions', () => {
    expect(pathsSaid(picks)).toEqual(['SSP2-4.5', 'SSP5-8.5']);
    expect(pathsSaid({ picked: 'SSP1-1.9', compare: null })).toEqual(['SSP1-1.9']);
    // A path is never compared with itself.
    expect(pathsSaid({ picked: 'SSP1-1.9', compare: 'SSP1-1.9' })).toEqual(['SSP1-1.9']);
    expect(pathName('SSP3-7.0')).toBe('High path');
  });

  it('Given a scale, Then each line is its points, and the range a shape along its top and back along its foot', () => {
    const scale = { x: (year: number) => year - 2000, y: (value: number) => 10 - value };
    const drawn = pathPoints(
      {
        lines: [
          {
            id: 'SSP2-4.5',
            role: 'picked',
            points: [
              [2015, 1],
              [2016, 2],
            ],
          },
        ],
        bands: [
          {
            id: 'SSP2-4.5',
            bounds: [
              [2015, 0.5, 1.5],
              [2016, 1.5, 2.5],
            ],
          },
        ],
        low: 0.5,
        high: 2.5,
        key: '',
      },
      scale,
    );
    expect(drawn.lines[0]?.drawn).toBe('15.0,9.0 16.0,8.0');
    expect(drawn.bands[0]?.points).toBe('15.0,8.5 16.0,7.5 16.0,8.5 15.0,9.5');
    expect(pathPoints({ lines: [], bands: [], low: 0, high: 0, key: '' }, scale).bands).toEqual([]);
  });
});
