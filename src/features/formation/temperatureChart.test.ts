import { describe, expect, it } from 'vitest';

import { after, formationSeconds } from '../../deepTime/formationClock';
import { SOURCES } from '../../sources/registry';
import { temperatureCharts } from './temperatureChart';

const temperatureChart = (impactMa: number) => {
  const [whole] = temperatureCharts(impactMa);
  if (whole === undefined) throw new Error('no chart');
  return whole;
};

const YEAR = 365.25 * 86_400;

describe('Earth’s surface temperature on the formation clock (#1733)', () => {
  const chart = temperatureChart(4510);
  const series = (index: number) => chart.readings.filter((each) => each.series === index);

  it('draws one model from the rock vapour to the ice, in time order, within the clock', () => {
    const model = series(0);
    expect(model[0]?.value).toBeGreaterThan(2800);
    expect(model.at(-1)?.value).toBeLessThan(273);
    const times = model.map((each) => each.seconds);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    for (const reading of chart.readings) {
      expect(reading.value).toBeGreaterThanOrEqual(chart.low);
      expect(reading.value).toBeLessThanOrEqual(chart.high);
      expect(reading.seconds).toBeLessThanOrEqual(after(4510));
    }
    // A hot ocean once the magma ocean has frozen: about 500 K.
    expect(model.find((each) => each.seconds === 1e7 * YEAR)?.value).toBeCloseTo(470, -1);
  });

  it('puts the colder model at 4.3 billion years ago, below freezing', () => {
    const [kadoya] = series(1);
    expect(kadoya?.seconds).toBeCloseTo(formationSeconds(4510, 4300));
    expect(kadoya?.value).toBeLessThan(273);
  });

  it('draws the zircons across their dates, from the impact on where it is the younger', () => {
    const [zircons] = series(2);
    expect(zircons?.between?.[0]).toBeCloseTo(formationSeconds(4510, 4404));
    expect(zircons?.between?.[1]).toBeCloseTo(
      formationSeconds(4510, 4000) > after(4510) ? after(4510) : formationSeconds(4510, 4000),
    );
    const young = temperatureChart(4350).readings.find((each) => each.series === 2);
    expect(young?.between?.[0]).toBe(0);
    // Ending a young impact's clock sooner, the model is cut there.
    expect(temperatureChart(4350).readings.every((each) => each.seconds <= after(4350))).toBe(true);
  });

  it('names its studies, each registered, and says it is a model', () => {
    expect(chart.says).toMatch(/^A model, not a record/);
    const cited = [...chart.says.matchAll(/\]\(([A-Za-z0-9]+)\)/g)].map((match) => match[1]);
    expect(cited).toEqual(['zahnle2007', 'kadoya2020', 'wilde2001', 'valley2002', 'sleep2010']);
    for (const id of cited) expect(SOURCES).toHaveProperty(id ?? '');
  });

  it('zooms in on the ocean, the models and the zircons told apart there', () => {
    const [, ocean] = temperatureCharts(4510);
    expect(ocean?.name).toBe('The ocean');
    expect(ocean?.readings.every((each) => each.value >= 150 && each.value <= 550)).toBe(true);
    expect(new Set(ocean?.readings.map((each) => each.series))).toEqual(new Set([0, 1, 2]));
  });
});
