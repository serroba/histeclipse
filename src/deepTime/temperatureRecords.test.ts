import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { isotopesAt, loadIsotopes, loadStageMeans, stageAt } from '../data/deepTemperature';
import { loadPaleoTempIndex } from '../data/paleoTemp';
import {
  laneShown,
  modelMeans,
  partText,
  stageSteps,
  temperatureReadings,
  type TemperatureRecords,
} from './temperatureRecords';

const served = (url: string): Promise<Response> =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
const stages = await loadStageMeans('/data/', served);
const isotopes = await loadIsotopes('/data/', served);
const scotese = await loadPaleoTempIndex('/data/paleotemp/index.json', served);
const cesm = await loadPaleoTempIndex('/data/cesm/index.json', served);
const all: TemperatureRecords = { stages, isotopes, scotese, cesm };
const none: TemperatureRecords = { stages: null, isotopes: null, scotese: null, cesm: null };

describe('deep time’s temperature records (#534)', () => {
  it('Given a moment, Then its stage, the shorter where two hold it, and none before the first', () => {
    expect(stages).toHaveLength(85);
    expect(stageAt(stages, 50)).toMatchObject({ stage: 'Ypresian', mean: 32.28, low: 29.73 });
    expect(stageAt(stages, 55.8)?.stage).toMatch(/PETM|Paleocene/);
    expect(stageAt(stages, 500)).toBeNull();
  });

  it('Given a moment, Then the nearest isotopes, and none beyond the record', () => {
    const few = [
      [0, 5],
      [1, 4],
      [2, 3],
    ] as const;
    expect([0, 0.4, 0.6, 2].map((ma) => isotopesAt(few, ma))).toEqual([5, 5, 4, 3]);
    expect(isotopesAt(few, 2.1)).toBeNull();
    expect(isotopesAt([], 0)).toBeNull();
  });

  it('Given a part of the bar, Then the lines run to its ends', () => {
    const means = modelMeans(scotese, [52, 48]);
    expect(means.map(([ma]) => ma)).toEqual([48, 50, 52]);
    expect(modelMeans(cesm, [400, 300])).toEqual([]);
    const steps = stageSteps(stages, [52, 50], 'mean');
    expect(steps).toEqual([
      [50, 32.28],
      [52, 32.28],
    ]);
    expect(laneShown([540, 0], isotopes)).toBe(false);
    expect(laneShown([145, 0], isotopes)).toBe(true);
    expect(laneShown([145, 66], isotopes)).toBe(false);
    expect(laneShown([66, 0], null)).toBe(false);
  });

  it('Given 450 million years ago, Then the sources’ means, and how far they part', () => {
    const readings = temperatureReadings(all, 450);
    expect(readings.map(({ source, text }) => [source, text])).toEqual([
      ['phanda', '27.9 °C (5–95%: 23.0 to 32.8) for the Katian; its Holocene 14.0 °C'],
      ['scotese', '14.0 °C (today 14.6 °C)'],
      ['cesm', '— covers the last 250 million years'],
    ]);
    expect(partText(readings)).toBe('They differ by 13.9 °C here.');
    expect(partText(temperatureReadings(all, 520))).toBe('');
    expect(temperatureReadings(all, 520)[0]?.text).toBe('— covers the last 487 million years');
    expect(temperatureReadings(all, 50).at(-1)).toMatchObject({ source: 'cenogrid', mean: null });
    expect(temperatureReadings(none, 50)).toEqual([]);
  });

  it('Given stages that do not reach today, Then no today beside them; and nothing where empty', () => {
    const late: TemperatureRecords = {
      ...none,
      stages: stages.filter(({ top }) => top > 40),
    };
    expect(temperatureReadings(late, 50).map(({ text }) => text)).toEqual([
      '32.3 °C (5–95%: 29.7 to 37.3) for the Ypresian',
    ]);
    const empty = { ...none, stages: [] };
    expect(temperatureReadings(empty, 50).map(({ mean }) => mean)).toEqual([null]);
  });
});
