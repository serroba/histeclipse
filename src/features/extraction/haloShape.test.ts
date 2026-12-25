import { describe, expect, it } from 'vitest';

import { pathColour } from '../../data/warmingTypes';
import { fuelCurve } from './curve';
import { haloMarks } from './haloMarks';
import {
  angleOf,
  BASE,
  haloBands,
  haloFrame,
  haloLines,
  haloPaths,
  LEAST_REACH,
  LEAST_RECORD_REACH,
  MOST_REACH,
  pathLight,
  polar,
} from './haloShape';
import { haloProfile, reachToFit } from './haloFit';
import { testExtraction, testPaths } from './testExtraction';
const paths = testPaths();
/** Fossil CO₂ alone, and with the paths ahead. */
const record = fuelCurve(testExtraction(), []);
const whole = fuelCurve(testExtraction(), paths);
/** The record alone, on a wide and a tall screen, its most reaching `reach`. */
const wide = (reach: number) => haloFrame(record, false, reach);
const tall = (reach: number) => haloFrame(record, true, reach);
/** With the paths ahead: the circle runs to 1758, and 80 Mt reaches `reach`. */
const ahead = (reach: number) => haloFrame(whole, false, reach);

/** Whether two angles point the same way, however many turns apart. */
function sameWay(a: number, b: number): boolean {
  return Math.abs(Math.cos(a) - Math.cos(b)) < 1e-6 && Math.abs(Math.sin(a) - Math.sin(b)) < 1e-6;
}

/** A point's distance from the Earth's centre, and its angle, in the halo's plane. */
function radial(x = 0, y = 0): { radius: number; angle: number } {
  return { radius: Math.hypot(x, y), angle: Math.atan2(y, x) };
}

describe('the halo’s shape (#2076)', () => {
  it('runs anticlockwise round all but a sixth of the circle, ending where the screen is open', () => {
    expect(angleOf(wide(1), 1750)).toBeCloseTo(Math.PI / 2);
    expect(angleOf(wide(1), 1754) % (2 * Math.PI)).toBeCloseTo(Math.PI / 6);
    expect(angleOf(tall(1), 1754) % (2 * Math.PI)).toBeCloseTo((3 * Math.PI) / 2);
    expect(angleOf(tall(1), 1754) - angleOf(tall(1), 1750)).toBeCloseTo((5 * Math.PI) / 3);
    const [x, y, z] = polar(2, Math.PI / 2);
    expect([x, y, z].map((value) => Math.round(value * 1e9) / 1e9)).toEqual([0, 2, 0]);
  });

  it('reaches as far as the screen leaves room for, within its least and most', () => {
    const onWide = haloProfile(record, false);
    const onTall = haloProfile(record, true);
    expect(onWide.times).toBe(1);
    expect(reachToFit({ width: 1600, height: 900, perRadius: 150 }, onWide)).toBe(MOST_REACH);
    // Wide: the last year stands at 30° up to the right, clear of the scales' names:
    // (1211 / 2 - 190) / 290 / cos 30° - 1.12.
    expect(reachToFit({ width: 1211, height: 908, perRadius: 290 }, onWide)).toBeCloseTo(0.5345, 3);
    // Tall: it stands at the bottom, over the years bar: (812 / 2 - 226) / 100 - 1.12.
    expect(reachToFit({ width: 375, height: 812, perRadius: 100 }, onTall)).toBeCloseTo(0.68, 3);
    // Closer in, no less than the least.
    expect(reachToFit({ width: 375, height: 812, perRadius: 150 }, onTall)).toBe(LEAST_REACH);
    expect(reachToFit({ width: 375, height: 812, perRadius: 0 }, onTall)).toBe(MOST_REACH);
  });

  it('draws each year’s bands, coal nearest, up to the year shown and no further', () => {
    const none = haloBands(record, wide(1), 1750);
    expect(none.positions).toEqual([]);
    const all = haloBands(record, wide(1), 1754);
    // Four years, four fuels, two triangles each.
    expect(all.positions).toHaveLength(4 * 4 * 6 * 3);
    expect(all.colours).toHaveLength(all.positions.length);
    // The last year's outer edge: all its CO₂, the most of any year, reaches the whole way.
    const outer = all.positions.slice(-3 * 4, -3 * 3);
    expect(radial(outer[0], outer[1]).radius).toBeCloseTo(BASE + 1);
    // The first band starts on the circle, at 1750.
    const start = radial(all.positions[0], all.positions[1]);
    expect(start.radius).toBeCloseTo(BASE);
    expect(start.angle).toBeCloseTo(Math.PI / 2);
  });

  it('draws the circle, the way ahead, and the halfway line once that year has come', () => {
    const early = haloLines(record, wide(0.5), 1751);
    expect(early.circle).toHaveLength(5 * 3);
    expect(early.ahead).toHaveLength(4 * 3);
    expect(early.halfway).toEqual([]);
    const late = haloLines(record, wide(0.5), 1753);
    expect(late.halfway).toHaveLength(6);
    const across = radial(late.halfway[3], late.halfway[4]);
    expect(across.radius).toBeCloseTo(BASE + 0.52);
  });

  it('names the year’s CO₂ first, then the fuels thick enough, then halfway, then the years', () => {
    const marks = haloMarks(record, wide(0.9), 1754);
    expect(marks.map((mark) => mark.text)).toEqual([
      '1754: 0.0 Gt of CO₂ a year\n100% of all emitted to 1754',
      'Coal',
      'Half of it all since 1753',
      '1750',
    ]);
    expect(marks.map((mark) => mark.kind)).toEqual(['is-now', 'is-fuel', 'is-half', 'is-tick']);
    expect(haloMarks(record, tall(0.9), 1752).map((mark) => mark.kind)).toEqual([
      'is-now',
      'is-fuel',
      'is-tick',
    ]);
  });
});

