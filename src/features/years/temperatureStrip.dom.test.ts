// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { pathColour } from '../../data/warmingTypes';
import json from '../../../public/data/holocene-temperature.json';
import warmingJson from '../../../public/data/warming-series.json';
import type { HoloceneTemperature } from '../../data/holoceneTemperature';
import type { WarmingSeries } from '../../data/warmingSeries';
import type { Layer } from '../../state/viewState';
import {
  celsiusText,
  stripRange,
  temperatureAt,
  temperaturePathText,
  temperatureShown,
  temperatureText,
  temperatureView,
} from './temperatureModel';
import { createTemperatureStrip } from './temperatureStrip';

const data = json as unknown as HoloceneTemperature;
const series = new Map(
  warmingJson.scenarios.map(({ name, points }) => [name, points]),
) as unknown as WarmingSeries;
const noPaths = { want: vi.fn(), value: (): WarmingSeries | null => null };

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
      /^Global temperature in 1900 CE: [+−]\d\.\d\d °C, 95% range [+−]\d\.\d\d to [+−]\d\.\d\d \(measured, HadCRUT5\)$/,
    );
    // A reconstruction keeps its short caption, with no range said yet.
    expect(temperatureText(data, 1200)).toMatch(/°C against 1850–1900 \(PAGES 2k\)$/);
  });

  it('Given a measured year, Then its own 95% range is said and shaded, wider in the early years (#537)', () => {
    const wide = (year: number): number => {
      const range = temperatureAt(data, year)?.range ?? null;
      if (range === null) throw new Error(`no range in ${String(year)}`);
      return range.high - range.low;
    };
    expect(wide(1855)).toBeGreaterThan(3 * wide(2020));
    expect(temperatureAt(data, 1200)?.range).toBeNull();
    const view = temperatureView(data, 1900, 2000, 1950);
    // The years shown, and one either side so that the shading reaches their edges.
    expect(view.measuredRange.map(([year]) => year)).toEqual(
      Array.from({ length: 103 }, (_, index) => 1899 + index),
    );
    for (const [year, low, high] of view.measuredRange) {
      const said = temperatureAt(data, year)?.celsius ?? NaN;
      expect(low).toBeLessThanOrEqual(said);
      expect(high).toBeGreaterThanOrEqual(said);
    }
    // The scale holds the range, not the line alone.
    const all = temperatureView(data, 1850, 2025, 1950);
    const { low } = stripRange({ ...all, lines: all.lines.slice(-1) });
    expect(low).toBeLessThan(Math.min(...all.measuredRange.map(([, least]) => least)));
    // Before measurement there is none, and nothing is shaded.
    const before = temperatureView(data, 1000, 1700, 1500);
    expect(before.measuredRange).toEqual([]);
    const strip = createTemperatureStrip(vi.fn());
    strip.render(before);
    expect(strip.root.querySelector('.temperature-measured-range')).toBeNull();
    strip.render(view);
    const shape = strip.root.querySelector('.temperature-measured-range');
    expect(shape?.getAttribute('points')?.split(' ')).toHaveLength(206);
    // Without the measured record, no range.
    const without = { ...data, series: data.series.filter(({ id }) => id !== 'hadcrut5') };
    expect(temperatureView(without, 1750, 2000, 1900).measuredRange).toEqual([]);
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
    const climate = { scenario: 'SSP2-4.5', compare: null } as never;
    // Years that stop before the paths begin ask for the records alone.
    const years = { first: 1750, last: 2010 };
    const on = {
      layers: new Set<Layer>(['temperature']),
      mode: 'globe' as const,
      ma: null,
      time,
      climate,
    };
    expect(
      temperatureShown({ ...on, layers: new Set<Layer>() }, records, years, noPaths),
    ).toBeNull();
    expect(temperatureShown({ ...on, ma: 0.1 }, records, years, noPaths)).toBeNull();
    expect(records.want).not.toHaveBeenCalled();
    expect(temperatureShown(on, records, years, noPaths)).toBeNull();
    expect(records.want).toHaveBeenCalled();
    const loaded = { ...records, value: () => data };
    expect(temperatureShown(on, loaded, years, noPaths)?.year).toBe(1900);
    expect(noPaths.want).not.toHaveBeenCalled();
  });

  it('Given years that reach the paths, Then their warming is asked for, and joins once loaded (#2180)', () => {
    const records = { want: vi.fn(), value: () => data };
    let loaded: WarmingSeries | null = null;
    const warming = { want: vi.fn(), value: () => loaded };
    const on = {
      layers: new Set<Layer>(['temperature']),
      mode: 'globe' as const,
      ma: null,
      time: { date: { year: 2070 } } as never,
      climate: { scenario: 'SSP2-4.5', compare: 'SSP5-8.5' } as never,
    };
    const years = { first: 1750, last: 2100 };
    // Until the paths load the records stand alone, and say the last year measured.
    const before = temperatureShown(on, records, years, warming);
    expect(warming.want).toHaveBeenCalledOnce();
    expect(before?.paths).toBeNull();
    expect(before?.text).toMatch(/\(measured, HadCRUT5\)$/);
    loaded = series;
    const view = temperatureShown(on, records, years, warming);
    expect(view?.paths?.lines.map(({ id, role }) => `${id} ${role}`).slice(-2)).toEqual([
      'SSP5-8.5 compare',
      'SSP2-4.5 picked',
    ]);
    expect(view?.text).toBe(
      'Global temperature in 2070 CE, Intermediate path: +2.4 °C (very likely 1.9–3.0) · Very high path: +3.3 °C (2.5–4.1) · projected 20-year means',
    );
  });

  it('Given a year past today, Then the caption names the path, its range, and that it is a projected 20-year mean; up to today it is the record’s (#2180)', () => {
    const ahead = { series, picks: { picked: 'SSP2-4.5', compare: null } } as const;
    expect(temperaturePathText(ahead, 2050)).toBe(
      'Global temperature in 2050 CE, Intermediate path: +2.0 °C (very likely 1.6–2.4) · projected 20-year mean',
    );
    // The paths' last 20-year mean is 2099's: 2100 says so.
    expect(temperaturePathText(ahead, 2100)).toMatch(/^Global temperature in 2099 CE, /);
    expect(temperaturePathText({ ...ahead, series: new Map() }, 2050)).toBeNull();
    expect(temperatureView(data, 1750, 2100, 2050, ahead).text).toMatch(/projected 20-year mean$/);
    expect(temperatureView(data, 1750, 2100, 2000, ahead).text).toMatch(/\(measured, HadCRUT5\)$/);
  });

  it('Given the paths, Then the scale holds every path’s range, and they are drawn under the records with the picked one’s range shaded (#2180)', () => {
    const picks = { picked: 'SSP1-2.6', compare: 'SSP3-7.0' } as const;
    const view = temperatureView(data, 1750, 2100, 2050, { series, picks });
    // The Very high path's 95th percentile is the top, whichever path is picked.
    expect(stripRange(view).high).toBeGreaterThan(5.5);
    expect(view.paths?.range).toHaveLength(85);
    const strip = createTemperatureStrip(vi.fn());
    strip.render(view);
    const drawn = [...strip.root.querySelectorAll('polygon, polyline')];
    expect(drawn.map((part) => part.getAttribute('class'))).toEqual([
      'temperature-range',
      'temperature-path is-other',
      'temperature-path is-other',
      'temperature-path is-other',
      'temperature-path is-compare',
      'temperature-path is-picked',
      'temperature-measured-range',
      'temperature-line is-lgmr',
      'temperature-line is-pages2k',
      'temperature-line is-hadcrut5',
    ]);
    expect(drawn[0]?.getAttribute('fill')).toBe(pathColour('SSP1-2.6'));
    expect(drawn[0]?.getAttribute('points')?.split(' ')).toHaveLength(170);
    expect(drawn[5]?.getAttribute('data-path')).toBe('SSP1-2.6');
    expect(drawn[5]?.getAttribute('stroke')).toBe(pathColour('SSP1-2.6'));
    // The scale's upper mark is the highest line, a path's.
    expect(strip.root.querySelector('.temperature-tick.is-high')?.textContent).toMatch(
      /^\+4\.\d °C$/,
    );
    // Another path picked draws them again; the same again does not.
    const same = strip.root.querySelector('polyline');
    strip.render({ ...view, year: 2060 });
    expect(strip.root.querySelector('polyline')).toBe(same);
    strip.render(
      temperatureView(data, 1750, 2100, 2050, {
        series,
        picks: { picked: 'SSP5-8.5', compare: null },
      }),
    );
    expect(strip.root.querySelector('.is-picked')?.getAttribute('data-path')).toBe('SSP5-8.5');
    expect(strip.root.querySelector('.is-compare')).toBeNull();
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
