// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { loadIsotopes, loadStageMeans } from '../data/deepTemperature';
import { loadPaleoTempIndex } from '../data/paleoTemp';
import type { TemperatureRecords } from '../deepTime/temperatureRecords';
import { createTemperatureChart } from './temperatureChart';

const served = (url: string): Promise<Response> =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
const stages = await loadStageMeans('/data/', served);
const isotopes = await loadIsotopes('/data/', served);
const scotese = await loadPaleoTempIndex('/data/paleotemp/index.json', served);
const cesm = await loadPaleoTempIndex('/data/cesm/index.json', served);
const all: TemperatureRecords = { stages, isotopes, scotese, cesm };
const none: TemperatureRecords = { stages: null, isotopes: null, scotese: null, cesm: null };

describe('the chart over the slider', () => {
  function made() {
    const onMa = vi.fn();
    const chart = createTemperatureChart({ onMa });
    const render = (...of: Parameters<typeof chart.render>): void => {
      chart.render(...of);
    };
    const lines = (): (string | null)[] =>
      [...chart.chart.querySelectorAll('[data-series]')].map((line) =>
        line.getAttribute('data-series'),
      );
    const lane = () => chart.chart.querySelector<HTMLElement>('.deep-isotopes-box');
    return { chart: chart.chart, legend: chart.legend, render, onMa, lines, lane };
  }

  it('Given the 540 million years, Then a line a source, PhanDA’s range, and no isotopes’ lane', () => {
    const { chart, legend, render, lines, lane } = made();
    render(all, 50, 540, 0);
    expect(chart.hidden).toBe(false);
    expect(lines()).toEqual(['phanda', 'scotese', 'cesm']);
    expect(chart.querySelectorAll('.sea-band')).toHaveLength(1);
    expect([...chart.querySelectorAll('.deep-means-tick')].map((t) => t.textContent)).toEqual([
      '10 °C',
      '20 °C',
      '30 °C',
    ]);
    expect(lane()?.hidden).toBe(true);
    expect(legend.querySelectorAll('li[data-series]')).toHaveLength(4);
    expect(legend.querySelector('a')?.getAttribute('href')).toContain('doi.org');
  });

  it('Given the Cenozoic, Then the isotopes have their lane; the same view is not drawn again', () => {
    const { chart, render, lane } = made();
    render(all, 50, 66, 0);
    expect(lane()?.hidden).toBe(false);
    expect(lane()?.querySelector('path')?.getAttribute('d')?.length).toBeGreaterThan(1000);
    const line = chart.querySelector('[data-series]');
    const cursor = chart.querySelector('.sea-cursor');
    const before = cursor?.getAttribute('x1');
    render(all, 30, 66, 0);
    expect(chart.querySelector('[data-series]')).toBe(line);
    expect(cursor?.getAttribute('x1')).not.toBe(before);
  });

  it('Given nothing to draw, Then no chart: loading, off, or over Earth’s whole history', () => {
    const { chart, legend, render } = made();
    render(none, 50, 540, 0);
    expect(chart.hidden).toBe(true);
    render(all, 50, 4568, 0);
    expect([chart.hidden, legend.hidden]).toEqual([true, false]);
    render({ ...none, scotese }, 50, 540, 0);
    expect(chart.hidden).toBe(false);
    // One stage alone, the same all through, still has a height.
    const flat = stages
      .slice(1, 2)
      .map((stage) => ({ ...stage, low: stage.mean, high: stage.mean }));
    render({ ...none, stages: flat }, 0.05, 0.1, 0.02);
    expect(chart.querySelector('[data-series]')?.getAttribute('d')).not.toContain('NaN');
    render(null, 50, 540, 0);
    expect([chart.hidden, legend.hidden]).toEqual([true, true]);
  });

  it('Given the pointer over it, Then it reads that moment, and a click goes there', () => {
    const { chart, render, onMa } = made();
    chart.click();
    chart.dispatchEvent(new PointerEvent('pointermove', { clientX: 90 }));
    expect(chart.querySelector<HTMLElement>('.sea-tip')?.hidden).toBe(true);
    expect(onMa).not.toHaveBeenCalled();
    render(all, 50, 540, 0);
    const plot = chart.querySelector('svg');
    if (plot === null) throw new Error('no chart');
    plot.getBoundingClientRect = () => new DOMRect(0, 0, 540, 72);
    chart.dispatchEvent(new PointerEvent('pointermove', { clientX: 90 }));
    const tip = chart.querySelector<HTMLElement>('.sea-tip');
    expect(tip?.hidden).toBe(false);
    expect(tip?.textContent).toContain('450.0 Ma');
    expect(tip?.textContent).toContain('Scotese 2022: 14.0 °C');
    chart.dispatchEvent(new MouseEvent('click', { clientX: 90 }));
    expect(onMa).toHaveBeenCalledWith(450);
    chart.dispatchEvent(new PointerEvent('pointerleave'));
    expect(tip?.hidden).toBe(true);
  });
});
