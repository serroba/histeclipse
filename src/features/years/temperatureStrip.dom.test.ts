// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import json from '../../../public/data/holocene-temperature.json';
import type { HoloceneTemperature } from '../../data/holoceneTemperature';
import type { Layer } from '../../state/viewState';
import {
  celsiusText,
  createTemperatureStrip,
  stripRange,
  temperatureAt,
  temperatureShown,
  temperatureText,
  temperatureView,
} from './temperatureStrip';

const data = json as unknown as HoloceneTemperature;

describe('global temperature under the years’ slider', () => {
  it('Given a year, Then it is said from the newest record that has it', () => {
    expect(temperatureAt(data, 2000)?.record).toBe('measured, HadCRUT5');
    expect(temperatureAt(data, 1200)?.record).toBe('PAGES 2k');
    expect(temperatureAt(data, -5000)?.record).toBe('Osman 2021');
    expect(temperatureAt(data, -30_000)).toBeNull();
    // Past the latest complete year, that year's.
    const latest = temperatureAt(data, 2100);
    expect(latest?.year).toBeLessThan(2100);
    expect(temperatureText(data, -30_000)).toMatch(/not recorded/);
    expect(temperatureText(data, 1900)).toMatch(
      /^Global temperature in 1900 CE: [+−]?\d\.\d °C against 1850–1900 \(measured, HadCRUT5\)$/,
    );
  });

  it('Given a temperature, Then it is signed to a tenth', () => {
    expect(celsiusText(1.234)).toBe('+1.2 °C');
    expect(celsiusText(-0.26)).toBe('−0.3 °C');
    expect(celsiusText(0.01)).toBe('0.0 °C');
  });

  it('Given the industrial era, Then the records reach its edges, with no corridor', () => {
    const view = temperatureView(data, 1750, 2026, 1900);
    expect(view.lines.map(({ id }) => id)).toEqual(['lgmr', 'pages2k', 'hadcrut5']);
    for (const { points } of view.lines) expect(points.length).toBeGreaterThan(1);
    const measured = view.lines.find(({ id }) => id === 'hadcrut5');
    expect(measured?.points[0]?.[0]).toBe(1850);
    expect(view.corridor).toBeNull();
    const { low, high } = stripRange(view);
    expect(low).toBeLessThan(0);
    expect(high).toBeGreaterThan(1.2);
  });

  it('Given the Holocene, Then the corridor shows, and a record outside the years is left out', () => {
    const view = temperatureView(data, -9700, 2026, -5000);
    expect(view.corridor).not.toBeNull();
    expect(temperatureView(data, 1900, 2026, 2000).lines.map(({ id }) => id)).toEqual([
      'pages2k',
      'hadcrut5',
    ]);
  });

  it('Given the layer off, deep time, or the records loading, Then no strip', () => {
    const records = { want: vi.fn(), value: (): HoloceneTemperature | null => null };
    const time = { date: { year: 1900 } } as never;
    const years = { first: 1750, last: 2026 };
    const on = { layers: new Set<Layer>(['temperature']), mode: 'globe' as const, ma: null, time };
    expect(temperatureShown({ ...on, layers: new Set<Layer>() }, records, years)).toBeNull();
    expect(temperatureShown({ ...on, ma: 0.1 }, records, years)).toBeNull();
    expect(records.want).not.toHaveBeenCalled();
    expect(temperatureShown(on, records, years)).toBeNull();
    expect(records.want).toHaveBeenCalled();
    expect(temperatureShown(on, { ...records, value: () => data }, years)?.year).toBe(1900);
  });

  it('Given a view, Then the strip draws the lines, the level and the cursor; dragged, it says the year', () => {
    const why = document.createElement('button');
    const onYear = vi.fn();
    const strip = createTemperatureStrip(onYear, why);
    expect(strip.root.hidden).toBe(true);
    // Before a view, a press says nothing.
    const plot = strip.root.querySelector<HTMLElement>('.temperature-plot');
    if (plot === null) throw new Error('no plot');
    plot.setPointerCapture = vi.fn();
    plot.hasPointerCapture = () => true;
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 50 }));
    expect(onYear).not.toHaveBeenCalled();
    const view = temperatureView(data, -9700, 2026, -5000);
    strip.render(view);
    expect(strip.root.hidden).toBe(false);
    expect(strip.root.querySelectorAll('polyline')).toHaveLength(3);
    expect(strip.root.querySelector('.temperature-zero')).not.toBeNull();
    expect(strip.root.querySelector('.temperature-corridor')).not.toBeNull();
    expect(strip.root.querySelector('[data-testid="temperature-label"]')?.textContent).toBe(
      view.text,
    );
    expect(strip.root.getAttribute('aria-label')).toContain(view.text);
    expect(strip.root.contains(why)).toBe(true);
    const cursor = strip.root.querySelector<HTMLElement>('.temperature-cursor');
    expect(Number.parseFloat(cursor?.style.left ?? '')).toBeCloseTo((4700 / 11726) * 100);
    // A box to drag along: halfway is halfway through the years shown.
    plot.getBoundingClientRect = () => ({ left: 0, width: 200 }) as DOMRect;
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100 }));
    plot.dispatchEvent(new PointerEvent('pointermove', { clientX: 200 }));
    expect(onYear.mock.calls).toEqual([[Math.round((-9700 + 2026) / 2)], [2026]]);
    // The same years keep the lines; a year outside them hides the cursor; none hides the strip.
    const lines = strip.root.querySelector('polyline');
    strip.render({ ...view, year: -20_000 });
    expect(strip.root.querySelector('polyline')).toBe(lines);
    expect(cursor?.hidden).toBe(true);
    strip.render(null);
    expect(strip.root.hidden).toBe(true);
    // Without a why, the caption is the label alone.
    expect(createTemperatureStrip(onYear).root.querySelector('button')).toBeNull();
  });
});