describe('the halo carried on along the paths ahead (#2178)', () => {
  it('holds the years to the paths’ end round the circle, on one scale for record and paths', () => {
    const frame = ahead(1);
    expect([frame.first, frame.last]).toEqual([1750, 1758]);
    // 80 Mt, the most on any path, reaches the whole way; the record's 40 Mt half of it.
    expect(frame.scale).toBeCloseTo(1 / 80);
    expect(frame.recordReach).toBeCloseTo(0.5);
    // The record's last year is no longer at the end of the turn: the paths take the rest.
    expect(angleOf(frame, 1758) % (2 * Math.PI)).toBeCloseTo(Math.PI / 6);
    expect(angleOf(frame, 1754)).toBeCloseTo(Math.PI / 2 + (5 * Math.PI) / 6);
    // The record's bands and its way ahead stop at its own last year, on that scale.
    const bands = haloBands(record, frame, 1754);
    const outer = bands.positions.slice(-3 * 4, -3 * 3);
    expect(radial(outer[0], outer[1]).radius).toBeCloseTo(BASE + 0.5);
    const lines = haloLines(record, frame, 1750);
    expect(lines.circle).toHaveLength(9 * 3);
    expect(lines.ahead).toHaveLength(5 * 3);
  });

  it('draws each path as dashes in its colour, a path below zero inside the circle', () => {
    const lines = haloPaths(paths, ahead(1));
    // Five years' steps a path, three of every five drawn: two triangles each.
    expect(lines.positions).toHaveLength(2 * 3 * 6 * 3);
    expect(lines.colours).toHaveLength(lines.positions.length);
    expect(lines.colours.slice(0, 3)).toEqual([...pathLight('SSP1-1.9')]);
    expect(lines.colours.slice(-3)).toEqual([...pathLight('SSP5-8.5')]);
    // Each path's first dash starts where 20 Mt stands in 1753, half its width to each side.
    for (const start of [0, lines.positions.length / 2]) {
      const [x0 = 0, y0 = 0] = lines.positions.slice(start, start + 2);
      const [x1 = 0, y1 = 0] = lines.positions.slice(start + 15, start + 17);
      const middle = radial((x0 + x1) / 2, (y0 + y1) / 2);
      expect(middle.radius).toBeCloseTo(BASE + 20 / 80);
      expect(Math.hypot(x1 - x0, y1 - y0)).toBeCloseTo(0.012);
    }
    // Nothing reaches inside the circle but the path that goes below zero.
    const radii = (positions: readonly number[]) =>
      Array.from({ length: positions.length / 3 }, (_, i) =>
        Math.hypot(positions[i * 3] ?? 0, positions[i * 3 + 1] ?? 0),
      );
    const half = lines.positions.length / 2;
    expect(Math.min(...radii(lines.positions.slice(half)))).toBeGreaterThan(BASE);
    expect(haloPaths([], ahead(1)).positions).toEqual([]);
    const below = haloPaths(
      [
        {
          ...paths[0],
          id: 'SSP1-1.9',
          name: 'Very low',
          first: 1753,
          values: [-40, -40],
          belowZeroBy: 1753,
        },
      ],
      ahead(1),
    );
    expect(Math.max(...radii(below.positions))).toBeLessThan(BASE - 0.4);
  });

  it('names each path at its end in its colour, the highest first, and the years to the end', () => {
    const marks = haloMarks(whole, ahead(0.8), 1754);
    expect(marks.map((mark) => mark.text)).toEqual([
      '1754: 0.0 Gt of CO₂ a year\n100% of all emitted to 1754',
      'Coal',
      'Half of it all since 1753',
      'Very high',
      'Very low',
      '1750',
    ]);
    const [, , , high, low] = marks;
    expect(high).toMatchObject({ kind: 'is-path', colour: pathColour('SSP5-8.5'), shifts: true });
    expect(low).toMatchObject({ kind: 'is-path', colour: pathColour('SSP1-1.9'), shifts: true });
    // The highest ends 80 Mt out, the whole reach; the lowest 20 Mt inside the circle.
    expect(radial(high?.at[0], high?.at[1]).radius).toBeCloseTo(BASE + 0.8);
    expect(radial(low?.at[0], low?.at[1]).radius).toBeCloseTo(BASE - 0.2);
    expect(radial(high?.at[0], high?.at[1]).angle).toBeCloseTo(Math.PI / 6);
  });

  it('past today, follows the path picked to the year: bright and wider that far, the rest fainter (#2189)', () => {
    const plain = haloPaths(paths, ahead(1));
    const followed = haloPaths(paths, ahead(1), { year: 1755, picked: 'SSP5-8.5' });
    // The same dashes, where they were: only their width and colour say which is followed.
    expect(followed.positions).toHaveLength(plain.positions.length);
    const half = followed.positions.length / 2;
    const width = (positions: readonly number[], start: number) => {
      const [x0 = 0, y0 = 0] = positions.slice(start, start + 2);
      const [x1 = 0, y1 = 0] = positions.slice(start + 15, start + 17);
      return Math.hypot(x1 - x0, y1 - y0);
    };
    // The path picked, 1753 to 1755: its first two dashes wider, at full colour.
    expect(width(followed.positions, half)).toBeCloseTo(0.012 * 2.5);
    expect(width(followed.positions, half + 18)).toBeCloseTo(0.012 * 2.5);
    expect(followed.colours.slice(half, half + 3)).toEqual([...pathLight('SSP5-8.5')]);
    // After the year followed it is a path like the others: as wide as before, and fainter.
    expect(width(followed.positions, half + 36)).toBeCloseTo(0.012);
    expect(followed.colours.slice(-3)).toEqual(pathLight('SSP5-8.5').map((part) => part * 0.5));
    // The other path stays whole, fainter.
    expect(width(followed.positions, 0)).toBeCloseTo(0.012);
    expect(followed.colours.slice(0, 3)).toEqual(pathLight('SSP1-1.9').map((part) => part * 0.5));
    // A year past the path's end follows it whole; one before its start, none of it.
    const toEnd = haloPaths(paths, ahead(1), { year: 2100, picked: 'SSP5-8.5' });
    expect(width(toEnd.positions, half + 36)).toBeCloseTo(0.012 * 2.5);
    const none = haloPaths(paths, ahead(1), { year: 1700, picked: 'SSP5-8.5' });
    expect(width(none.positions, half)).toBeCloseTo(0.012);
    // A path that is not among them: nothing is followed, and nothing fades.
    expect(haloPaths(paths, ahead(1), { year: 1755, picked: 'SSP2-4.5' })).toEqual(plain);
  });

  it('past today, names the year’s CO₂ on the path picked, at that path’s place in the year (#2189)', () => {
    const frame = ahead(0.8);
    const marks = haloMarks(whole, frame, 1754, { year: 1756, picked: 'SSP1-1.9' });
    const [now] = marks;
    expect(now).toMatchObject({
      text: '1756 · Very low path\n0.0 Gt of CO₂ a year\na scenario, not a forecast',
      kind: 'is-now is-ahead',
      colour: pathColour('SSP1-1.9'),
    });
    // 0 Mt in 1756 stands on the circle, a little clear of it, at that year's angle.
    expect(radial(now?.at[0], now?.at[1]).radius).toBeCloseTo(BASE + 0.05);
    expect(sameWay(radial(now?.at[0], now?.at[1]).angle, angleOf(frame, 1756))).toBe(true);
    // The record's own figure gives way: one figure for the year, with its path's name.
    expect(marks.filter((mark) => mark.kind.startsWith('is-now'))).toHaveLength(1);
    expect(marks.map((mark) => mark.text)).not.toContain(
      '1754: 0.0 Gt of CO₂ a year\n100% of all emitted to 1754',
    );
    // Below zero it stands inside the circle.
    const [below] = haloMarks(whole, frame, 1754, { year: 1758, picked: 'SSP1-1.9' });
    expect(radial(below?.at[0], below?.at[1]).radius).toBeCloseTo(BASE - 0.2 + 0.05);
  });

  it('marks the last year a little past the paths’ ends, free to shift clear of their names', () => {
    const late = {
      ...testExtraction(),
      first: 2046,
      last: 2050,
    };
    const to2100 = paths.map((path) => ({
      ...path,
      first: 2049,
      values: Array.from({ length: 52 }, () => 30),
    }));
    const long = fuelCurve(late, to2100);
    const frame = haloFrame(long, false, 0.5);
    const ticks = haloMarks(long, frame, 2050).filter((mark) => mark.kind === 'is-tick');
    expect(ticks.map((mark) => mark.text)).toEqual(['2050', '2100']);
    const [mid, end] = ticks;
    expect(mid?.shifts).toBeUndefined();
    expect(sameWay(radial(mid?.at[0], mid?.at[1]).angle, angleOf(frame, 2050))).toBe(true);
    expect(end?.shifts).toBe(true);
    expect(sameWay(radial(end?.at[0], end?.at[1]).angle, angleOf(frame, 2108))).toBe(true);
    // With no paths the last year is a tick like any other.
    const alone = haloMarks(fuelCurve({ ...late, last: 2100, first: 2096 }, []), wide(0.5), 2100);
    expect(alone.at(-1)?.shifts).toBeUndefined();
  });

  it('fits the paths on the screen too: every year’s most, where it stands', () => {
    const profile = haloProfile(whole, false);
    // The record's most is half of the most of all.
    expect(profile.times).toBeCloseTo(2);
    // A year that reaches under a twentieth of the most does not decide the fit: none here does.
    expect(profile.points).toHaveLength(9);
    expect(profile.points.at(-1)?.[1]).toBeCloseTo(1);
    // Room to spare: the record's most reaches its own most, the paths twice as far.
    expect(reachToFit({ width: 4000, height: 3000, perRadius: 100 }, profile)).toBeCloseTo(
      2 * MOST_REACH,
    );
    // Tight: 1755, with 50 of the 80 Mt, stands 82.5° down and meets the bottom of the screen
    // first, before the end does the scales' names.
    const fits = reachToFit({ width: 1280, height: 800, perRadius: 250 }, profile);
    const room = (800 / 2 - 24) / 250 / Math.sin((11 * Math.PI) / 24);
    expect(fits).toBeCloseTo((room - BASE) / (50 / 80), 3);
    // Narrower, the end meets the scales' names first: 30° up to the right.
    const narrow = reachToFit({ width: 900, height: 800, perRadius: 250 }, profile);
    // No room: the record's own most still reaches its least, so the paths reach twice that.
    expect(narrow).toBeCloseTo(2 * LEAST_RECORD_REACH);
    // A tall screen keeps the paths whole over the years bar instead.
    expect(reachToFit({ width: 375, height: 812, perRadius: 150 }, haloProfile(whole, true))).toBe(
      LEAST_REACH,
    );
    const wider = reachToFit({ width: 1400, height: 1300, perRadius: 250 }, profile);
    expect(wider).toBeCloseTo((1400 / 2 - 190) / 250 / Math.cos(Math.PI / 6) - BASE, 3);
    // A small year drops out of the profile.
    const small = haloProfile(
      fuelCurve(
        { ...testExtraction(), world: { ...testExtraction().world, coal: [1, 10, 20, 12, 16] } },
        paths,
      ),
      false,
    );
    expect(small.points).toHaveLength(8);
  });
});
