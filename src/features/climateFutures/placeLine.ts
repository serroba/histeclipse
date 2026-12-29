/**
 * One line for the place pinned on the globe (#2403): where it is, when, and what the map on
 * the globe says there, as the panel reads it. A phone's panels, put away, say it on their
 * strip, so a tap on the globe is answered without opening them.
 *
 * Only the two fields have one. Their short form is still true beside the key on the bar, which
 * says what the figure is measured from. The hours heat takes need their conditions said, and
 * the Coasts' map has no figure for a place.
 */

import { latestLevel } from '../../data/warmingCrossings';
import { formatWarming, sampleWarming } from '../../data/warmingLevels';
import { SCENARIO_LABELS, type WarmingVariable } from '../../data/warmingTypes';
import { coordinates } from './coordinates';
import type { ClimateView } from './panel';

type Told = Pick<ClimateView, 'picked' | 'point' | 'selection' | 'index' | 'fields' | 'curtain'>;

const OF: Readonly<Record<WarmingVariable, string>> = {
  temperature: 'warmer',
  precipitation: 'rain',
};

/**
 * The line, or null where there is none to say: no place is pinned, the page draws no field,
 * the path has passed no level yet, or the map is not here.
 */
export function placeLine({
  picked,
  point,
  selection,
  index,
  fields,
  curtain,
}: Told): string | null {
  const { page, variable, scenario, year } = selection;
  if (!picked || (page !== 'timeline' && page !== 'map')) return null;
  // Dragging the curtain can put either map under the pin. Keep both readings in
  // left-to-right order even at an edge where only one path label fits (#2405).
  if (curtain) {
    return [curtain.left, curtain.right]
      .map(({ path, level }) => {
        const map = fields[variable]?.find((item) => item.level === level);
        const here =
          map === undefined
            ? 'no map'
            : formatWarming(variable, sampleWarming(map, point.latitude, point.longitude).value);
        return `${SCENARIO_LABELS[path]} ${here}`;
      })
      .join(' · ');
  }
  const followed = page === 'timeline';
  // The year's page shows the level the path has passed; the Levels' the one picked.
  const level = !followed
    ? selection.level
    : index === null
      ? null
      : latestLevel(index, scenario, year);
  const map = fields[variable]?.find((item) => item.level === level);
  if (map === undefined) return null;
  const { value } = sampleWarming(map, point.latitude, point.longitude);
  const where = coordinates(Number(point.latitude.toFixed(1)), Number(point.longitude.toFixed(1)));
  const when = followed ? `in ${String(year)}` : `at ${String(map.level)}°C`;
  return `${where} ${when} · ${formatWarming(variable, value)} ${OF[variable]}`;
}
