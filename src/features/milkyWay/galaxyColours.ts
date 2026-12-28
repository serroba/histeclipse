/**
 * The colours of the model's stars: each point one colour, drawn from the measured mix of its
 * group, so that the light they add up to is the group's own.
 *
 * - The discs: Flynn et al. (2006, Table 5) give the light of the thin and the thick disc round
 *   the Sun in blue and in green, and how much of each comes from stars on the main sequence,
 *   the rest from giants. That is two kinds of star in each disc, and the B−V of each.
 * - The bulge and the bar take the thick disc's mix, the nearest measured to theirs, for they
 *   are old too: an approximation.
 * - The young stars: from the hottest to type A0, B−V −0.32 to 0 (Pecaut & Mamajek 2013), spread
 *   evenly.
 *
 * Pure.
 */

import type { Population } from '../../astro/galaxyModel';
import { deepColour } from './starLight';

type Triple = readonly [number, number, number];

/** B−V of the Sun, which light counted in Suns is measured against. */
const SUN_BV = 0.65;

/** The light of a disc in Suns per square parsec, blue and green, and the part of each that the
 * main sequence gives. */
interface DiscLight {
  readonly blue: number;
  readonly green: number;
  readonly mainBlue: number;
  readonly mainGreen: number;
}
const THIN: DiscLight = { blue: 22.1, green: 19.92, mainBlue: 0.82, mainGreen: 0.64 };
const THICK: DiscLight = { blue: 3.5, green: 4.43, mainBlue: 0.53, mainGreen: 0.41 };

/** B−V of light that is `blue` Suns in blue and `green` Suns in green. */
const colourOf = (blue: number, green: number): number => SUN_BV - 2.5 * Math.log10(blue / green);

/** The two kinds of star of a disc: each one's share of the green light, and its B−V. */
function mixOf({ blue, green, mainBlue, mainGreen }: DiscLight): {
  readonly main: { readonly share: number; readonly bv: number };
  readonly giants: { readonly share: number; readonly bv: number };
} {
  return {
    main: { share: mainGreen, bv: colourOf(blue * mainBlue, green * mainGreen) },
    giants: { share: 1 - mainGreen, bv: colourOf(blue * (1 - mainBlue), green * (1 - mainGreen)) },
  };
}

/** Each disc's two kinds of star. */
export const MIXES = { thin: mixOf(THIN), thick: mixOf(THICK) } as const;
const YOUNG_BV = [-0.32, 0] as const;

/** One star's colour, linear, its green light 1, for a `random` number from 0 to 1. */
export function starColourIn(population: Population, random: number): Triple {
  let bv: number;
  if (population === 'young') bv = YOUNG_BV[0] + (YOUNG_BV[1] - YOUNG_BV[0]) * random;
  else {
    const { main, giants } = MIXES[population === 'thin' ? 'thin' : 'thick'];
    bv = random < main.share ? main.bv : giants.bv;
  }
  const [red, green, blue] = deepColour(bv);
  return [red / green, 1, blue / green];
}
