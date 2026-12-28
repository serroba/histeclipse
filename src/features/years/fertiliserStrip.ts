/**
 * The world's nitrogen or phosphorus fertiliser along the years' slider (#2081), with Fertiliser
 * on: FAO's totals, which go on after the maps on the globe end. The file is the site's own, so
 * the strip shows even without the maps, which are Histeclipse Earth's.
 *
 * Pure.
 */

import { usedText, type FertiliserWorld } from '../../data/fertiliserWorld';
import type { Nutrient } from '../../data/nutrients';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of `year`: past the record's last year, that year's. */
export function fertiliserText(world: FertiliserWorld, nutrient: Nutrient, year: number): string {
  const name = `World’s ${nutrient} fertiliser`;
  if (year < world.first) return `${name}: added up here from ${String(world.first)}.`;
  const at = Math.min(year, world.last);
  return `${name}, ${String(at)}: ${usedText(world, nutrient, at)}`;
}

/** What the strip shows for the view: with Fertiliser on, on Earth's globe in the years. */
export function fertiliserShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time' | 'nutrient'>,
  record: Pick<LoadOnce<FertiliserWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('fertiliser') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  if (world === null) return null;
  const { nutrient } = state;
  const { year } = state.time.date;
  return areaView(
    { of: nutrient, from: world.first, values: world[nutrient] },
    shown,
    year,
    fertiliserText(world, nutrient, year),
  );
}
