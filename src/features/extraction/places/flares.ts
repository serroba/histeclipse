/**
 * The fires at oil and gas fields (#2077): gas that comes up with the oil and is burned off, not
 * used, each year from 2012 as satellites see it at night (`data/gasFlares.ts`). What is lit in
 * a year, who burned the most, and what is said of it.
 *
 * Pure.
 */

import type { Flares } from '../../../data/gasFlares';
import type { Brief } from '../../../state/activeLayers';
import { heldYear, type Tint } from '../model';
import { listedWords, mostFirst, type Producer } from '../producers';

/** The colour of a flame. */
export const FLAME: Tint = [1, 0.24, 0.03];
/** Its heart, hotter. */
export const HOTTEST: Tint = [1, 0.6, 0.2];

export const FLARE_KEY = [
  { name: 'gas burned off', colour: `color(srgb-linear ${FLAME.join(' ')})` },
] as const;

/** The year whose fires are shown: held at the record's last; null before it starts. */
export const flareYear = (flares: Flares, year: number): number | null =>
  year < flares.first ? null : heldYear(flares, year);

/** The most gas any flare burned in a year: the scale every year's lights share. */
export function mostBurned({ flares }: Flares): number {
  let most = 1;
  for (const [, , , ...years] of flares)
    for (const gas of years) if (gas !== null && gas > most) most = gas;
  return most;
}

/** Each flare's light in a year of the record, 0 to 1, as the square root of its gas. */
export function flareLight(
  { flares, first }: Flares,
  year: number,
  most: number,
): Float32Array<ArrayBuffer> {
  const light = new Float32Array(flares.length);
  flares.forEach((flare, i) => {
    light[i] = Math.sqrt((flare[3 + year - first] ?? 0) / most);
  });
  return light;
}

/** The world's gas burned off in a year of the record, in millions of cubic metres. */
const worldIn = ({ world, first }: Flares, year: number): number => world[year - first] ?? 0;

/** The countries that burned off the most in a year of the record. */
export function topFlarers(flares: Flares, year: number): readonly Producer[] {
  return mostFirst(
    flares.countries.map((country) => ({
      ...country,
      made: country.gas[year - flares.first] ?? 0,
    })),
    worldIn(flares, year),
  );
}

const billions = (millions: number): string => String(Math.round(millions / 1000));

/** What the list says of the fires, under its curves; the key follows while there are some. */
export function flareNote(flares: Flares, year: number): string {
  const held = flareYear(flares, year);
  if (held === null)
    return `The fires are seen from space, and measured since ${String(flares.first)}.`;
  return `Lights: gas that oil and gas fields burned off in ${String(held)}, not used: ${billions(worldIn(flares, held))} billion m³.`;
}

/** What the layer's chip says where the fires are not the year shown's. */
export function flareBrief({ first, last }: Flares, year: number): Brief | null {
  if (year < first)
    return {
      short: `fires from ${String(first)}`,
      full: `Satellites have measured the fires at oil and gas fields since ${String(first)}, so there are no lights before it. The halo follows the year shown.`,
    };
  if (year <= last) return null;
  return {
    short: `fires as in ${String(last)}`,
    full: `The fires stay as they were in ${String(last)}, the record’s last year. The halo follows the year shown.`,
  };
}

/** The fires in words, for those who do not see them. */
export function flareSaid(flares: Flares, year: number): string {
  const held = flareYear(flares, year);
  if (held === null) return flareNote(flares, year);
  return `The lights show where oil and gas fields burn off gas they do not use: ${billions(worldIn(flares, held))} billion cubic metres in ${String(held)}. Most of it: ${listedWords(topFlarers(flares, held))}.`;
}
