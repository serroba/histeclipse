/**
 * What is said of the sea's acidity in a year (#504): the world's, which year's map is shown, and
 * what the map gives at the place picked.
 *
 * Pure.
 */

import type { AcidityMap } from '../../data/acidityMaps';
import type { acidityAt, AcidityWorld } from '../../data/oceanAcidity';
import type { Brief } from '../../state/activeLayers';

/** The years the change is told against, as the pipeline works it out. */
export const AGAINST = '1983–1987';

/** The year whose map is shown in `year`: the last one after the maps end, none before them. */
export function yearMapped(
  { first, last }: { readonly first: number; readonly last: number },
  year: number,
): number | null {
  return year < first ? null : Math.min(year, last);
}

/** "17% more acid than in 1983–1987", or less. */
export function changeWords(change: number): string {
  const by = Math.round(Math.abs(change));
  if (by === 0) return `about as acid as in ${AGAINST}`;
  return `about ${String(by)}% ${change > 0 ? 'more' : 'less'} acid than in ${AGAINST}`;
}

/** The world's figures in a year of its record; past its end, its last year's. */
export function worldIn(world: AcidityWorld, year: number) {
  const at = yearMapped(world, year);
  if (at === null) return null;
  const [change, ph, aragonite] = [world.change, world.ph, world.aragonite].map(
    (figures) => figures[at - world.first] ?? 0,
  ) as [number, number, number];
  return { year: at, change, ph, aragonite };
}

const signed = (change: number): string =>
  `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(0)}%`;

/** What is said of the year shown; nothing before the record, where the chip says so itself. */
export function acidityBrief(world: AcidityWorld, map: AcidityMap, year: number): Brief | null {
  const held = worldIn(world, year);
  if (held === null) return null;
  const { change, ph, aragonite } = held;
  const short: Readonly<Record<AcidityMap, string>> = {
    change: `${signed(change)} since the 1980s`,
    ph: `pH ${ph.toFixed(2)}`,
    aragonite: `aragonite ${aragonite.toFixed(2)}`,
  };
  const stays = year > world.last ? ` The record ends in ${String(world.last)}.` : '';
  return {
    short: year > world.last ? `${short[map]}, as in ${String(world.last)}` : short[map],
    full: `In ${String(held.year)} the sea’s surface was ${changeWords(change)}: pH ${ph.toFixed(2)}, aragonite saturation ${aragonite.toFixed(2)}.${stays}`,
  };
}

/** What the map of `year` gives at the place picked. */
export function placeWords(value: ReturnType<typeof acidityAt>, year: number): string {
  if (value === null)
    return `The map of ${String(year)} has nothing here: it is land, or sea without an estimate for all twelve months, as under ice.`;
  const { change, ph, aragonite } = value;
  const thin = aragonite < 1 ? ', low enough for bare shells of it to dissolve' : '';
  return `In ${String(year)} the sea’s surface here was ${changeWords(change)}. Its pH was about ${ph.toFixed(2)} and its aragonite saturation about ${aragonite.toFixed(1)}${thin}. It is an estimate for one degree, up to 111 km across.`;
}
