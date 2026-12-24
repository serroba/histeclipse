import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import measured from '../../public/data/great-acceleration.json';
import data from '../../public/data/great-acceleration-paths.json';
import { CurvePathsSchema, PATH_CURVES } from './curvePaths';

const parsed = v.parse(CurvePathsSchema, data);
const fails = (changed: unknown): boolean => !v.safeParse(CurvePathsSchema, changed).success;
const [first, ...rest] = data.curves;
if (first === undefined) throw new Error('no curves');
const swap = (curve: object) => ({ ...data, curves: [curve, ...rest] });

describe('the Great Acceleration on each path to 2100 (#2184)', () => {
  it('carries on six measured curves, each in its own unit', () => {
    expect(parsed.curves.map(({ id }) => id)).toEqual([...PATH_CURVES]);
    for (const { id, unit } of parsed.curves)
      expect(unit, id).toBe(measured.curves.find((curve) => curve.id === id)?.unit);
    expect(fails({ ...data, curves: rest })).toBe(true);
  });

  it('meets the measured curve where the paths begin, within 4%', () => {
    for (const { id, lines } of parsed.curves) {
      const curve = measured.curves.find((each) => each.id === id);
      const at = curve?.values[2015 - curve.first] ?? Number.NaN;
      for (const line of lines)
        expect(Math.abs((line.values[0] ?? Number.NaN) / at - 1), id).toBeLessThan(0.04);
    }
  });

  it('has one line for the two paths of one society, and five for the air and the sea', () => {
    const lines = Object.fromEntries(parsed.curves.map(({ id, lines: all }) => [id, all.length]));
    expect(lines).toEqual({ population: 4, gdp: 4, urban: 4, ch4: 5, n2o: 5, acidification: 5 });
    const people = parsed.curves.find(({ id }) => id === 'population');
    expect(people?.lines[0]?.paths).toEqual(['SSP1-1.9', 'SSP1-2.6']);
  });

  it('never puts more people in cities than there are, on any path', () => {
    const [people, urban] = ['population', 'urban'].map((id) =>
      parsed.curves.find((curve) => curve.id === id),
    );
    urban?.lines.forEach((line, i) => {
      line.values.forEach((value, at) => {
        expect(value).toBeLessThan(people?.lines[i]?.values[at] ?? 0);
      });
    });
  });

  it('gives the sea its range, and says how every curve was worked out', () => {
    for (const curve of parsed.curves) {
      expect(curve.note.length, curve.id).toBeGreaterThan(40);
      expect(
        curve.lines.every((line) => (line.low !== undefined) === (curve.id === 'acidification')),
      ).toBe(true);
    }
  });

  it('refuses a line with a year missing, half a range, a value outside it or a path twice', () => {
    const [line, ...others] = first.lines;
    if (line === undefined) throw new Error('no lines');
    const lines = (changed: object) => swap({ ...first, lines: [changed, ...others] });
    expect(fails(lines({ ...line, values: line.values.slice(1) }))).toBe(true);
    expect(fails(lines({ ...line, low: line.values }))).toBe(true);
    const low = line.values.map((value) => value + 1);
    expect(fails(lines({ ...line, low, high: low }))).toBe(true);
    expect(fails(lines({ ...line, paths: ['SSP1-1.9', 'SSP2-4.5'] }))).toBe(true);
    expect(fails(swap(first))).toBe(false);
  });
});
