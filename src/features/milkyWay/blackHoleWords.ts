/**
 * A black hole's numbers in words, for its card.
 *
 * Pure: no DOM.
 */

import { LY_PER_KPC } from '../../astro/milkyWay';
import type { Measured } from '../../data/blackHoles';

/** Light-years, to the nearest 1 below 1,000, 10 below 10,000 and 100 above. */
export function ly(kpc: number): string {
  const all = kpc * LY_PER_KPC;
  const step = all < 1000 ? 1 : all < 10_000 ? 10 : 100;
  return (Math.round(all / step) * step).toLocaleString('en');
}

/** A measurement in words, each value written by `write`. */
export function measured({ best, low, high }: Measured, write: (value: number) => string): string {
  if (best !== undefined) {
    const range =
      low !== undefined && high !== undefined ? ` (${write(low)} to ${write(high)})` : '';
    return `about ${write(best)}${range}`;
  }
  if (low !== undefined && high !== undefined) return `${write(low)} to ${write(high)}`;
  return low !== undefined ? `at least ${write(low)}` : `at most ${write(high ?? 0)}`;
}

export function sentence(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}
