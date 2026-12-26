import { describe, expect, it } from 'vitest';

import json from '../../public/data/holocene-temperature.json';
import {
  bandPath,
  chartDateText,
  chartSecondsAt,
  completePoints,
  corridorOf,
  DRAW_MS,
  drawnPoints,
  MEASURED_FROM,
  glacialLow,
  latestYear,
  linePath,
  loadHoloceneTemperature,
  maAtChartSeconds,
  PANELS,
  panelLabel,
  rangedPoints,
  WIDE_CHART,
  msAt,
  reachedAt,
  seriesOf,
  xOf,
  yearOf,
  yOf,
  type HoloceneTemperature,
  type TemperatureSeries,
} from './holoceneTemperature';

const data: HoloceneTemperature = await loadHoloceneTemperature('/t.json', () =>
  Promise.resolve(new Response(JSON.stringify(json))),
);

describe('the temperature records', () => {
  it('are the four the report cites, one of them Antarctic', () => {
    expect(data.series.map((each) => each.id)).toEqual(['epica', 'lgmr', 'pages2k', 'hadcrut5']);
    expect(data.series.filter((each) => each.scope === 'antarctic').map((each) => each.id)).toEqual(
      ['epica'],
    );
    expect(seriesOf(data, 'epica').points[0]?.[0]).toBeLessThan(-790_000);
  });

  it('reject a file of another shape', async () => {
    await expect(
      loadHoloceneTemperature('/t.json', () =>
        Promise.resolve(new Response(JSON.stringify({ schemaVersion: 2, series: [] }))),
      ),
    ).rejects.toThrow();
  });

  it('name a missing series', () => {
    expect(() => seriesOf({ ...data, series: [] }, 'lgmr')).toThrow(/No lgmr/);
  });
});

describe('what the chapter says of them', () => {
  // The caption's words, held to the data.
  it('the last 10,000 years before industry stayed within about a degree', () => {
    const { low, high } = corridorOf(data);
    expect(high - low).toBeGreaterThan(0.8);
    expect(high - low).toBeLessThan(1.2);
  });

  it('the last ice age was about 7 °C colder, globally', () => {
    const { year, celsius } = glacialLow(data);
    expect(celsius).toBeLessThan(-6.5);
    expect(celsius).toBeGreaterThan(-8);
    expect(year).toBeLessThan(-15_000);
  });

  it('the last full year measured was about 1.4 °C above 1850–1900, out of the corridor', () => {
    const { year, celsius } = latestYear(data);
    expect(year).toBe(2025);
    expect(celsius).toBeCloseTo(1.41, 2);
    expect(celsius).toBeGreaterThan(corridorOf(data).high + 1);
  });

  it('leaves out a year the file marks as perhaps incomplete', () => {
    const series = seriesOf(data, 'hadcrut5');
    expect(completePoints(series).at(-1)?.[0]).toBe((series.lastYear ?? 0) - 1);
    expect(completePoints(seriesOf(data, 'lgmr'))).toBe(seriesOf(data, 'lgmr').points);
    expect(() => latestYear({ ...data, series: [{ ...series, points: [] }] })).toThrow(
      /No complete year/,
    );
  });
});

