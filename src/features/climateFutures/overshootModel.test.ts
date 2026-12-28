import { expect, it } from 'vitest';
import file from '../../../public/data/overshoot.json';
import * as v from 'valibot';
import { OvershootSchema } from '../../data/overshoot';
import { DEGREES, METRES, height, overshootView } from './overshootModel';

const data = v.parse(OvershootSchema, file);
const at = (year: number) => overshootView(data, year);
const years = data.paths.far.co2.map((_, i) => data.first + i * data.step);

it('says when the paths part, and that the sea stays higher once they are equally warm', () => {
  expect(at(2010).said).toBe('2010: the two paths have barely parted.');
  expect(at(2030).said).toContain('The sea has yet to tell them apart.');
  expect(at(2060).said).toBe(
    '2060: the path that goes too far is 2.5 °C warmer than 1850–1900, the other 1.8 °C. The sea is 6 cm higher on it.',
  );
  expect(at(2150).said).toBe(
    '2150: both paths are 1.5 °C warmer than 1850–1900. The sea is still 16 cm higher on the one that went too far.',
  );
  expect(at(2300).said).toContain('The sea is still 17 cm higher');
});

it('never calls readings equal that differ as shown, nor unequal that do not', () => {
  for (const year of years) {
    const { said, sides } = at(year);
    if (said.includes('both paths are')) expect(sides[0]?.warming).toBe(sides[1]?.warming);
    if (said.includes('the other')) expect(sides[0]?.warming).not.toBe(sides[1]?.warming);
  }
});

it('marks the warmest a path has been only once it cools', () => {
  expect(at(2050).sides[0]?.peak).toBeNull();
  const [far, lower] = at(2150).sides;
  expect(far?.peak).toBeCloseTo(2.48 / 3);
  expect(far?.mercury).toBeLessThan(far?.peak ?? 0);
  expect(lower?.peak).toBeCloseTo(1.84 / 3);
});

it('keeps to the file’s years, whatever is asked', () => {
  expect(at(1900).year).toBe(2010);
  expect(at(2152).year).toBe(2150);
  expect(at(9999).year).toBe(2300);
});

it('gives the range beside the middle, and what has come back', () => {
  const { sides, back, note } = at(2300);
  expect(sides[0]?.sea).toBe('sea up 1.4 m');
  expect(sides[0]?.ranges).toEqual(['0.8 to 2.5 °C', '56 cm to 11 m']);
  expect(back.map(({ what }) => what)).toEqual([
    '398 against 396 ppm: much the same on both',
    'much the same on both',
    '17 cm higher on the first; 8 to 39 cm from model to model',
  ]);
  expect(note).toContain('middle 90%');
  expect(note).toContain('lowest 17th percentile to their highest 83rd percentile');
  expect(note).not.toContain('likely');
  expect(note).toContain('in 2300 by 8 to 39 cm, or by 3 to 29 cm');
  expect(at(2060).back[0]?.what).toBe('571 against 474 ppm');
  expect(at(2060).back[1]?.what).toBe('2.5 against 1.8 °C');
  expect(at(2010).back[2]?.what).toBe('much the same on both');
});

it('rounds a height by its size and keeps every level on its scale', () => {
  expect([0.004, 0.16, 0.996, 1.36, 10.85].map(height)).toEqual([
    '0 cm',
    '16 cm',
    '1.0 m',
    '1.4 m',
    '11 m',
  ]);
  const heights = [...DEGREES, ...METRES].map((tick) => tick.at);
  for (const year of years)
    heights.push(...at(year).sides.flatMap(({ mercury, water }) => [mercury, water]));
  for (const each of heights) {
    expect(each).toBeGreaterThanOrEqual(0);
    expect(each).toBeLessThanOrEqual(1);
  }
});
