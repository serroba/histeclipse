// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadOceanHeatRecord, type OceanHeatRecord } from '../../data/oceanHeatRecord';
import { CHART_WIDTH, HEAT_HEIGHT, heatText, heatView } from './chartModel';
import { heatCharts } from './charts';

const record = await loadOceanHeatRecord('/', (url) =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8'))),
);
const DEEP = '0-2000 m';

describe('the ocean’s heat by year', () => {
  it('Given the served files, Then two analyses a layer, and shares that make a whole', () => {
    expect(record.lines.map(({ id }) => id)).toEqual([
      'iap-0-700m',
      'iap-0-2000m',
      'ncei-0-700m',
      'ncei-0-2000m',
    ]);
    expect(record.gone.year).toBe(2020);
    expect(record.gone.shares.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1, 2);
    expect(record.imbalance[0]).toEqual({ year: 2001, value: 0.54 });
  });

  it('Given a year both have, Then each says its own value and range, and the text says both parts', () => {
    const view = heatView(record, DEEP, 2023);
    expect([view.first, view.last]).toEqual([1955, 2025]);
    expect(view.heat.title).toBe('Heat in the top 2,000 m, ZJ against 2006–2015');
    expect(view.heat.lines.map(({ name, value }) => [name, value])).toEqual([
      ['IAP', expect.stringMatching(/^\+\d+ ± \d+$/)],
      ['NOAA NCEI, 5-year means', expect.stringMatching(/^\+\d+ ± \d+$/)],
    ]);
    expect(view.imbalance.value).toBe('+1.8');
    expect(view.text).toMatch(
      /^In 2023, the top 2,000 m held \d+ ZJ more heat than its 2006–2015 average \(IAP\)\. Earth took in 1\.8 W\/m² more than it gave back\.$/,
    );
  });

  it('Given a year past a record, Then its last value is shown with its year, and the cursor goes', () => {
    const view = heatView(record, DEEP, 2030);
    expect(view.cursorX).toBeNull();
    expect(view.text).toBe(
      'In 2025, the top 2,000 m held 189 ZJ more heat than its 2006–2015 average (IAP).',
    );
    expect(view.heat.lines.map(({ value }) => value.slice(-6))).toEqual(['(2025)', '(2023)']);
    expect(view.imbalance.value).toBe('+0.8 (2024)');
  });

  it('Given an early year, Then less heat than the average; before the record, dashes', () => {
    expect(heatText(record, '0-700 m', 1960)).toBe(
      'In 1960, the top 700 m held 161 ZJ less heat than its 2006–2015 average (IAP).',
    );
    const before = heatView(record, DEEP, 1900);
    expect(before.text).toBe('The yearly record starts in 1955.');
    expect(before.heat.lines.map(({ value }) => value)).toEqual(['–', '–']);
    expect(before.imbalance.value).toBe('–');
    expect(before.cursorX).toBeNull();
    expect(heatText(record, 'elsewhere', 2000)).toBe('');
  });

  it('Given a year the Earth gave back more than it took, Then it says less', () => {
    const lost: OceanHeatRecord = { ...record, imbalance: [{ year: 2020, value: -0.3 }] };
    expect(heatText(lost, DEEP, 2020)).toContain('took in 0.3 W/m² less than it gave back');
  });

  it('Given the view, Then every point of every line and range is inside its chart', () => {
    for (const layer of ['0-700 m', DEEP])
      for (const { d, range } of heatView(record, layer, 2000).heat.lines)
        for (const point of `${d}L${range}`.matchAll(/([-\d.]+),([-\d.]+)/g)) {
          expect(Number(point[1])).toBeGreaterThanOrEqual(0);
          expect(Number(point[1])).toBeLessThanOrEqual(CHART_WIDTH);
          expect(Number(point[2])).toBeGreaterThanOrEqual(0);
          expect(Number(point[2])).toBeLessThanOrEqual(HEAT_HEIGHT);
        }
  });

  it('Given the charts drawn, Then three figures, the year marked on two, and the shares in words', () => {
    const box = document.createElement('div');
    box.append(...heatCharts(heatView(record, DEEP, 2020)));
    expect(box.querySelectorAll('figure')).toHaveLength(3);
    expect(box.querySelectorAll('.ocean-heat-cursor')).toHaveLength(2);
    expect(box.querySelectorAll('.ocean-heat-range')).toHaveLength(2);
    const gone = box.querySelector('[data-chart="gone"]')?.textContent;
    expect(gone).toContain('Where the heat gained from 1971 to 2020 went');
    expect(gone).toContain('Ocean 91%');
    expect(gone).toContain('Land 5%');
    expect(gone).toContain('Melting ice 3%');
    expect(gone).toContain('Air 1%');
    box.replaceChildren(...heatCharts(heatView(record, DEEP, 1900)));
    expect(box.querySelector('.ocean-heat-cursor')).toBeNull();
  });
});
