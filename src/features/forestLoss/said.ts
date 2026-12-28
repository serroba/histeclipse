/**
 * What is said of forest loss (#503): the world's, which year's map is shown, and what the map
 * gives at the place picked.
 *
 * Pure.
 */

import {
  causeAt,
  lossAt,
  type Cause,
  type ForestLoss,
  type OwnForestMap,
} from '../../data/forestLoss';
import type { ForestView } from '../../data/forestLossViews';
import type { Brief } from '../../state/activeLayers';

type Spell = Pick<ForestLoss, 'first' | 'last'>;

/** The year whose map is shown in `year`: the last one after the maps end, and none before them. */
export function yearMapped({ first, last }: Spell, year: number): number | null {
  return year < first ? null : Math.min(year, last);
}

/** What is said of the year shown; nothing before the record, where the chip says so itself. */
export function forestBrief(spell: Spell, view: ForestView, year: number): Brief | null {
  const at = yearMapped(spell, year);
  if (at === null) return null;
  const last = String(spell.last);
  if (view === 'years') {
    const ends = year > at ? ` The record ends in ${String(at)}.` : '';
    return {
      short: `the forest lost in ${String(at)}`,
      full: `The share of each place’s forest that was lost in ${String(at)}. Years before 2011 were mapped by an older method, so they do not compare well with later ones.${ends}`,
    };
  }
  if (view === 'cause')
    return {
      short: 'farming in the tropics, fire and logging in the north',
      full: `What cleared most of the forest lost from ${String(spell.first)} to ${last}: farming over most of the tropics, wildfire and logging over most of the north.`,
    };
  return {
    short: `the forest lost from ${String(spell.first)} to ${last}`,
    full: `How much of the forest of 2000 had been lost by ${last}, by farms, saws, fire or storms. Some of it has grown back since.`,
  };
}

/** What each cause is called in a sentence. */
const TOOK: Readonly<Record<Cause, string>> = {
  farming: 'lasting farmland: fields, pasture or tree crops such as oil palm',
  mining: 'mining or energy, such as mines, power lines and dams',
  shifting: 'shifting farming, where plots are cleared, farmed for a few years and left to regrow',
  logging: 'logging, planted forests included',
  wildfire: 'wildfire',
  building: 'towns, roads and other building',
  other: 'other natural causes, such as storms, insects or landslides',
};

/** A share as a percentage, with a decimal where it is small. */
function percent(share: number): string {
  const of = share * 100;
  if (of === 0) return 'none';
  if (of < 0.1) return 'less than 0.1%';
  return `about ${of < 10 ? of.toFixed(1) : of.toFixed(0)}%`;
}

const SQUARE = ' This is for the whole square around it, a quarter of a degree a side.';

/** What the map gives at the place picked: a map of the site's own, or that of a year. */
export function placeWords(
  picture: Parameters<typeof lossAt>[0],
  { first, last }: Spell,
  map: OwnForestMap | number,
  place: Parameters<typeof lossAt>[1],
): string {
  if (map === 'cause') {
    const found = causeAt(picture, place);
    if (found === null) return 'The map names no cause here: little or no forest was lost.';
    return `Most of the forest lost here from ${String(first)} to ${String(last)} went to ${TOOK[found.cause]}. That is the main cause in ${percent(found.lead)} of the square kilometres where any was lost.${SQUARE}`;
  }
  const share = lossAt(picture, place);
  if (share === null) return 'There was little or no forest here in 2000.';
  const when =
    map === 'lost'
      ? `was lost from ${String(first)} to ${String(last)}`
      : `was lost in ${String(map)}`;
  const regrown = map === 'lost' && share > 0 ? ' Some of it may have grown back.' : '';
  return `Of the forest here in 2000, ${percent(share)} ${when}.${regrown}${SQUARE}`;
}
