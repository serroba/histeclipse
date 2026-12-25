// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import json from '../../../public/data/ssp-pathways/index.json';
import { emissionsAt, type Pathways } from '../../data/emissions';
import { emissionsChart } from './emissionsChart';

const data = json as unknown as Pathways;

describe('Global CO₂ emissions chart', () => {
  it('compares the five pathways on a common scale with an explicit zero line', () => {
    const chart = emissionsChart('co2Emissions');
    chart.update(data, 'SSP2-4.5', 2050, emissionsAt(data, 'SSP2-4.5', 2050));
    const { root } = chart;
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toContain('SSP2-4.5 in 2050, 43.5 Gt CO₂/yr');
    expect([...root.querySelectorAll('text')].map((text) => text.textContent)).toEqual([
      'Gt CO₂/yr',
      '0',
      '60',
      '120',
      '1750',
      '1850',
      '1950',
      '2050',
      '2100',
    ]);
    const lines = root.querySelectorAll('polyline[data-scenario]');
    expect(lines).toHaveLength(5);
    for (const line of lines) {
      const points = line.getAttribute('points')?.split(' ');
      expect(points).toHaveLength(11);
      expect(points?.at(0)).toMatch(/^206\.24,/);
      expect(points?.at(-1)).toMatch(/^263\.00,/);
    }
    expect(root.querySelector('line')?.getAttribute('y1')).toBe('60.00');
    expect(lines.item(4).getAttribute('data-scenario')).toBe('SSP2-4.5');
    expect(lines.item(4).getAttribute('stroke')).toBe('var(--accent)');
  });

  it('joins annual projections to history and redraws the forcing band for the selected path', () => {
    for (const variable of ['co2', 'forcing'] as const) {
      const chart = emissionsChart(variable);
      chart.update(data, 'SSP5-8.5', 2100, emissionsAt(data, 'SSP5-8.5', 2100));
      const past = chart.root.querySelector('polyline')?.getAttribute('points')?.split(' ');
      expect(past).toHaveLength(265);
      const future = chart.root
        .querySelector('[data-scenario="SSP5-8.5"]')
        ?.getAttribute('points')
        ?.split(' ');
      expect(future).toHaveLength(87);
      expect(future?.[0]).toBe(past?.at(-1));
      const band = chart.root.querySelector('polygon');
      if (variable === 'co2') {
        expect(band).toBeNull();
        expect(chart.root.getAttribute('aria-label')).toContain('1135 ppm');
      } else {
        expect(band?.getAttribute('points')?.split(' ')).toHaveLength(172);
        expect(band?.getAttribute('points')).toContain('263.00,14.88 263.00,25.16');
        expect(chart.root.getAttribute('aria-label')).toContain('8.71 to 11.28 W/m²');
        chart.update(data, 'SSP1-1.9', 2100, emissionsAt(data, 'SSP1-1.9', 2100));
        expect(band?.getAttribute('points')).toContain('263.00,49.36 263.00,52.00');
      }
    }
  });

  it('moves the marker along interpolated segments and follows negative emissions below zero', () => {
    const chart = emissionsChart('co2Emissions');
    chart.update(data, 'SSP2-4.5', 2020, emissionsAt(data, 'SSP2-4.5', 2020));
    const { root } = chart;
    const dot = root.querySelector('circle');
    const low = root.querySelector('[data-scenario="SSP1-1.9"]');
    expect(dot?.getAttribute('cx')).toBe('210.20');
    chart.update(data, 'SSP2-4.5', 2044, emissionsAt(data, 'SSP2-4.5', 2044));
    expect(Number(dot?.getAttribute('cx'))).toBeCloseTo(226.04);
    expect(Number(dot?.getAttribute('cy'))).toBeCloseTo(60 - 0.4 * (44.25 + 0.4 * (43.46 - 44.25)));
    expect(root.getAttribute('aria-label')).toContain('interpolated');
    chart.update(data, 'SSP1-1.9', 2100, emissionsAt(data, 'SSP1-1.9', 2100));
    expect(root.querySelectorAll('polyline[data-scenario]').item(4)).toBe(low);
    expect(low?.getAttribute('stroke')).toBe('var(--accent)');
    expect(Number(dot?.getAttribute('cx'))).toBe(263);
    expect(Number(dot?.getAttribute('cy'))).toBeCloseTo(60 + 0.4 * 13.89);
    expect(root.getAttribute('aria-label')).toContain('-13.9 Gt CO₂/yr');
    expect(root.getAttribute('aria-label')).not.toContain('interpolated');
  });
});
