import { expect, it } from 'vitest';
import { LAP_SECONDS, paceInWords, seam, yearsAt, yearsPerSecond } from './clusterClock';

it('passes more years a second the wider the view, within limits', () => {
  expect(yearsPerSecond(5)).toBe(200);
  expect(yearsPerSecond(0.1)).toBe(15);
  expect(yearsPerSecond(700)).toBe(1000);
});

it('goes as far before the measurement as after it, and is at it half way', () => {
  expect(yearsAt(0.5, 5)).toBe(0);
  expect(yearsAt(0, 5)).toBe(-yearsAt(1, 5));
  expect(yearsAt(1, 5) - yearsAt(0, 5)).toBe(LAP_SECONDS * 200);
});

it('never asks a fast star to go straight on for longer than it would take to leave', () => {
  // The paper: unheld, they would leave the centre in under 1,000 years.
  expect(yearsAt(1, 0.66)).toBeLessThan(250);
});

it('hides the jump back to the start of a lap', () => {
  expect(seam(0)).toBe(0);
  expect(seam(1)).toBe(0);
  expect(seam(0.5)).toBe(1);
  expect(seam(0.04)).toBeCloseTo(0.5, 5);
});

it('says the pace in round years', () => {
  expect(paceInWords(62)).toBe('1 second here is about 1,000 years');
  expect(paceInWords(5)).toBe('1 second here is about 200 years');
  expect(paceInWords(0.66)).toBe('1 second here is about 30 years');
});
