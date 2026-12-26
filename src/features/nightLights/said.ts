/**
 * What is said of a year's lights (#2081): how much of the world is brightly lit, and how that
 * compares with the first year.
 *
 * Pure.
 */

import type { NightLightsWorld } from '../../data/nightLightsWorld';
import type { Brief } from '../../state/activeLayers';

/** 2150 thousand square kilometres in words: "2.2 million km²". */
const area = (thousands: number): string => `${(thousands / 1000).toFixed(1)} million km²`;

/** The year whose map is shown in `year`: the last one after the maps end, none before them. */
export function yearLit(
  { first, last }: Pick<NightLightsWorld, 'first' | 'last'>,
  year: number,
): number | null {
  return year < first ? null : Math.min(year, last);
}

/** "3.6 million km² of the world was brightly lit at night, 3.1 times as much as in 1992". */
function lit(world: NightLightsWorld, year: number): string {
  const [now, then] = [world.bright[year - world.first] ?? 0, world.bright[0] ?? 1];
  const times = (now / then).toFixed(1);
  const much = times === '1.0' ? 'about as much' : `${times} times as much`;
  const more = year === world.first ? '' : `, ${much} as in ${String(world.first)}`;
  return `${area(now)} of the world was brightly lit at night${more}`;
}

/** Where a map's northernmost light is south of this, it stops short of cities. */
const FAR_NORTH = 70;

/** The latitude a year's map stops at, where it stops short: its north is missing, not dark. */
function stopsAt(world: NightLightsWorld, year: number): string | null {
  const north = Math.round(world.north[year - world.first] ?? FAR_NORTH);
  return north < FAR_NORTH ? String(north) : null;
}

/** What is said of the year shown; nothing before the maps, where the chip says so itself. */
export function lightsBrief(world: NightLightsWorld, year: number): Brief | null {
  const { first, last } = world;
  const held = yearLit(world, year);
  if (held === null) return null;
  if (year > last)
    return {
      short: `lights as in ${String(last)}`,
      full: `The maps end in ${String(last)}, when ${lit(world, last)}. The lights stay as they were then.`,
    };
  const [much, stop] = [
    `${area(world.bright[held - first] ?? 0)} brightly lit`,
    stopsAt(world, held),
  ];
  const said = `In ${String(held)} ${lit(world, held)}.`;
  if (stop === null) return { short: much, full: said };
  return {
    short: `${much}, no map past ${stop}° N`,
    full: `${said} This year’s map stops at ${stop}° north: the lights beyond are missing from it, not out.`,
  };
}

/** The same for a reader who cannot see the globe. */
export function lightsSaid(world: NightLightsWorld, year: number): string | null {
  const brief = lightsBrief(world, year);
  return brief === null ? null : `Night lights. ${brief.full}`;
}
