/**
 * The land the world has built or paved over, along the years' slider (#2349), with Built-up land
 * on: a figure by every fifth year, a straight line between them. The file is the site's own, so
 * the strip shows even without the maps, which are Histeclipse Earth's.
 *
 * Pure.
 */

import { builtText, STEP, yearCounted, type BuiltUpWorld } from '../../data/builtUpWorld';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of `year`: the last count made by then. */
export function builtUpText(world: BuiltUpWorld, year: number): string {
  const counted = yearCounted(world.years, year);
  if (counted === null)
    return `Land built or paved over: counted from ${String(world.years[0])} on.`;
  return `Land built or paved over by ${String(counted)}: ${builtText(world, counted)}`;
}

/** What the strip shows for the view: with Built-up land on, on Earth's globe in the years. */
export function builtUpShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<BuiltUpWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('builtUp') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  if (world === null) return null;
  const { year } = state.time.date;
  return areaView(
    { of: 'built-up', from: Math.min(...world.years), each: STEP, values: world.built },
    shown,
    year,
    builtUpText(world, year),
  );
}
