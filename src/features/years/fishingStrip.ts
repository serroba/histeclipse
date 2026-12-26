/**
 * The world's wild catch from the sea along the years' slider (#2081), with Fishing on: FAO's
 * count, area by area, added up.
 *
 * Pure.
 */

import { landedText, type Fishing } from '../../data/fishing';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of `year`: past the record's last year, that year's. */
export function fishingText(fishing: Fishing, year: number): string {
  const { first, last } = fishing;
  if (year < first) return `World’s catch from the sea: counted here from ${String(first)}.`;
  return `World’s catch from the sea, ${String(Math.min(year, last))}: ${landedText(fishing, year)}`;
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
  const drawn = { of: 'fishing', from: fishing.first, values: fishing.sea };
  return areaView(drawn, shown, year, fishingText(fishing, year));
}
