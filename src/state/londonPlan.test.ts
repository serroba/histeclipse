import { describe, expect, it } from 'vitest';

import { atStep, barYearOf, stepDue } from './londonPlan';
import { LONDON_YEARS } from './slices/climate';
import { defaultViewState, type ViewState } from './viewState';

const start: ViewState = {
  ...defaultViewState(new Date('2016-10-01T12:00:00Z')),
  layers: new Set(['futures']),
};

describe('London’s plan on the years’ bar (#2395, #2397)', () => {
  it('moves the bar to a step’s year, and leaves it at its end for the step past it', () => {
    expect(LONDON_YEARS.map((_, step) => barYearOf(step))).toEqual([
      2030, 2040, 2050, 2070, 2090, 2100,
    ]);
    const third = atStep(start, 2);
    expect(third.planStep).toBe(2);
    expect(third.time.date.year).toBe(2050);
    // The bar shows the years ahead, where a measured year had another window.
    expect(third.yearsWindow).toEqual({ first: 1750, last: 2100 });
    const last = atStep(third, 5);
    expect(last.planStep).toBe(5);
    expect(last.time.date.year).toBe(2100);
    expect(last.yearsWindow).toBe(third.yearsWindow);
  });

  it('reads a year of the bar as the last step due by it', () => {
    // Dragged from 2035 to 2045, the plan goes from its first step to its second.
    expect(stepDue(2035)).toBe(0);
    expect(stepDue(2045)).toBe(1);
    expect(stepDue(2069)).toBe(2);
    expect(stepDue(2070)).toBe(3);
    expect(stepDue(2099)).toBe(4);
    // Before any is due, the first is the one to come.
    expect(stepDue(2026)).toBe(0);
    expect(stepDue(1990)).toBe(0);
    // The bar's end stands for the step past it.
    expect(stepDue(2100)).toBe(5);
  });

  it('gives each step back from its own year on the bar', () => {
    expect(LONDON_YEARS.map((_, step) => stepDue(barYearOf(step)))).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
