// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import json from '../../../public/data/ssp-pathways/index.json';
import type { Pathways } from '../../data/emissions';
import { emissionsChart } from './emissionsChart';

const data = json as unknown as Pathways;

describe('Global CO₂ emissions chart', () => {
  it('compares the five pathways on a common scale with an explicit zero line', () => {
    const chart = emissionsChart();
    chart.update(data, 'SSP2-4.5', 2050);
    const { root } = chart;
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toContain('SSP2-4.5 in 2050, 43.5 Gt CO₂/yr');
    expect([...root.querySelectorAll('text')].map((text) => text.textContent)).toEqual([
      'Gt CO₂/yr',
      '0',
      '60',
      '120',
      '2020',
      '2060',
      '2100',
    ]);
    const lines = root.querySelectorAll('polyline');
    expect(lines).toHaveLength(5);
    for (const line of lines) {
      const points = line.getAttribute('points')?.split(' ');
      expect(points).toHaveLength(9);
      expect(points?.at(0)).toMatch(/^28\.00,/);
      expect(points?.at(-1)).toMatch(/^263\.00,/);
    }
    expect(root.querySelector('line')?.getAttribute('y1')).toBe('60.00');
    expect(lines.item(4).getAttribute('data-scenario')).toBe('SSP2-4.5');
    expect(lines.item(4).getAttribute('stroke')).toBe('var(--accent)');
  });

  it('moves the marker along interpolated segments and follows negative emissions below zero', () => {
    const chart = emissionsChart();
    chart.update(data, 'SSP2-4.5', 2020);
    const { root } = chart;
    const dot = root.querySelector('circle');
    const low = root.querySelector('[data-scenario="SSP1-1.9"]');
    expect(dot?.getAttribute('cx')).toBe('28.00');
    chart.update(data, 'SSP2-4.5', 2044);
    expect(Number(dot?.getAttribute('cx'))).toBeCloseTo(98.5);
    expect(Number(dot?.getAttribute('cy'))).toBeCloseTo(60 - 0.4 * (44.25 + 0.4 * (43.46 - 44.25)));
    expect(root.getAttribute('aria-label')).toContain('interpolated');
    chart.update(data, 'SSP1-1.9', 2100);
    expect(root.querySelectorAll('polyline').item(4)).toBe(low);
    expect(low?.getAttribute('stroke')).toBe('var(--accent)');
    expect(Number(dot?.getAttribute('cx'))).toBe(263);
    expect(Number(dot?.getAttribute('cy'))).toBeCloseTo(60 + 0.4 * 13.89);
    expect(root.getAttribute('aria-label')).toContain('-13.9 Gt CO₂/yr');
    expect(root.getAttribute('aria-label')).not.toContain('interpolated');
  });
});
