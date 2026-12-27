/**
 * How much of the world was cropland and how much was grazed along the years' slider (#503), with
 * Farmland on: the first filled, the second a line. The file is the site's own, so it shows even
 * without the maps, which are Histeclipse Earth's.
 *
 * Pure.
 */

import type { Farmland } from '../../data/farmland';
import { area, called, totalsAt } from '../../data/farmlandTotals';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

type World = Pick<Farmland, 'years' | 'cropland' | 'grazing'>;

/** What the caption says of `year`: the totals of the last step not after it. */
export function farmlandText(
  world: World,
  year: number,
): readonly [cropland: string, grazing: string] {
  const at = totalsAt(world, year);
  if (at === null) return ['Cropland', `grazing land: both from ${called(world.years[0] ?? 0)}`];
  return [
    `Cropland, ${called(at.year)}: ${area(at.cropland)}`,
    `grazing land: ${area(at.grazing)}`,
  ];
}

/** What the strip shows for the view: with Farmland on, on Earth's globe in the years. */
export function farmlandShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<World>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('farmland') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  if (world === null) return null;
  const { year } = state.time.date;
  const [cropland, grazing] = farmlandText(world, year);
  const beside = { values: world.grazing, text: grazing };
  return areaView(
    { of: 'farmland', from: world.years, values: world.cropland, beside },
    shown,
    year,
    cropland,
  );
}
