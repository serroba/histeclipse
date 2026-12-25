// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/atmosphere.json';
import pathwaysJson from '../../../public/data/ssp-pathways/index.json';
import type { Atmosphere } from '../../data/atmosphere';
import type { Pathways } from '../../data/emissions';
import { pathColour } from '../../data/warmingTypes';
import {
  co2PathText,
  co2Shown,
  co2StripPoints,
  co2View,
  createCo2Strip,
  type Co2StripView,
} from './co2Strip';
const pathways = pathwaysJson as unknown as Pathways;
const picks = { picked: 'SSP2-4.5', compare: null } as const;

const VIEW: Co2StripView = {
  series: [
    [1750, 278],
    [1900, 296],
    [1959, 316],
    [2025, 427],
  ],
  first: 1750,
  last: 2026,
  preindustrial: 278,
  measuredFrom: 1959,
  year: 2025,
  paths: null,
  text: 'CO₂: 427 ppm',
};

describe('carbon dioxide under the years’ slider (#1445)', () => {
  it('Given the years shown, Then the line spans them, highest where the most, the 1750 level at its foot', () => {
    const { points, level } = co2StripPoints(VIEW);
    expect(points[0]).toEqual([0, 100]);
    expect(points.at(-1)?.[0]).toBeCloseTo((275 / 276) * 1000);
    expect(points.at(-1)?.[1]).toBeCloseTo(0);
    expect(level).toBe(100);
    // A line wholly above 1750's level draws no dashed line.
    expect(
      co2StripPoints({
        ...VIEW,
        series: [
          [1960, 317],
          [2025, 427],
        ],
      }).level,
    ).toBeNull();
  });

  it('Given a view, Then the strip draws the line, the level and the join, and says the year’s level', () => {
    const why = document.createElement('button');
    const strip = createCo2Strip(vi.fn(), why);
    expect(strip.root.hidden).toBe(true);
    strip.render(VIEW);
    expect(strip.root.hidden).toBe(false);
    expect(strip.root.querySelector('polyline')?.getAttribute('points')?.split(' ')).toHaveLength(
      4,
    );
    expect(strip.root.querySelector('.co2-level')).not.toBeNull();
    const join = strip.root.querySelector<HTMLElement>('.co2-join');
    expect(join?.hidden).toBe(false);
    expect(Number.parseFloat(join?.style.left ?? '')).toBeCloseTo((209 / 276) * 100);
    expect(strip.root.querySelector('[data-testid="co2-label"]')?.textContent).toBe(VIEW.text);
    expect(strip.root.getAttribute('aria-label')).toContain('427 ppm');
    expect(strip.root.contains(why)).toBe(true);
    // The same years again keep the line; a window without the join hides its mark.
    strip.render({ ...VIEW, text: 'again' });
    expect(strip.root.querySelector('[data-testid="co2-label"]')?.textContent).toBe('again');
    strip.render({
      ...VIEW,
      first: 1000,
      last: 1900,
      series: [
        [1000, 280],
        [1900, 296],
      ],
    });
    expect(join?.hidden).toBe(true);
    strip.render({ ...VIEW, series: [[2025, 427]] });
    expect(strip.root.hidden).toBe(true);
    strip.render(null);
    expect(strip.root.hidden).toBe(true);
  });

  it('Given the real file, Then the industrial era’s view runs from the ice to the air', () => {
    const view = co2View(data as Atmosphere, 1750, 2026, 2026);
    expect(view.measuredFrom).toBe(1959);
    expect(view.preindustrial).toBe(278);
    expect(view.series[0]?.[0]).toBeGreaterThanOrEqual(1750);
    expect(view.series.at(-1)?.[0]).toBeGreaterThanOrEqual(2025);
    expect(view.text).toMatch(/^CO₂: 4\d\d ppm, Mauna Loa’s 20\d\d mean/);
  });

  it('Given the view, Then shown only with Air on, on the globe, in the years, once loaded', () => {
    const asked: string[] = [];
    let loaded: Atmosphere | null = null;
    const load = { want: () => asked.push('want'), value: () => loaded };
    const paths = { want: () => asked.push('paths'), value: (): Pathways | null => null };
    const state = {
      layers: new Set(['air'] as const),
      mode: 'globe' as const,
      ma: null,
      time: { date: { year: 2026 } },
      climate: { scenario: 'SSP2-4.5', compare: null },
    } as unknown as Parameters<typeof co2Shown>[0];
    // Years that stop before the paths begin ask for the record alone.
    const shown = { first: 1750, last: 2010 };
    expect(co2Shown({ ...state, layers: new Set() }, load, shown, paths)).toBeNull();
    expect(co2Shown({ ...state, ma: 66 }, load, shown, paths)).toBeNull();
    expect(co2Shown({ ...state, mode: 'sky' }, load, shown, paths)).toBeNull();
    expect(asked).toEqual([]);
    expect(co2Shown(state, load, shown, paths)).toBeNull();
    expect(asked).toEqual(['want']);
    loaded = data as Atmosphere;
    expect(co2Shown(state, load, shown, paths)?.first).toBe(1750);
    expect(asked).not.toContain('paths');
  });

  it('Given years that reach the paths, Then they are asked for, and join once loaded (#2180)', () => {
    const asked: string[] = [];
    const load = { want: vi.fn(), value: () => data as Atmosphere };
    let loaded: Pathways | null = null;
    const paths = { want: () => asked.push('paths'), value: () => loaded };
    const state = {
      layers: new Set(['air'] as const),
      mode: 'globe' as const,
      ma: null,
      time: { date: { year: 2070 } },
      climate: { scenario: 'SSP2-4.5', compare: 'SSP5-8.5' },
    } as unknown as Parameters<typeof co2Shown>[0];
    const shown = { first: 1750, last: 2100 };
    // Until the paths load the record stands alone, and says its own last year.
    const before = co2Shown(state, load, shown, paths);
    expect(asked).toEqual(['paths']);
    expect(before?.paths).toBeNull();
    expect(before?.text).toMatch(/^CO₂: \d+ ppm, Mauna Loa/);
    loaded = pathways;
    const view = co2Shown(state, load, shown, paths);
    expect(view?.paths?.lines.map(({ id, role }) => `${id} ${role}`).slice(-2)).toEqual([
      'SSP5-8.5 compare',
      'SSP2-4.5 picked',
    ]);
    expect(view?.text).toBe(
      'CO₂ in 2070 CE, Intermediate path: 564 ppm, 203% of 1750 · Very high path: 744 ppm, 268% · projected',
    );
  });

  it('Given a year past today, Then the caption names the path and says it is projected; up to today it is the record’s (#2180)', () => {
    const ahead = { pathways, picks };
    expect(co2PathText(ahead, 2050, 278)).toBe(
      'CO₂ in 2050 CE, Intermediate path: 507 ppm, 182% of 1750 · projected',
    );
    // Past the paths' last year, their last.
    expect(co2PathText(ahead, 2150, 278)).toMatch(/^CO₂ in 2100 CE, Intermediate path: /);
    expect(co2View(data as Atmosphere, 1750, 2100, 2050, ahead).text).toMatch(/projected$/);
    expect(co2View(data as Atmosphere, 1750, 2100, 2000, ahead).text).toMatch(/Mauna Loa’s 2000/);
    expect(co2View(data as Atmosphere, 1750, 2100, 2050).text).toMatch(/Mauna Loa/);
  });

  it('Given the paths, Then they are drawn under the record on one scale, the picked one marked, and the strip is taller (#2180)', () => {
    const view = co2View(data as Atmosphere, 1750, 2100, 2050, {
      pathways,
      picks: { picked: 'SSP1-2.6', compare: 'SSP3-7.0' },
    });
    const { points, paths } = co2StripPoints(view);
    // The highest path sets the top of the scale, so the record sits low under it.
    const highest = Math.min(...paths.flatMap(({ drawn }) => heights(drawn)));
    expect(highest).toBeCloseTo(0);
    expect(Math.min(...points.map(([, y]) => y))).toBeGreaterThan(70);
    const onYear = vi.fn();
    const strip = createCo2Strip(onYear);
    strip.render(view);
    const drawn = [...strip.root.querySelectorAll('polyline')];
    expect(drawn.map((line) => line.getAttribute('class'))).toEqual([
      'co2-path is-other',
      'co2-path is-other',
      'co2-path is-other',
      'co2-path is-compare',
      'co2-path is-picked',
      'co2-record',
    ]);
    expect(drawn[4]?.getAttribute('data-path')).toBe('SSP1-2.6');
    expect(drawn[4]?.getAttribute('stroke')).toBe(pathColour('SSP1-2.6'));
    expect(strip.root.querySelector('.co2-plot')?.classList.contains('has-paths')).toBe(true);
    // Another path picked draws them again; the same again does not.
    const same = strip.root.querySelector('polyline');
    strip.render({ ...view, year: 2060 });
    expect(strip.root.querySelector('polyline')).toBe(same);
    strip.render(
      co2View(data as Atmosphere, 1750, 2100, 2050, {
        pathways,
        picks: { picked: 'SSP5-8.5', compare: null },
      }),
    );
    expect(strip.root.querySelector('.is-picked')?.getAttribute('data-path')).toBe('SSP5-8.5');
    expect(strip.root.querySelector('.is-compare')).toBeNull();
    // Without the paths it is its own height again.
    strip.render(VIEW);
    expect(strip.root.querySelector('.co2-plot')?.classList.contains('has-paths')).toBe(false);
  });

  it('Given the strip dragged, Then the years go to the year under the pointer, and the year shown is marked (#2180)', () => {
    const onYear = vi.fn();
    const strip = createCo2Strip(onYear);
    const plot = strip.root.querySelector<HTMLElement>('.co2-plot');
    if (plot === null) throw new Error('no plot');
    plot.setPointerCapture = vi.fn();
    plot.hasPointerCapture = () => true;
    plot.getBoundingClientRect = () => ({ left: 0, width: 200 }) as DOMRect;
    // Before a view, a press says nothing.
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 50 }));
    expect(onYear).not.toHaveBeenCalled();
    strip.render({ ...VIEW, last: 2100, year: 2050 });
    const cursor = strip.root.querySelector<HTMLElement>('.co2-cursor');
    expect(Number.parseFloat(cursor?.style.left ?? '')).toBeCloseTo((300 / 350) * 100);
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100 }));
    plot.dispatchEvent(new PointerEvent('pointermove', { clientX: 200 }));
    expect(onYear.mock.calls).toEqual([[1925], [2100]]);
    // A year outside the years shown has no mark; a hidden strip hears no drag.
    strip.render({ ...VIEW, year: 1500 });
    expect(cursor?.hidden).toBe(true);
    strip.render(null);
    plot.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100 }));
    expect(onYear).toHaveBeenCalledTimes(2);
  });

  it('Given a flat line, one year wide, or no why, Then it still draws, and a view with no ice gas takes 1750’s 278 ppm', () => {
    const flat = co2StripPoints({
      ...VIEW,
      first: 2000,
      last: 2000,
      series: [
        [2000, 370],
        [2000, 370],
      ],
      preindustrial: 370,
    });
    expect(flat.points).toEqual([
      [0, 100],
      [0, 100],
    ]);
    expect(flat.level).toBe(100);
    const strip = createCo2Strip(vi.fn());
    strip.render({ ...VIEW, first: 2000, last: 2000 });
    expect(strip.root.querySelector('.co2-caption')?.children).toHaveLength(1);
    const airOnly = co2View({ ...(data as Atmosphere), gases: [] }, 1750, 2026, 2026);
    expect(airOnly.preindustrial).toBe(278);
  });
});

/** The heights of a drawn line's points, top of the box first. */
function heights(drawn: string): number[] {
  return drawn.split(' ').map((spot) => Number(spot.split(',')[1]));
}
