/**
 * The room for water behind the world's dams along the years' slider (#2081), with Dams on. Its
 * caption says the room in the year shown, and how much of the last year's that is. The file is
 * the site's own, so the strip shows even without the dams on the globe, which are Histeclipse
 * Earth's.
 *
 * Pure.
 */

import { damsIn, shareOfLast, type DamsWorld } from '../../data/damsWorld';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

const many = (count: number): string => count.toLocaleString('en-GB');

/** What the caption says of `year`: past the record's last year, that year's. */
export function damsText(world: DamsWorld, year: number): string {
  const { first, last } = world;
  const at = Math.min(year, last);
  const now = damsIn(world, at);
  if (now === null) return `Room for water behind dams: added up here from ${String(first)}.`;
  const share = shareOfLast(world, at);
  return `Room for water behind dams, ${String(at)}: ${many(now.room)} km³${share === null ? '' : `, ${share} of ${String(last)}’s`}`;
}

/** What the strip shows of `world` for the years `first` to `last`, at `year`. */
export function damsView(
  world: DamsWorld,
  first: number,
  last: number,
  year: number,
): AreaStripView {
  const record = { of: 'dams', from: world.first, values: world.room };
  return areaView(record, { first, last }, year, damsText(world, year));
}

/** What the strip shows for the view: with Dams on, on Earth's globe in the years; else nothing. */
export function damsShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<DamsWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('dams') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  return world && damsView(world, shown.first, shown.last, state.time.date.year);
}
