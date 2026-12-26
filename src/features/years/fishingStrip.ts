/**
 * The world's wild catch along the years' slider, with Fishing on (#2081), and beside it what the
 * world's farms raise (#2349). Most of that is raised inland, so the wild catch counts rivers and
 * lakes here too, which the map of the sea leaves out.
 *
 * Pure.
 */

import type { Fishing } from '../../data/fishing';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of the two in `year`: past the record's last year, that year's. */
export function fishingText(
  { first, last, wild, farmed }: Fishing,
  year: number,
): readonly [wild: string, farmed: string] {
  const name = 'Caught wild, sea and inland';
  if (year < first) return [name, `farmed: both counted from ${String(first)}`];
  const at = Math.min(year, last) - first;
  const [caught, raised] = [wild, farmed].map((figures) => (figures[at] ?? 0).toFixed(1));
  return [
    `${name}, ${String(first + at)}: ${String(caught)} million tonnes`,
    `farmed: ${String(raised)} million`,
  ];
}

/** What the strip shows for the view: with Fishing on, on Earth's globe in the years. */
export function fishingShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<Fishing>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('fishing') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const fishing = record.value();
  if (fishing === null) return null;
  const { year } = state.time.date;
  const { first, wild, farmed } = fishing;
  const [caught, raised] = fishingText(fishing, year);
  const beside = { values: farmed, text: raised };
  return areaView({ of: 'fishing', from: first, values: wild, beside }, shown, year, caught);
}
