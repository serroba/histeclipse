/**
 * London's plan on the years' bar (#2395, #2397): how the bar's year and the step followed go
 * together. A step puts the bar at its year; a year of the bar stands for the last step due by
 * it. The plan's last step is past the bar's end, which stands for it.
 */

import { LAST_YEAR } from '../time/present';
import { LONDON_YEARS } from './slices/climate';
import type { ViewState } from './viewState';
import { atYearAhead } from './yearsAhead';

/** The year the bar stands at for a step: its own, or the bar's last for one past its end. */
export function barYearOf(step: number): number {
  return Math.min(LONDON_YEARS[step] ?? LAST_YEAR, LAST_YEAR);
}

/**
 * The step a year of the bar stands for: the last one due by it, and the first while none is.
 * At the bar's end it is the step past it, so each step's own year on the bar gives it back.
 */
export function stepDue(year: number): number {
  if (year >= LAST_YEAR) return LONDON_YEARS.length - 1;
  return Math.max(
    0,
    LONDON_YEARS.findLastIndex((due) => due <= year),
  );
}

/** The view at a step of the plan. */
export function atStep(state: ViewState, step: number): ViewState {
  return { ...atYearAhead(state, barYearOf(step)), planStep: step };
}
