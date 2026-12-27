/**
 * The two figures the planetary boundary for aerosols is measured by, along the years' slider
 * (#507), with Haze and dust on: the haze over South Asia, filled, and how much more of it the
 * north has than the south, as a line, each with its limit dashed. The file is the site's own, so
 * it shows even without the yearly maps.
 *
 * Pure.
 */

import { LIMITS, type HazeWorld } from '../../data/haze';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { areaView, type AreaStripView } from './areaStrip';

/** What the caption says of `year`: past the record's last year, that year's. */
export function hazeText(
  { first, last, southAsia, difference }: HazeWorld,
  year: number,
): readonly [southAsia: string, difference: string] {
  if (year < first)
    return ['Haze over South Asia', `north–south difference: both mapped from ${String(first)}`];
  const at = Math.min(year, last);
  const [asia, apart] = [southAsia, difference].map((curve) => (curve[at - first] ?? 0).toFixed(2));
  return [
    `Haze over South Asia, ${String(at)}: ${String(asia)} (proposed limit ${String(LIMITS.southAsia)})`,
    `north–south difference: ${String(apart)} (limit ${String(LIMITS.difference)})`,
  ];
}

/** What the strip shows for the view: with Haze and dust on, on Earth's globe in the years. */
export function hazeShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<HazeWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): AreaStripView | null {
  if (!state.layers.has('haze') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  if (world === null) return null;
  const { year } = state.time.date;
  const [asia, apart] = hazeText(world, year);
  return areaView(
    {
      of: 'haze',
      from: world.first,
      values: world.southAsia,
      beside: { values: world.difference, text: apart },
      limits: { own: LIMITS.southAsia, beside: LIMITS.difference },
    },
    shown,
    year,
    asia,
  );
}
