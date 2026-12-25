/**
 * What the lights draw at a year (#2076): each country's glow, as wide as the square root of its
 * CO₂ that year against the brightest any country reached, tinted by its main fuel and dimmer
 * while small; each mine's glint once it has reported, as wide as the cube root of its output.
 * Sizes are in Earth radii.
 *
 * Pure.
 */

import {
  brightestYear,
  countryYear,
  FUEL_TINT,
  mainFuel,
  type Extraction,
  type Tint,
} from './model';

/** The widest glow, for the brightest year of any country, and the least one shown. */
const WIDEST = 0.34;
const LEAST = 0.02;

export interface Mark {
  readonly at: readonly [number, number];
  /** 0 when there is nothing to show. */
  readonly size: number;
}

export interface Glow extends Mark {
  readonly tint: readonly [number, number, number];
}

/** A country's glow, for its part, 0 to 1, of the most any country reached. */
export function glowOf(at: Mark['at'], of: number, [r, g, b]: Tint): Glow {
  const part = Math.sqrt(of);
  const light = 0.35 + 0.65 * Math.min(1, part * 1.6);
  return {
    at,
    size: part === 0 ? 0 : LEAST + WIDEST * part,
    tint: [r * light, g * light, b * light],
  };
}

const brightest = new WeakMap<Extraction, number>();

/** Each country's glow in `year`, in the file's order. */
export function countryGlow(extraction: Extraction, year: number): readonly Glow[] {
  let most = brightest.get(extraction);
  if (most === undefined) {
    most = Math.max(brightestYear(extraction), 1e-9);
    brightest.set(extraction, most);
  }
  const scale = most;
  return extraction.countries.map((country) =>
    glowOf(country.at, countryYear(country, year) / scale, FUEL_TINT[mainFuel(country, year)]),
  );
}

/** Each mine's glint in `year`, in the file's order. */
export function mineGlint(extraction: Pick<Extraction, 'mines'>, year: number): readonly Mark[] {
  const most = Math.max(...extraction.mines.map((mine) => mine.tonnes), 1);
  return extraction.mines.map((mine) => ({
    at: mine.at,
    size: mine.from <= year ? 0.012 + 0.05 * Math.cbrt(mine.tonnes / most) : 0,
  }));
}
