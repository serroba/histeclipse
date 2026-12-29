import type { TemperatureRecords } from '../../data/temperatureRecords';
import type { WarmingSeries } from '../../data/warmingSeries';
import type { YearsWindow } from '../../state/yearsWindow';
import type { LoadOnce } from '../../state/loadOnce';
import {
  pathName,
  pathsSaid,
  temperaturePaths,
  type PathsPicked,
  type StripPaths,
} from '../../ui/stripPaths';

export interface WarmingProjection {
  readonly paths: StripPaths | null;
  readonly reading: string;
  readonly caption: string;
}

/** Keep annual records through the last observed year. Only show 20-year means
 * after that, and never substitute a neighbouring year for a missing projection. */
export function warmingProjection(
  load: LoadOnce<WarmingSeries>,
  records: TemperatureRecords,
  span: YearsWindow,
  year: number,
  picks: PathsPicked,
): WarmingProjection | null {
  if (span.last <= records.lastYear) return null;
  load.want();
  const series = load.value();
  if (!series) {
    const message = load.status() === 'failed' ? 'Projections unavailable' : 'Loading projections…';
    return { paths: null, reading: message, caption: message };
  }
  const future: WarmingSeries = new Map(
    [...series].map(([id, rows]) => [id, rows.filter(([at]) => at > records.lastYear)]),
  );
  const paths = temperaturePaths(future, span.first, span.last, picks);
  const readings = pathsSaid(picks).flatMap((id) => {
    const point = future.get(id)?.find(([at]) => at === year);
    if (!point) return [];
    const [, mean, low, high] = point;
    const value = '+' + mean.toFixed(2) + ' °C';
    return [
      {
        value,
        text: `${pathName(id)} ${value} (very likely ${low.toFixed(2)}–${high.toFixed(2)} °C)`,
      },
    ];
  });
  if (readings.length === 0) {
    const last = series.get(picks.picked)?.at(-1)?.[0];
    const message =
      last !== undefined && year > last ? 'Projections end in ' + String(last) : 'No projection';
    return { paths, reading: message, caption: message };
  }
  return {
    paths,
    reading: readings.map((row) => row.value).join(' / ') + ' · projected',
    caption: `${String(year)} · projected 20-year mean. ${readings.map((row) => row.text).join(' · ')}`,
  };
}
