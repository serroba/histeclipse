import { describe, expect, it } from 'vitest';

import record from '../../../public/data/great-acceleration.json';
import ahead from '../../../public/data/great-acceleration-paths.json';
import { HALO_CURVES } from '../../data/haloCurves';
import type { HaloCurve } from './curve';
import {
  greatCurve,
  greatSaid,
  shortValue,
  standsWords,
  type GreatCurve,
  type GreatId,
} from './greatCurve';
import { loadGreats } from './greats';
import { haloMarks } from './haloMarks';
import { angleOf, BASE, haloBands, haloFrame, haloLines, haloPaths, polar } from './haloShape';

const greats = await loadGreats('/', (url) =>
  Promise.resolve(new Response(JSON.stringify(url.includes('paths') ? ahead : record))),
);

function great(id: GreatId): GreatCurve {
  const found = greats.get(id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
}

const people = great('population');
const curve = (id: GreatId, picked: 'SSP2-4.5' | null = null) => greatCurve(id, great(id), picked);
/** How far out a mark stands. */
const out = (at: readonly number[] = []) => Math.hypot(at[0] ?? 0, at[1] ?? 0);

describe('six more curves for the halo (#2184)', () => {
  it('loads each one’s record with its paths: every curve the halo names but those of files of their own', () => {
    expect([...greats.keys()].sort()).toEqual(
      HALO_CURVES.filter((id) => !['co2', 'taken', 'made', 'forcing'].includes(id)).sort(),
    );
  });

  it('says each one’s value in its own words, from the record and past today from the path', () => {
    const year = { year: 2050, picked: 'SSP2-4.5' as const };
    const said = (id: GreatId) => [
      shortValue(id, great(id), 1990, null),
      shortValue(id, great(id), 2050, year),
    ];
    expect(said('population')).toEqual(['5.3 billion', '9.4 billion']);
    expect(said('urban')[1]).toBe('5.8 billion');
    expect(said('gdp')[1]).toBe('$308 trillion');
    expect(said('ch4')[1]).toBe('2,020 ppb');
    expect(said('n2o')[1]).toBe('356 ppb');
    expect(said('acidification')[1]).toBe('+63%');
    // Small and large ends of the scales.
    expect(shortValue('population', people, 1750, null)).toBe('755 million');
    expect(shortValue('gdp', great('gdp'), 1820, null)).toBe('$1.2 trillion');
    expect(shortValue('gdp', great('gdp'), 2099, { year: 2099, picked: 'SSP5-8.5' })).toMatch(
      /^\$1\.\d\d quadrillion$/,
    );
    // Nothing is said of GDP before its record starts; every record is held at its last year.
    expect(shortValue('gdp', great('gdp'), 1800, null)).toBeNull();
    expect(shortValue('population', people, 2026, null)).toBe('8.2 billion');
  });

  it('starts a curve that counts things from zero, and shows the others’ rise since 1750', () => {
    expect(curve('population').totals[0]).toBeCloseTo(754.8, 0);
    for (const id of ['ch4', 'n2o', 'acidification'] as const) {
      const { totals, paths, first } = curve(id);
      expect([id, first, totals[0]]).toEqual([id, 1750, 0]);
      // Paths and record count from the same line: they meet, near enough, in 2015.
      const in2015 = totals[2015 - 1750] ?? 0;
      for (const path of paths) expect(path.values[0]).toBeCloseTo(in2015, id === 'ch4' ? -2 : 0);
    }
  });

  it('has a path for each society: two that share one share a line, in the picked one’s colour', () => {
    const lines = (picked: 'SSP1-1.9' | 'SSP1-2.6' | null) =>
      greatCurve('population', people, picked).paths.map(({ id, name }) => [id, name]);
    expect(lines(null)).toEqual([
      ['SSP1-2.6', 'Very low and Low'],
      ['SSP2-4.5', 'Intermediate'],
      ['SSP3-7.0', 'High'],
      ['SSP5-8.5', 'Very high'],
    ]);
    expect(lines('SSP1-1.9')[0]).toEqual(['SSP1-1.9', 'Very low and Low']);
    expect(curve('ch4').paths).toHaveLength(5);
    // The one followed is named alone: it is that path's figure.
    const picked = greatCurve('population', people, 'SSP1-1.9');
    const [now] = haloMarks(picked, haloFrame(picked, false, 0.6), 2050, {
      year: 2050,
      picked: 'SSP1-1.9',
    });
    expect(now?.text).toMatch(/^2050 · Very low path\n\d\.\d billion people\na scenario, not/);
  });

  it('draws one band on the circle all curves share, from the record’s first year', () => {
    const gdp = curve('gdp');
    const frame = haloFrame(gdp, false, 0.6);
    expect([frame.first, frame.last]).toEqual([1750, 2100]);
    expect(haloBands(gdp, frame, 1800).positions).toEqual([]);
    // One band, two triangles a year.
    expect(haloBands(gdp, frame, 1830).positions).toHaveLength(10 * 6 * 3);
    expect(haloLines(gdp, frame, 2025).halfway).toEqual([]);
    const [now, ...rest] = haloMarks(gdp, frame, 1800);
    expect(now?.text).toBe('World GDP: known from 1820');
    expect(rest.map((mark) => mark.kind)).not.toContain('is-fuel');
    // Brighter the higher it stands.
    const { colours } = haloBands(gdp, frame, 2025);
    const outer = (from: number) => colours[from + 2 * 3] ?? 0;
    expect(outer(colours.length - 18)).toBeGreaterThan(outer(0));
  });

  it('names paths that end close together in one column clear of them all, on a wide screen', () => {
    const co2e = curve('n2o');
    const names = (tall: boolean) =>
      haloMarks(co2e, haloFrame(co2e, tall, 0.6), 2025).filter((mark) => mark.kind === 'is-path');
    const wide = names(false).map(({ at }) => out(at));
    expect(new Set(wide).size).toBe(1);
    // Right of every line it stands beside.
    const wideFrame = haloFrame(co2e, false, 0.6);
    const left = names(false)[0]?.at[0] ?? 0;
    for (const path of co2e.paths)
      for (const year of [2075, 2090, 2099]) {
        const value = path.values[year - path.first] ?? 0;
        const [x] = polar(BASE + value * wideFrame.scale, angleOf(wideFrame, year));
        expect(x).toBeLessThanOrEqual(left);
      }
    const onPhone = names(true).map(({ at }) => out(at));
    expect(Math.max(...onPhone) - Math.min(...onPhone)).toBeGreaterThan(0.05);
    // The highest is first, and the figure past today stands within the circle.
    expect(names(false)[0]?.text).toBe('High');
    const follows = { year: 2090, picked: 'SSP2-4.5' as const };
    const followed = curve('n2o', 'SSP2-4.5');
    const frame = haloFrame(followed, false, 0.6);
    const [now] = haloMarks(followed, frame, 2090, follows);
    expect(out(now?.at)).toBeLessThan(BASE);
    expect(now?.kind).toContain('is-within');
  });

  it('draws the path followed last, over those it runs close to', () => {
    const { paths } = curve('population', 'SSP2-4.5');
    const frame = haloFrame(curve('population'), false, 0.6);
    const last = (picked: 'SSP2-4.5' | null) =>
      haloPaths(paths, frame, picked && { year: 2100, picked }).colours.slice(-3);
    expect(last('SSP2-4.5')).not.toEqual(last(null));
  });

  it('says the halo in words: the year’s value, and where each path ends', () => {
    const words = (c: HaloCurve, year: number) => greatSaid(c, year, null);
    expect(words(curve('population'), 1990)).toMatch(
      /^The halo carries People\. 1990: 5\.3 billion people\. From 2015 to 2100 it follows paths, not forecasts, which end at: .* on the Very low and Low paths; .* on the Very high path\.$/,
    );
    expect(greatSaid(curve('ch4', 'SSP2-4.5'), 2050, { year: 2050, picked: 'SSP2-4.5' })).toContain(
      '2050 · Intermediate path, 2,020 ppb of methane, a scenario, not a forecast.',
    );
  });

  it('says where the record stands outside its paths, and that it is among them elsewhere', () => {
    expect(standsWords('n2o', great('n2o'))).toMatch(/339 ppb, was a little above every path/);
    expect(standsWords('gdp', great('gdp'))).toMatch(/\$142 trillion, was below every path/);
    for (const id of ['population', 'urban', 'ch4', 'acidification'] as const)
      expect(standsWords(id, great(id))).toContain('stood among the paths');
  });
});
