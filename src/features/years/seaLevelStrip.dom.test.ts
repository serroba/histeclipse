// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import commonJson from '../../../public/data/sealevel-2000y/index.json';
import modernJson from '../../../public/data/sealevel-modern/index.json';
import pathsJson from '../../../public/data/sealevel-projections/index.json';
import { seaPaths, seaRecords } from '../../data/seaLevelYears';
import type { Layer, ViewState } from '../../state/viewState';
import {
  cmText,
  createSeaLevelStrip,
  seaLevelPathText,
  seaLevelRange,
  seaLevelShown,
  seaLevelText,
  seaLevelView,
} from './seaLevelStrip';

const records = seaRecords(
  commonJson as unknown as Parameters<typeof seaRecords>[0],
  modernJson as unknown as Parameters<typeof seaRecords>[1],
);
const paths = seaPaths(pathsJson as unknown as Parameters<typeof seaPaths>[0]);
const picks = { picked: 'SSP2-4.5', compare: null } as const;

describe('sea level under the years’ slider (#528)', () => {
  it('Given a year, Then the caption says its level, its range and the record that says it', () => {
    expect(seaLevelText(records, 1900)).toBe(
      'Sea level in 1900 CE: −16 cm against 1995–2014 (tide gauges, IPCC AR6, ±3)',
    );
    expect(seaLevelText(records, 1410)).toMatch(/\(Kopp \d{4}, ±\d/);
    expect(seaLevelText(records, 2010)).toContain('(satellites, NOAA)');
    // Past the last full year measured, that year's; before the records, where to look.
    expect(seaLevelText(records, 2026)).toContain('Sea level in 2024 CE: +');
    expect(seaLevelText(records, -3000)).toContain('start in 1000 BCE');
    expect(cmText(0.2)).toBe('0 cm');
  });

  it('Given a year past today, Then each path spoken of is named, with its likely range, as projected', () => {
    expect(seaLevelPathText({ paths, picks }, 2100)).toMatch(
      /^Sea level in 2100 CE, .+ path: \+56 cm \(likely 4[34]–76\) · projected$/,
    );
    const both = seaLevelPathText({ paths, picks: { ...picks, compare: 'SSP5-8.5' } }, 2100);
    expect(both?.match(/ path: /g)).toHaveLength(2);
    expect(both?.match(/likely/g)).toHaveLength(1);
    expect(seaLevelPathText({ paths: new Map(), picks }, 2100)).toBeNull();
  });

  it('Given the years shown, Then only the records in them are drawn, and the scale holds every path', () => {
    const old = seaLevelView(records, -1000, 1500, 1000);
    expect(old.lines.map(({ id }) => id)).toEqual(['kopp2016']);
    expect(seaLevelView(records, -9000, -5000, -6000).lines).toEqual([]);
    expect(seaLevelView(records, 2050, 2100, 2060).lines).toEqual([]);
    const [low, high] = (['SSP1-1.9', 'SSP5-8.5'] as const).map((picked) =>
      seaLevelRange(
        seaLevelView(records, 1900, 2100, 2050, { paths, picks: { picked, compare: null } }),
      ),
    );
    expect(high?.low).toBeCloseTo(low?.low ?? 0);
  });

  it('Given a view, Then the strip draws each record, its range and the five paths, and hides without one', () => {
    const strip = createSeaLevelStrip(vi.fn(), document.createElement('button'));
    const view = seaLevelView(records, 1750, 2100, 2050, { paths, picks });
    strip.render(view);
    expect(strip.root.hidden).toBe(false);
    expect(strip.root.querySelectorAll('.sea-level-line')).toHaveLength(4);
    expect(strip.root.querySelectorAll('.sea-level-path')).toHaveLength(5);
    // The three records that give a range, and the path picked.
    expect(strip.root.querySelectorAll('.sea-level-range')).toHaveLength(4);
    expect(strip.root.getAttribute('aria-label')).toContain('projected');
    const line = strip.root.querySelector('.sea-level-line');
    strip.render({ ...view, year: 1700 });
    expect(strip.root.querySelector<HTMLElement>('.sea-level-cursor')?.hidden).toBe(true);
    expect(strip.root.querySelector('.sea-level-line')).toBe(line);
    strip.render(null);
    expect(strip.root.hidden).toBe(true);
    strip.render(seaLevelView(records, -9000, -5000, -6000));
    expect(strip.root.hidden).toBe(true);
  });

  it('Given Sea level on over the years, Then its records are asked for, and the paths only where reached', () => {
    const state = {
      layers: new Set<Layer>(['sealevel']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 1900 } },
      climate: { scenario: 'SSP2-4.5', compare: null },
    } as unknown as ViewState;
    const measured = { want: vi.fn(), value: () => records };
    const ahead = { want: vi.fn(), value: () => paths };
    const past = { first: 1750, last: 2010 };
    expect(seaLevelShown({ ...state, layers: new Set() }, measured, past, ahead)).toBeNull();
    expect(seaLevelShown({ ...state, ma: 20 }, measured, past, ahead)).toBeNull();
    expect(measured.want).not.toHaveBeenCalled();
    expect(seaLevelShown(state, measured, past, ahead)?.paths).toBeNull();
    expect(ahead.want).not.toHaveBeenCalled();
    const on = seaLevelShown(state, measured, { first: 1750, last: 2100 }, ahead);
    expect(on?.paths?.lines).toHaveLength(5);
    expect(seaLevelShown(state, { want: vi.fn(), value: () => null }, past, ahead)).toBeNull();
  });
});
