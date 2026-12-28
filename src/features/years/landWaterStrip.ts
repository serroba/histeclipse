/**
 * How much water the land holds along the years' slider (#506), with Land water on: above or
 * below its average, with a gap where no satellite flew. The file is the site's own, so it shows
 * even without the yearly maps.
 *
 * Pure.
 */

import { about, type LandWaterWorld } from '../../data/landWater';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of `year`: past the record's last year, that year's. */
export function landWaterText({ first, last, total }: LandWaterWorld, year: number): string {
  if (year < first) return `Water on land: weighed here from ${String(first)}.`;
  const at = Math.min(year, last);
  const by = total[at - first] ?? null;
  if (by === null) return `Water on land, ${String(at)}: too few months measured`;
  return `Water on land, ${String(at)}: ${about(by)} km³ ${by < 0 ? 'below' : 'above'} average`;
}

/** What the strip shows for the view: with Land water on, on Earth's globe in the years. */
export function landWaterShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<LandWaterWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('landWater') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  if (world === null) return null;
  const { year } = state.time.date;
  return areaView(
    { of: 'land-water', from: world.first, values: world.total },
    shown,
    year,
    landWaterText(world, year),
  );
}
