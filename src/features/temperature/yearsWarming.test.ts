import { describe, expect, it } from 'vitest';

import measuredJson from '../../../public/data/warming/index.json';
import levelsJson from '../../../public/data/warming-levels/index.json';
import { loadMeasuredWarming } from '../../data/measuredWarming';
import { loadWarmingLevels } from '../../data/warmingLevels';
import type { ScenarioId } from '../../data/warmingTypes';
import { frameOf, warmingKeyText, warmingSaid, yearsWarming } from './yearsWarming';

const reply = (json: unknown) => () => Promise.resolve(new Response(JSON.stringify(json)));
const measured = await loadMeasuredWarming('/warming', reply(measuredJson));
const levels = await loadWarmingLevels('/levels', reply(levelsJson));
const PRESENT = 2026;

function at(year: number, scenario: ScenarioId = 'SSP2-4.5') {
  const shown = yearsWarming({ measured, levels }, year, scenario, PRESENT);
  if (shown === null) throw new Error('no map');
  return shown;
}
const key = (year: number, scenario?: ScenarioId): string => {
  const { which, why } = warmingKeyText(at(year, scenario));
  return which + why;
};

describe('the map of warming a year shows (#2181)', () => {
  it('is the measured five-year mean the year falls in, up to today', () => {
    expect(frameOf(measured, 2011).year).toBe(2015);
    expect(frameOf(measured, 2015).year).toBe(2015);
    expect(frameOf(measured, 2016).year).toBe(2020);
    expect(frameOf(measured, 1850).year).toBe(1855);
    // After the last map, the last.
    expect(frameOf(measured, PRESENT).year).toBe(2024);
    expect(at(2013)).toMatchObject({ kind: 'measured', from: 2011, path: null });
    expect(key(2013)).toBe('Globe: measured, 2011–2015 mean');
    expect(key(PRESENT)).toBe('Globe: measured, 2020–2024 mean');
  });

  it('keeps the last measured map past today until the path reaches a level, and says so', () => {
    expect(at(2030)).toMatchObject({ kind: 'measured', frame: { year: 2024 } });
    expect(key(2030)).toBe(
      'Globe: still measured, 2020–2024 mean, until the Intermediate path reaches 1.5 °C about 2031',
    );
    expect(warmingSaid(at(2030))).toContain('It holds until the Intermediate path');
  });

  it('is then the highest level the path has reached, held between levels', () => {
    const level = (year: number, scenario?: ScenarioId) => {
      const shown = at(year, scenario);
      return shown.kind === 'projected' ? shown.level : null;
    };
    expect([2031, 2052, 2053, 2100].map((year) => level(year))).toEqual([1.5, 1.5, 2, 2]);
    expect([2028, 2042, 2065, 2085].map((year) => level(year, 'SSP5-8.5'))).toEqual([1.5, 2, 3, 4]);
    // The Very low path cools again later in the century: the level it reached holds.
    expect(level(2100, 'SSP1-1.9')).toBe(1.5);
    expect(key(2060)).toBe(
      'Globe: projected at 2 °C of global warming, the highest level the Intermediate path has reached',
    );
  });

  it('says in full why this level, over which years, and what comes next', () => {
    const said = warmingSaid(at(2045, 'SSP5-8.5'));
    expect(said).toContain('not a year’s weather');
    expect(said).toContain('first averages above that level over 2032–2051 (central estimate)');
    expect(said).toContain('It reaches 3 °C about 2065.');
    expect(warmingSaid(at(2100))).toContain('It reaches no higher level mapped by 2100.');
    expect(warmingSaid(at(2000))).toContain('measured over 1996–2000, against 1850–1900');
  });

  it('says when a path reaches none of the levels', () => {
    const none = structuredClone(levels);
    for (const { scenarios } of none.crossing.levels) {
      for (const row of scenarios) row.central = null;
    }
    const shown = yearsWarming({ measured, levels: none }, 2060, 'SSP1-1.9', PRESENT);
    expect(shown && warmingKeyText(shown).why).toBe(
      ', as the Very low path reaches none of the levels mapped by 2100',
    );
  });

  it('waits for what it needs: past today for the levels, before it for the measured maps', () => {
    expect(yearsWarming({ measured, levels: null }, 2060, 'SSP2-4.5', PRESENT)).toBeNull();
    expect(yearsWarming({ measured: null, levels }, 2000, 'SSP2-4.5', PRESENT)).toBeNull();
    expect(yearsWarming({ measured: null, levels }, 2060, 'SSP2-4.5', PRESENT)).toMatchObject({
      level: 2,
    });
  });
});
