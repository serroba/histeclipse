/**
 * What the maps of heat and work say (#2060): which of the four the bar's path shows, and a
 * place's hours in words. The study counts from 2001–2020, which the IPCC puts 0.99 °C above
 * 1850–1900 ([IPCC AR6, A.1.2](ar6Spm)), so its maps stand for about 1, 2, 3 and 4 °C.
 *
 * Pure.
 */

import type { HoursHere } from '../../data/heatWork';
import type { WarmingLevel } from '../../data/warmingTypes';
import { colourAlong, type Rgba } from '../../util/colourScale';

/** The years the study calls the present. */
const PRESENT = '2001–2020';

/** The map for the highest level passed; the study has none for 1.5 °C, so 2001–2020's stays. */
export function mapFor(passed: WarmingLevel | null): number {
  return passed === null ? 0 : Math.max(0, Math.floor(passed) - 1);
}

/** A map by the warming since 1850–1900 it stands for, as the panel names levels. */
export const levelName = (warmer: number): string =>
  warmer === 0 ? PRESENT : `${String(warmer + 1)}°C`;

/** From little to most, light to dark, away from the warming map's yellow to red. */
const STOPS: readonly Rgba[] = [
  [240, 237, 222, 255],
  [249, 205, 140, 255],
  [236, 124, 92, 255],
  [170, 52, 120, 255],
  [74, 16, 92, 255],
];
/** Where the scale is marked, in hours a year: evenly spread, as it follows their square root. */
export const TICKS: readonly number[] = [0, 100, 400, 900, 1500];

export const rgb = (along: number): string => {
  const [red, green, blue] = colourAlong(STOPS, along).map(Math.round);
  return `rgb(${String(red)} ${String(green)} ${String(blue)})`;
};

/** A picture's bytes as colours: its red alone, the hours lost; the sea is left clear. */
export function heatWorkColours(packed: Uint8ClampedArray): Uint8ClampedArray {
  const table = Array.from({ length: 256 }, (_, byte) =>
    byte === 0 ? [0, 0, 0, 0] : colourAlong(STOPS, (byte - 1) / 254).map(Math.round),
  );
  const made = new Uint8ClampedArray(packed.length);
  for (let at = 0; at < packed.length; at += 4) made.set(table[packed[at] ?? 0] ?? [], at);
  return made;
}

const count = new Intl.NumberFormat('en');

export function hoursText(hours: number): string {
  const whole = Math.round(hours);
  return `${count.format(whole)} ${whole === 1 ? 'hour' : 'hours'}`;
}

/** The same spread over every day of the year. */
export function dayText(hours: number): string {
  const minutes = Math.round((hours * 60) / 365);
  const [full, over] = [Math.floor(minutes / 60), minutes % 60];
  if (full === 0) return `${String(over)} min a day`;
  return over === 0 ? `${String(full)} h a day` : `${String(full)} h ${String(over)} min a day`;
}

/** Under this many hours a year, a share won back says nothing. */
const FEW = 10;

/** What moving three hours of work wins back at the place, today and in the warmest world. */
export function wonText(here: readonly HoursHere[]): string {
  const [now, most] = [here[0], here.at(-1)];
  if (now === undefined || most === undefined || most.lost < FEW) return '';
  const share = ({ lost, won }: HoursHere) => `${String(Math.round((100 * won) / lost))}%`;
  const later = `${share(most)} at ${levelName(here.length - 1)}`;
  return now.lost < FEW
    ? `Here it would win back ${later}.`
    : `Here it would win back ${share(now)} in ${PRESENT}, and ${later}.`;
}

/** Billions of dollars, in the words people use. */
export function moneyText(billions: number): string {
  return billions < 1000
    ? `$${count.format(billions)} billion`
    : `$${(billions / 1000).toFixed(1)} trillion`;
}

/** Which map is on the globe, and why it and not another. */
export function shownText(warmer: number, year: number): string {
  const what = 'Globe · Hours a year one person loses to heat, doing heavy work in the shade';
  return warmer === 0
    ? `${what}, in ${PRESENT}. The next map is for 2°C of global warming, which this path has not passed by ${String(year)}.`
    : `${what}, once the world is about ${levelName(warmer)} warmer than 1850–1900: the highest map this path has passed by ${String(year)}.`;
}
