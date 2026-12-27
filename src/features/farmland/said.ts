/**
 * What is said of farmland (#503): how much of the world's land was used in the year shown, which
 * year's map stands for it, and what the map gives at the place picked.
 *
 * Pure.
 */

import { usedAt, type Farmland } from '../../data/farmland';
import { area, called, totalsAt } from '../../data/farmlandTotals';
import type { FarmlandView } from '../../data/farmlandViews';
import type { Brief } from '../../state/activeLayers';

/** From when the reconstruction follows what countries report. */
const REPORTED = 1960;
/** Before this, it rests on very little. */
const WRITTEN = 1700;

/** A share as a percentage, with a decimal where it is small. */
function percent(share: number): string {
  const of = share * 100;
  if (of === 0) return 'none';
  if (of < 0.1) return 'under 0.1%';
  return `${of < 10 ? of.toFixed(1) : of.toFixed(0)}%`;
}

/** How far to trust the year shown. */
function trust(year: number): string {
  if (year >= REPORTED) return 'It follows what countries report to the FAO.';
  if (year >= WRITTEN)
    return 'It is an estimate, worked out from how many people lived where and how much land each needed.';
  return 'It is a rough estimate, worked out from how many people are thought to have lived where and how much land each needed.';
}

/** What is said of the year shown; nothing before the record, where the chip says so itself. */
export function farmlandBrief(world: Farmland, view: FarmlandView, year: number): Brief | null {
  const at = totalsAt(world, year);
  if (at === null) return null;
  const { cropland, grazing } = at;
  const used = { both: cropland + grazing, cropland, grazing }[view];
  const what = { both: 'cropped or grazed', cropland: 'cropped', grazing: 'grazed' }[view];
  if (used === 0)
    return {
      short: `almost no land ${what} yet`,
      full: `Around ${called(at.year)} almost no land was ${what} yet, by this reconstruction. ${trust(at.year)}`,
    };
  const share = percent(used / world.land);
  return {
    short: `${share} of the land ${what}`,
    full: `In ${called(at.year)}: cropland, ${area(cropland)}; grazing land, ${area(grazing)}. About ${share} of the world’s land outside Antarctica was ${what}. ${trust(at.year)}`,
  };
}

/** What the map gives at the place picked. */
export function placeWords(
  picture: Parameters<typeof usedAt>[0],
  year: number,
  place: Parameters<typeof usedAt>[1],
): string {
  const used = usedAt(picture, place);
  if (used === null) return 'The map has no land here.';
  const { cropland, grazing } = used;
  const square =
    'This is for the whole square around it, a quarter of a degree a side, and is an estimate.';
  if (cropland + grazing === 0)
    return `In ${called(year)}, no cropland or grazing land is mapped here. ${square}`;
  return `In ${called(year)}, cropland: ${percent(cropland)} of the land here; grazing land: ${percent(grazing)}. ${square}`;
}
