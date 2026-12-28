import { describe, expect, it } from 'vitest';

import json from '../../public/data/warming-levels/index.json';
import {
  formatWarming,
  loadWarmingLevels,
  sampleWarming,
  warmingAgreementAt,
  warmingValueAt,
  type WarmingMap,
  type WarmingSample,
} from './warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from './warmingTypes';

const load = (body: unknown) =>
  loadWarmingLevels('/data/warming-levels/index.json', () =>
    Promise.resolve(new Response(JSON.stringify(body))),
  );

describe('AR6 global warming levels', () => {
  it('provides annual changes at four levels, with independent maps for model agreement', async () => {
    const index = await load(json);
    expect(index.baseline).toBe('1850–1900');
    expect(index.sources).toEqual(['ar6Ch4Data', 'lee2021']);
    for (const [variable, { levels }] of Object.entries(index.variables)) {
      expect(levels.map(({ level }) => level)).toEqual(WARMING_LEVELS);
      for (const { level, file, robustness } of levels) {
        const stem = `${variable}-${String(level)}`;
        expect([file, robustness]).toEqual([`${stem}.png`, `${stem}-robustness.webp`]);
      }
    }
  });

  it('keeps Table 4.5’s 20-year periods and estimates that never cross by 2100', async () => {
    const index = await load(json);
    const scenarios = index.crossing.levels.find((entry) => entry.level === 2)?.scenarios;
    expect(scenarios).toHaveLength(5);
    expect(scenarios).toContainEqual({
      scenario: 'SSP2-4.5',
      central: [2043, 2062],
      early: [2028, 2047],
      late: [2075, 2094],
    });
    expect(scenarios).toContainEqual({
      scenario: 'SSP1-2.6',
      central: null,
      early: [2031, 2050],
      late: null,
    });
  });

  it('rejects incompatible grids, codes and missing levels before drawing', async () => {
    await expect(load({ ...json, rows: 180 })).rejects.toThrow('1° globe grid');
    const robustness = { ...json.robustness, robust: 1 };
    await expect(load({ ...json, robustness })).rejects.toThrow('robustness codes');
    const crossing = { ...json.crossing, levels: json.crossing.levels.slice(1) };
    await expect(load({ ...json, crossing })).rejects.toThrow('Missing warming level');
    const missing = structuredClone(json);
    missing.crossing.levels[0]?.scenarios.pop();
    await expect(load(missing)).rejects.toThrow('Missing emissions scenario');
  });
});

function blank(variable: WarmingVariable): WarmingMap {
  const { columns, rows } = json;
  const { low, high } = json.variables[variable];
  return {
    level: 2,
    variable,
    columns,
    rows,
    low,
    high,
    models: 1,
    pixels: new Uint8ClampedArray(columns * rows * 4),
    mask: new Uint8ClampedArray(columns * rows * 4),
  };
}

describe('reading a place on the warming maps', () => {
  it('reproduces the 2°C maps at the nearest central Australian node (24°S, 134°E)', () => {
    const at = (114 * 361 + 314) * 4;
    const heat = blank('temperature');
    const rain = blank('precipitation');
    // RGBA and mask samples from the served temperature-2 and precipitation-2 PNGs.
    heat.pixels.set([41, 0, 255, 255], at);
    rain.pixels.set([57, 55, 255, 255], at);
    rain.mask.set([128, 128, 128, 255], at);
    const sample: WarmingSample = sampleWarming(heat, -24.3, 133.9);
    expect(sample).toMatchObject({ level: 2, lat: -24, lon: 134, agreement: 'robust' });
    expect(formatWarming(heat.variable, sample.value)).toBe('+2.4°C');
    const rainfall = sampleWarming(rain, -24.3, 133.9);
    expect(rainfall.agreement).toBe('notRobust');
    expect(formatWarming(rain.variable, rainfall.value)).toBe('+2%');
  });

  it('uses the same offsets as the globe, wrapping at the date line and reading the poles', () => {
    const map = blank('precipitation');
    const at = 180 * 361 * 4;
    map.pixels.set([40, 55, 255, 255], at);
    map.mask.set([255, 255, 255, 255], at);
    const sample = sampleWarming(map, -90, 180);
    expect(sample).toMatchObject({ lat: -90, lon: -180, agreement: 'conflicting' });
    expect(sample.value).toBe(warmingValueAt(map, at));
    expect(sample.agreement).toBe(warmingAgreementAt(map, at));
    expect(formatWarming(map.variable, sample.value)).toBe('−14%');
    expect(sampleWarming(map, 90, 540)).toMatchObject({ lat: 90, lon: -180, value: 0 });
  });

  it('rounds at the precision of the images and omits the sign when rounded to zero', () => {
    expect(formatWarming('temperature', 2)).toBe('+2.0°C');
    expect(formatWarming('precipitation', -0.2)).toBe('0%');
  });
});
