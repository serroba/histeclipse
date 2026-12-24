import { describe, expect, it } from 'vitest';
import json from '../../public/data/ssp-pathways/index.json';
import { emissionsAt, loadPathways } from './emissions';
import { SCENARIOS } from './warmingTypes';

function load(body: unknown = json) {
  return loadPathways('/data/ssp-pathways/index.json', () =>
    Promise.resolve(new Response(JSON.stringify(body))),
  );
}

describe('emissions and concentrations along each path', () => {
  it('matches the scenario by name and keeps the model and both units distinct', async () => {
    const paths = await load({ ...json, scenarios: [...json.scenarios].reverse() });
    expect(emissionsAt(paths, 'SSP2-4.5', 2050)).toEqual({
      model: 'MESSAGE-GLOBIOM',
      forcing: 4.24,
      low: 3.46,
      high: 5.02,
      rcmip: 4.1,
      co2: 506.87,
      annual: 43.46,
      estimated: false,
    });
    expect(emissionsAt(paths, 'SSP1-1.9', 2100)).toEqual({
      model: 'IMAGE',
      forcing: 2.33,
      low: 2,
      high: 2.66,
      rcmip: 2.26,
      co2: 393.51,
      annual: -13.89,
      estimated: false,
    });
  });

  it('uses the published annual ppm even between emissions points', async () => {
    const paths = await load();
    const middle = emissionsAt(paths, 'SSP2-4.5', 2044);
    expect(middle.annual).toBeCloseTo(44.25 + 0.4 * (43.46 - 44.25));
    expect(middle.co2).toBe(488);
    expect(middle.estimated).toBe(true);
    // Before the decades, the scenario files also have a shorter first interval.
    expect(emissionsAt(paths, 'SSP1-1.9', 2018).annual).toBeCloseTo(39.15 + 0.6 * (39.69 - 39.15));
  });

  it('covers every year of the chart with interpolation flagged only between decades', async () => {
    const paths = await load();
    for (const id of SCENARIOS) {
      for (let year = 2020; year <= 2100; year++) {
        expect(emissionsAt(paths, id, year).estimated).toBe(year % 10 !== 0);
      }
    }
  });

  it('rejects missing or repeated paths and gaps in either series', async () => {
    const paths = await load();
    const first = paths.scenarios[0];
    if (first === undefined) throw new Error('No paths');
    await expect(load({ ...paths, scenarios: paths.scenarios.slice(1) })).rejects.toThrow(
      'scenarios',
    );
    await expect(load({ ...paths, scenarios: [...paths.scenarios, first] })).rejects.toThrow(
      'scenarios',
    );
    first.co2.pop();
    await expect(load(paths)).rejects.toThrow('annual CO₂');
    first.co2Emissions.splice(3, 1);
    await expect(load(paths)).rejects.toThrow('every decade');
    const fossil = await load();
    fossil.scenarios[4]?.co2Fossil.splice(3, 1);
    await expect(load(fossil)).rejects.toThrow('their fossil part every decade');
    const past = await load();
    past.history.co2Fossil.pop();
    await expect(load(past)).rejects.toThrow('history through 2014');
  });

  it('checks the join to history, annual estimates and the order of the bounds', async () => {
    const paths = await load();
    const path = paths.scenarios[0];
    if (!path) throw new Error('No paths');
    path.forcing[0] = [2015, 2.62, 3.45, 1.81];
    await expect(load(paths)).rejects.toThrow('IPCC bounds');
    const missing = await load();
    missing.scenarios[1]?.forcingRcmip.pop();
    await expect(load(missing)).rejects.toThrow('annual radiative forcing');
    missing.history.co2.pop();
    await expect(load(missing)).rejects.toThrow('history through 2014');
  });

  it('rejects out-of-order emissions and refuses to extrapolate beyond the data', async () => {
    const paths = await load();
    expect(() => emissionsAt(paths, 'SSP1-1.9', 2101)).toThrow(RangeError);
    expect(() => emissionsAt(paths, 'SSP1-1.9', 2014)).toThrow(RangeError);
    paths.scenarios[0]?.co2Emissions.shift();
    expect(() => emissionsAt(paths, 'SSP1-1.9', 2018)).toThrow(RangeError);
    paths.scenarios[0]?.co2Emissions.reverse();
    await expect(load(paths)).rejects.toThrow('year order');
    paths.scenarios.shift();
    expect(() => emissionsAt(paths, 'SSP1-1.9', 2020)).toThrow('Missing pathway');
  });
});