describe('the chart’s scales', () => {
  it('spread time over three panels, each linear, edge to edge', () => {
    expect(PANELS.reduce((sum, panel) => sum + panel.share, 0)).toBeCloseTo(1, 9);
    expect(xOf(-900_000)).toBe(0);
    expect(xOf(-800_000)).toBe(0);
    expect(xOf(-20_000)).toBeCloseTo(PANELS[0]?.share ?? 0, 9);
    expect(xOf(1750)).toBeCloseTo(1 - (PANELS[2]?.share ?? 0), 9);
    expect(xOf(2030)).toBeCloseTo(1, 9);
    expect(xOf(3000)).toBe(1);
    expect(xOf(1900)).toBeGreaterThan(xOf(1800));
  });

  it('draw the ice ages slowest, so the globe beside can follow them', () => {
    expect(DRAW_MS).toBe(22_000);
    expect(reachedAt(-5)).toBe(0);
    expect(reachedAt(0)).toBe(0);
    expect(reachedAt(6000)).toBeCloseTo(0.16);
    expect(reachedAt(12_000)).toBeCloseTo(0.32);
    expect(reachedAt(19_000)).toBeCloseTo(0.72);
    expect(reachedAt(DRAW_MS)).toBe(1);
    expect(reachedAt(DRAW_MS + 1)).toBe(1);
  });

  it('read back when the line reaches a point, so a reader can drag it there', () => {
    for (const ms of [0, 3000, 12_000, 15_500, 19_000, 21_000]) {
      expect(msAt(reachedAt(ms))).toBeCloseTo(ms, 6);
    }
    expect(msAt(-0.2)).toBe(0);
    expect(msAt(1)).toBe(DRAW_MS);
    expect(msAt(1.5)).toBe(DRAW_MS);
  });

  it('read back the year at a point across them', () => {
    for (const year of [-800_000, -400_000, -20_000, -8050, 1, 1750, 1850, 2025, 2030]) {
      expect(yearOf(xOf(year))).toBeCloseTo(year, 6);
    }
    expect(yearOf(-0.1)).toBe(-800_000);
    expect(yearOf(1.5)).toBe(2030);
  });

  it('name the cursor’s year: thousands of years ago, then BCE, CE and the year', () => {
    expect(chartDateText(-798_050)).toBe('800,000 years ago');
    expect(chartDateText(-18_050)).toBe('20,000 years ago');
    expect(chartDateText(-9700)).toBe('12,000 years ago');
    expect(chartDateText(-3012)).toBe('3,000 BCE');
    expect(chartDateText(0)).toBe('1 BCE');
    expect(chartDateText(20)).toBe('1 CE');
    expect(chartDateText(1234)).toBe('1200 CE');
    expect(chartDateText(1903.6)).toBe('1904');
  });

  it('put warm at the top and clamp what falls outside', () => {
    expect(yOf(4)).toBe(0);
    expect(yOf(-10)).toBe(1);
    expect(yOf(20)).toBe(0);
    expect(yOf(-20)).toBe(1);
    expect(yOf(0)).toBeCloseTo(4 / 14, 9);
  });

  it('draw a line through the medians and a band round the range', () => {
    const points: TemperatureSeries['points'] = [
      [-800_000, 4, null, null],
      [2030, -10, -12, -11],
    ];
    expect(linePath(points, 100, 50)).toBe('M0.0 0.0L100.0 50.0');
    expect(bandPath(points, 100, 50)).toBe('M100.0 50.0L100.0 50.0Z');
    expect(bandPath([[0, 0, null, null]], 100, 50)).toBe('');
  });

  it('leaves out the bin a record is measured against, whose range has no width (#537)', () => {
    const { points } = seriesOf(data, 'lgmr');
    expect(points.at(-1)).toEqual([1850, 0, 0, 0]);
    expect(rangedPoints(points)).toEqual(points.slice(0, -1));
    expect(rangedPoints(seriesOf(data, 'epica').points)).toEqual([]);
    // So the ice ages' chart no longer narrows it to nothing as measurement starts.
    expect(bandPath(points, 100, 50)).toBe(bandPath(points.slice(0, -1), 100, 50));
  });
});

describe('each record drawn only until a better one takes over (#1543)', () => {
  const lastDrawn = (id: TemperatureSeries['id']) => drawnPoints(seriesOf(data, id)).at(-1)?.[0];

  it('ends the Antarctic core, on its own zero, as the industrial era starts', () => {
    expect(lastDrawn('epica')).toBeLessThanOrEqual(1750);
    expect(lastDrawn('epica')).toBeGreaterThan(1500);
  });

  it('ends the global reconstructions where measurement starts', () => {
    expect(lastDrawn('pages2k')).toBe(MEASURED_FROM);
    expect(lastDrawn('lgmr')).toBe(MEASURED_FROM);
    expect(seriesOf(data, 'pages2k').points.at(-1)?.[0]).toBeGreaterThan(MEASURED_FROM);
  });

  it('draws every complete year measured', () => {
    const measured = seriesOf(data, 'hadcrut5');
    expect(drawnPoints(measured)).toEqual(completePoints(measured));
  });
});

describe('the panels say how long they span, as the scale changes at each edge (#1543)', () => {
  it('on a wide chart: thousands of years, then years', () => {
    expect(PANELS.map((panel) => panelLabel(panel, WIDE_CHART))).toEqual([
      'Ice ages · 780k years',
      'Holocene · 22k years',
      'Industrial era · 280 years',
    ]);
  });

  it('on a narrow one, the name alone', () => {
    expect(PANELS.map((panel) => panelLabel(panel, WIDE_CHART - 1))).toEqual([
      'Ice ages',
      'Holocene',
      'Industrial era',
    ]);
  });
});

describe('the chart’s own clock, which deep time plays at while it shows (#1276)', () => {
  it('gives each panel its time: the ice ages 12 s, the Holocene 7, the industrial era 3', () => {
    // Its left edge: 800,000 years before 2000.
    expect(chartSecondsAt(0.80195)).toBeCloseTo(0, 6);
    expect(chartSecondsAt(0.02 + 0.00195)).toBeCloseTo(12, 6);
    expect(chartSecondsAt((1950 - 1750) / 1e6)).toBeCloseTo(19, 6);
    // Deep time's present, 1950: most of the way through the industrial era's three seconds.
    expect(chartSecondsAt(0)).toBeCloseTo(19 + (3 * 200) / 280, 6);
  });

  it('reads its seconds back as the moment they reach', () => {
    for (const ma of [0.8, 0.5, 0.021, 0.005, 0.0001, 0]) {
      expect(maAtChartSeconds(chartSecondsAt(ma))).toBeCloseTo(ma, 9);
    }
    // Past its right edge: the years after 1950, before deep time's present.
    expect(maAtChartSeconds(DRAW_MS / 1000)).toBeLessThan(0);
  });
});
