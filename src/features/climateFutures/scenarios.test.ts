import { describe, expect, it } from 'vitest';

import json from '../../../public/data/warming-levels/index.json';
import { loadWarmingLevels } from '../../data/warmingLevels';
import { SCENARIOS, WARMING_LEVELS } from '../../data/warmingTypes';
import { latestLevel, milestones } from '../../data/warmingMilestones';
import { scenariosAt } from './scenarios';

const load = () =>
  loadWarmingLevels('/data/warming-levels/index.json', () =>
    Promise.resolve(new Response(JSON.stringify(json))),
  );

describe('AR6 scenario timing', () => {
  it('lists paths from very low to very high emissions independently of source order', async () => {
    const index = await load();
    index.crossing.levels.reverse();
    for (const { scenarios } of index.crossing.levels) scenarios.reverse();
    const paths = scenariosAt(index, 2);
    expect(paths.map(({ id }) => id)).toEqual(SCENARIOS);
    expect(paths.map(({ label }) => label)).toEqual([
      'Very low',
      'Low',
      'Intermediate',
      'High',
      'Very high',
    ]);
    expect(paths.map(({ emissions }) => emissions)).toEqual([
      expect.stringContaining('net zero CO₂ emissions around 2050'),
      expect.stringContaining('net zero CO₂ emissions after 2050'),
      expect.stringContaining('until mid-century'),
      expect.stringContaining('by 2100'),
      expect.stringContaining('by 2050'),
    ]);
  });

  it('keeps all 20 central estimates and both ends of each timing range as published', async () => {
    const index = await load();
    for (const level of WARMING_LEVELS) {
      const paths = scenariosAt(index, level);
      expect(paths).toHaveLength(5);
      expect(
        paths.map(({ id, central, early, late }) => ({ scenario: id, central, early, late })),
      ).toEqual(json.crossing.levels.find((row) => row.level === level)?.scenarios);
      for (const { central, early, late } of paths) {
        for (const period of [central, early, late]) {
          if (period !== null) expect(period[1] - period[0] + 1).toBe(20);
        }
      }
    }
  });

  it('distinguishes the duration of the central window from uncertainty about its timing', async () => {
    const paths = scenariosAt(await load(), 2);
    expect(paths.find(({ id }) => id === 'SSP2-4.5')).toMatchObject({
      central: [2043, 2062],
      range: 'The very likely range (5–95%) runs from 2028–2047 to 2075–2094.',
    });
  });

  it('explains an open range whether the central estimate crosses the threshold or not', async () => {
    const index = await load();
    const low = (level: 1.5 | 2) => scenariosAt(index, level).find(({ id }) => id === 'SSP1-2.6');
    expect(low(1.5)?.central).toEqual([2023, 2042]);
    expect(low(1.5)?.range).toContain('2012–2031 to no crossing by 2100');
    expect(low(2)?.central).toBeNull();
    expect(low(2)?.range).toContain('2031–2050 to no crossing by 2100');
  });

  it('limits an absent crossing to the assessed interval and time horizon', async () => {
    const paths = scenariosAt(await load(), 4);
    const middle = paths.find(({ id }) => id === 'SSP2-4.5');
    expect(middle).toMatchObject({ central: null, early: null, late: null });
    expect(middle?.range).toContain('at or below this level through 2100');
  });

  it('does not treat an absent scenario as a projection below the threshold', async () => {
    const index = await load();
    for (const entry of index.crossing.levels) entry.scenarios.pop();
    expect(() => scenariosAt(index, 2)).toThrow('Missing timing for SSP5-8.5 at 2°C');
  });
});

describe('warming milestones along one emissions path', () => {
  it('rounds each midpoint to the nearest year and preserves the full window', async () => {
    const index = await load();
    index.crossing.levels.reverse();
    expect(milestones(index, 'SSP5-8.5')).toEqual([
      { level: 1.5, central: [2018, 2037], year: 2028 },
      { level: 2, central: [2032, 2051], year: 2042 },
      { level: 3, central: [2055, 2074], year: 2065 },
      { level: 4, central: [2075, 2094], year: 2085 },
    ]);
  });

  it('changes level at each rounded midpoint and leaves the earlier years empty', async () => {
    const index = await load();
    const at = (year: number) => latestLevel(index, 'SSP5-8.5', year);
    expect([2027, 2028, 2041, 2042, 2064, 2065, 2084, 2085, 2100].map(at)).toEqual([
      null,
      1.5,
      1.5,
      2,
      2,
      3,
      3,
      4,
      4,
    ]);
  });

  it('leaves unpassed levels undated even when the early estimate crosses', async () => {
    const index = await load();
    expect(milestones(index, 'SSP1-2.6').slice(1)).toEqual([
      { level: 2, central: null, year: null },
      { level: 3, central: null, year: null },
      { level: 4, central: null, year: null },
    ]);
    expect(SCENARIOS.map((id) => latestLevel(index, id, 2100))).toEqual([1.5, 1.5, 2, 3, 4]);
  });

  it('keeps a missing record distinct from an uncrossed level', async () => {
    const index = await load();
    index.crossing.levels.pop();
    expect(() => milestones(index, 'SSP2-4.5')).toThrow('Missing timing for SSP2-4.5 at 4°C');
  });
});
