import { describe, expect, it } from 'vitest';

import raw from '../../../public/data/warming-levels/index.json';
import type { WarmingLevels } from '../../data/warmingLevels';
import { SCENARIOS } from '../../data/warmingTypes';
import { aheadAt, aheadText, aheadTiming, aheadTitle } from './ahead';
import { latestLevel } from '../../data/warmingCrossings';

const index = raw as unknown as WarmingLevels;

describe('the globe past today, by the year and the path (#2181)', () => {
  it('shows the highest level the path has passed by the year, as the timeline does', () => {
    for (const scenario of SCENARIOS) {
      for (let year = 2027; year <= 2100; year++) {
        const level = aheadAt(index, scenario, year).passed?.level ?? null;
        expect(level, `${scenario} in ${String(year)}`).toBe(latestLevel(index, scenario, year));
      }
    }
  });

  it('has no map before the path first passes 1.5°C, and says when it will', () => {
    const ahead = aheadAt(index, 'SSP2-4.5', 2028);
    expect(ahead.passed).toBeNull();
    expect(ahead.next).toEqual({ level: 1.5, year: 2031, period: [2021, 2040] });
    expect(aheadTitle(ahead)).toBe('No projected map yet');
    expect(aheadText(ahead)).toBe(
      'No one has measured 2028. The projected maps begin once the world is 1.5°C warmer than in 1850–1900: on the Intermediate path, around 2031 (the 20 years 2021–2040, the IPCC’s central estimate).',
    );
    expect(aheadTiming(ahead)).toBe('');
  });

  it('names the level, the path and the year, and that it is no year’s weather', () => {
    const ahead = aheadAt(index, 'SSP2-4.5', 2060);
    expect(ahead.passed?.level).toBe(2);
    expect(aheadTitle(ahead)).toBe('Projected at 2°C of global warming');
    expect(aheadText(ahead)).toBe(
      'How much warmer each place is than in 1850–1900 once the world is 2°C warmer, the highest level the Intermediate path has passed by 2060. A 20-year average of many models, not one year’s weather.',
    );
    expect(aheadTiming(ahead)).toBe(
      'Passed around 2053 (the 20 years 2043–2062, the IPCC’s central estimate). No higher level by 2100: the map stays.',
    );
  });

  it('holds a map between two levels, and says where the next begins', () => {
    const before = aheadAt(index, 'SSP5-8.5', 2064);
    const after = aheadAt(index, 'SSP5-8.5', 2065);
    expect([before.passed?.level, after.passed?.level]).toEqual([2, 3]);
    expect(aheadTiming(before)).toBe(
      'Passed around 2042 (the 20 years 2032–2051, the IPCC’s central estimate). The map holds until 3°C, around 2065.',
    );
    expect(after.next?.level).toBe(4);
  });

  it('keeps a level passed on a path whose warming later falls', () => {
    const ahead = aheadAt(index, 'SSP1-1.9', 2100);
    expect(ahead.passed?.level).toBe(1.5);
    expect(ahead.next).toBeNull();
  });

  it('says so of a path that passes no mapped level', () => {
    const none: WarmingLevels = {
      ...index,
      crossing: {
        ...index.crossing,
        levels: index.crossing.levels.map((row) => ({
          ...row,
          scenarios: row.scenarios.map((entry) => ({ ...entry, central: null })),
        })),
      },
    };
    expect(aheadText(aheadAt(none, 'SSP1-1.9', 2050))).toBe(
      'No one has measured 2050, and the Very low path passes none of the mapped levels of warming by 2100.',
    );
  });
});
