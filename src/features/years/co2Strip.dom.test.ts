// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import data from '../../../public/data/atmosphere.json';
import type { Atmosphere } from '../../data/atmosphere';
import { co2Shown, co2StripPoints, co2View, createCo2Strip, type Co2StripView } from './co2Strip';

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
    const strip = createCo2Strip(why);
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
    const state = {
      layers: new Set(['air'] as const),
      mode: 'globe' as const,
      ma: null,
      time: { date: { year: 2026 } },
    } as unknown as Parameters<typeof co2Shown>[0];
    const shown = { first: 1750, last: 2026 };
    expect(co2Shown({ ...state, layers: new Set() }, load, shown)).toBeNull();
    expect(co2Shown({ ...state, ma: 66 }, load, shown)).toBeNull();
    expect(co2Shown({ ...state, mode: 'sky' }, load, shown)).toBeNull();
    expect(asked).toEqual([]);
    expect(co2Shown(state, load, shown)).toBeNull();
    expect(asked).toEqual(['want']);
    loaded = data as Atmosphere;
    expect(co2Shown(state, load, shown)?.first).toBe(1750);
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
    const strip = createCo2Strip();
    strip.render({ ...VIEW, first: 2000, last: 2000 });
    expect(strip.root.querySelector('.co2-caption')?.children).toHaveLength(1);
    const airOnly = co2View({ ...(data as Atmosphere), gases: [] }, 1750, 2026, 2026);
    expect(airOnly.preindustrial).toBe(278);
  });
});
