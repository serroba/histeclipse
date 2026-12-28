/**
 * What is said of the world's fishing (#2081): the catch in the year shown, and what comes from
 * the part of the sea picked.
 *
 * Pure.
 */

import { landedPerKm, landedText, type Fishing } from '../../data/fishing';
import type { Brief } from '../../state/activeLayers';
import { within, type Place } from '../../util/packedRings';

/** The record's first and last years, as in the file. */
export const RECORD = { first: 1950, last: 2024 } as const;

/** The year drawn for the year shown: the record's last after it ends, nothing before it starts. */
export function yearDrawn(
  { first, last }: Pick<Fishing, 'first' | 'last'>,
  year: number,
): number | null {
  return year < first ? null : Math.min(year, last);
}

/** What is said of the year shown. */
export function fishingBrief(fishing: Fishing, year: number): Brief | null {
  const drawn = yearDrawn(fishing, year);
  if (drawn === null) return null;
  const { first, last, sea, inland, wild, farmed } = fishing;
  const at = drawn - first;
  const most = Math.max(...sea);
  const top = first + sea.indexOf(most);
  const peak =
    drawn === top
      ? ' No other year’s is as large.'
      : drawn > top
        ? ` The most was ${most.toFixed(1)} million, in ${String(top)}.`
        : '';
  const raised = farmed[at] ?? 0;
  const over = raised > (wild[at] ?? 0) ? ', more than all that was caught wild' : '';
  const farms = ` Farms raised another ${raised.toFixed(1)} million tonnes${over}.`;
  const stays = year > last ? ` The record ends in ${String(last)}, and stays as it was then.` : '';
  return {
    short: `${(sea[at] ?? 0).toFixed(1)} million tonnes from the sea${year > last ? ` in ${String(last)}` : ''}`,
    full: `In ${String(drawn)} the world landed ${landedText(fishing, drawn)}, of wild fish and other animals from the sea, and ${(inland[at] ?? 0).toFixed(1)} million from rivers and lakes.${peak}${farms}${stays}`,
  };
}

/** Tonnes as people say them. */
function weight(tonnes: number): string {
  if (tonnes >= 1e6) return `${(tonnes / 1e6).toFixed(1)} million tonnes`;
  return tonnes === 0 ? 'under 500 tonnes' : `${tonnes.toLocaleString('en')} tonnes`;
}

/** What comes from the part of the sea picked, in the year shown. */
export function placeWords(fishing: Fishing, year: number, place: Place): string | null {
  const drawn = yearDrawn(fishing, year);
  if (drawn === null) return null;
  const area = fishing.areas.find(({ rings }) => within(rings, place));
  if (area === undefined)
    return 'Not in one of FAO’s sea areas. Pick a place at sea to see what is landed from there.';
  const { name, landed } = area;
  const now = landed[drawn - fishing.first] ?? 0;
  const each = landedPerKm(fishing, area, drawn);
  const from = each < 1 ? 'less than 1 kg' : `${Math.round(each).toLocaleString('en')} kg`;
  const most = Math.max(...landed);
  const top = fishing.first + landed.indexOf(most);
  const peak =
    drawn === top ? 'the most in any year' : `the most was ${weight(most)}, in ${String(top)}`;
  return `${name}: ${weight(now)} landed in ${String(drawn)}, or ${from} from each square kilometre of sea; ${peak}. The catch is counted over the whole area, and most of it comes from near the coasts.`;
}
