/**
 * How much more acid the sea's surface has become along the years' slider (#504), with Ocean
 * acidity on: the change whichever map is picked, as neither pH nor aragonite saturation starts
 * at nothing. The file is the site's own, so it shows even without the maps.
 *
 * Pure.
 */

import type { AcidityWorld } from '../../data/oceanAcidity';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of `year`: past the record's last year, that year's. */
export function acidityText({ first, last, change }: AcidityWorld, year: number): string {
  if (year < first) return `Sea’s acidity: mapped here from ${String(first)}.`;
  const at = Math.min(year, last);
  const by = change[at - first] ?? 0;
  const sign = by < 0 ? '−' : '+';
  return `Sea’s acidity, ${String(at)}: ${sign}${Math.abs(by).toFixed(1)}% on the mid 1980s`;
}

/** What the strip shows for the view: with Ocean acidity on, on Earth's globe in the years. */
export function acidityShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<AcidityWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('oceanAcidity') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  if (world === null) return null;
  const { year } = state.time.date;
  // The first two years were a little under the mean they are told against: drawn at nothing.
  const values = world.change.map((by) => Math.max(0, by));
  return areaView(
    { of: 'acidity', from: world.first, values },
    shown,
    year,
    acidityText(world, year),
  );
}
