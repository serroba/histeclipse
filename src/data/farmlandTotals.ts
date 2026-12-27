/**
 * The world's farmland in a year (#503): which of the record's steps stands for it, and its totals
 * in words.
 *
 * Pure.
 */

import { astronomicalYear, formatYear } from '../time/year';
import type { Farmland } from './farmland';

/** Where the last of `years` not after `year` stands among them; null before the first. */
export function stepAt(years: readonly number[], year: number): number | null {
  const after = years.findIndex((each) => each > year);
  const at = (after === -1 ? years.length : after) - 1;
  return at < 0 ? null : at;
}

/** A year with its era, which matters over so many. */
export const called = (year: number): string => formatYear(astronomicalYear(year));

export interface Totals {
  readonly year: number;
  readonly cropland: number;
  readonly grazing: number;
}

/** The world's totals for the year shown: those of the last step not after it. */
export function totalsAt(
  { years, cropland, grazing }: Pick<Farmland, 'years' | 'cropland' | 'grazing'>,
  year: number,
): Totals | null {
  const at = stepAt(years, year);
  if (at === null) return null;
  return { year: years[at] ?? year, cropland: cropland[at] ?? 0, grazing: grazing[at] ?? 0 };
}

/** Millions of square kilometres in words. */
export function area(millions: number): string {
  if (millions === 0) return 'none';
  if (millions < 0.01) return 'under 10,000 km²';
  if (millions < 1) return `${(Math.round(millions * 100) * 10_000).toLocaleString('en-GB')} km²`;
  return `${millions.toFixed(1)} million km²`;
}
