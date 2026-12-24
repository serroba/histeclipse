import { describe, expect, it } from 'vitest';

import json from '../../../public/data/ssp-pathways/index.json';
import { loadPathways } from '../../data/emissions';
import { pathEnd, pathFollowed, pathNowSaid, pathNowWords, pathsAhead, pathsSaid } from './paths';
import { testPaths } from './testExtraction';

async function ahead() {
  const pathways = await loadPathways('/data/ssp-pathways/index.json', () =>
    Promise.resolve(new Response(JSON.stringify(json))),
  );
  return pathsAhead(pathways);
}

describe('the paths ahead of the fossil carbon record (#2178)', () => {
  it('gives each of the five paths a value a year from 2015 to 2100, lowest emissions first', async () => {
    const paths = await ahead();
    expect(paths.map((path) => path.name)).toEqual([
      'Very low',
      'Low',
      'Intermediate',
      'High',
      'Very high',
    ]);
    for (const path of paths) {
      expect(path.first).toBe(2015);
      expect(path.values).toHaveLength(86);
      expect(pathEnd(path)).toBe(2100);
      // All five leave the same measured year: 35.64 Gt, in the record's own Mt.
      expect(path.values[0]).toBeCloseTo(35640);
    }
  });

  it('keeps the years the scenario gives and draws a straight line between them', async () => {
    const [lowest, , , , highest] = await ahead();
    // Given: 2020, 2030 and 2100.
    expect(lowest?.values[5]).toBeCloseTo(36520);
    expect(lowest?.values[15]).toBeCloseTo(22470);
    expect(lowest?.values.at(-1)).toBeCloseTo(-11510);
    expect(highest?.values.at(-1)).toBeCloseTo(127820);
    // Between: 2024 is four tenths of the way from 2020 to 2030.
    expect(lowest?.values[9]).toBeCloseTo(36520 + 0.4 * (22470 - 36520));
  });

  it('says which paths go below zero by the first decade the scenario gives below it', async () => {
    const paths = await ahead();
    expect(paths.map((path) => path.belowZeroBy)).toEqual([2060, 2080, null, null, null]);
  });

  it('follows the path picked to a year past today, held within the path’s own years (#2189)', async () => {
    const paths = await ahead();
    expect(pathFollowed(paths, null)).toBeNull();
    expect(pathFollowed([], { year: 2050, picked: 'SSP2-4.5' })).toBeNull();
    const followed = pathFollowed(paths, { year: 2050, picked: 'SSP2-4.5' });
    expect(followed).toMatchObject({ year: 2050, path: { name: 'Intermediate' } });
    expect(pathFollowed(paths, { year: 2300, picked: 'SSP2-4.5' })?.year).toBe(2100);
    expect(pathFollowed(paths, { year: 1990, picked: 'SSP2-4.5' })?.year).toBe(2015);
  });

  it('says the year’s CO₂ on a path with the path’s name, and that it is no forecast (#2189)', async () => {
    const paths = await ahead();
    const [lowest] = paths;
    const middle = paths[2];
    if (lowest === undefined || middle === undefined) throw new Error('no paths');
    // 2100 is a year the scenario gives: 14.5 Gt on the Intermediate path, −11.5 on the lowest.
    expect(pathNowWords(middle, 2100)).toBe(
      '2100 · Intermediate path\n14.5 Gt of CO₂ a year\na scenario, not a forecast',
    );
    expect(pathNowWords(lowest, 2100)).toBe(
      '2100 · Very low path\n−11.5 Gt of CO₂ a year\na scenario, not a forecast',
    );
    expect(pathNowSaid(lowest, 2100)).toBe(
      'In 2100 the Very low path gives −11.5 Gt of fossil CO₂ a year: a scenario, not a forecast.',
    );
    // A year outside the path keeps its nearest year's figure.
    expect(pathNowWords(middle, 2200)).toBe(
      '2200 · Intermediate path\n14.5 Gt of CO₂ a year\na scenario, not a forecast',
    );
  });

  it('says the paths in words: where each ends, and which go below zero', async () => {
    expect(pathsSaid(await ahead())).toBe(
      'From 2015 to 2100 the halo follows paths, not forecasts. Fossil CO₂ a year by 2100: −11.5 Gt on the Very low path, −5.7 Gt on the Low path, 14.5 Gt on the Intermediate path, 80.1 Gt on the High path, 127.8 Gt on the Very high path. Below zero, where more CO₂ is taken out of the air than put in: the Very low path by 2060, the Low path by 2080.',
    );
    expect(pathsSaid([])).toBe('');
    // None below zero: nothing said of it; a rounded zero keeps no minus sign.
    const [, climbing] = testPaths();
    if (climbing === undefined) throw new Error('No path');
    expect(pathsSaid([climbing])).toBe(
      'From 1753 to 1758 the halo follows paths, not forecasts. Fossil CO₂ a year by 1758: 0.1 Gt on the Very high path.',
    );
    expect(pathsSaid([{ ...climbing, values: [-0.01] }])).toContain(': 0.0 Gt on');
  });
});
