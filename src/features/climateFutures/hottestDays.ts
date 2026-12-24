import type { GeoPoint } from '../../core/geo';
import { HottestDaySchema } from '../../data/hottestDay';
import { formatWarming } from '../../data/warmingLevels';
import { valueAt } from '../../util/arrays';
import { getJson, type Fetch } from '../../util/fetchJson';
import { readGrid } from '../../data/warmingImages';

interface HeatMap {
  readonly level: number;
  readonly models: number;
  readonly pixels: Uint8ClampedArray;
  readonly mask: Uint8ClampedArray;
}
export interface HottestDays {
  readonly maps: readonly HeatMap[];
  readonly step: number;
  readonly columns: number;
  readonly rows: number;
}

export async function loadHottestDays(base: string, fetchJson: Fetch): Promise<HottestDays> {
  const folder = base + 'data/hottest-day/';
  const { levels, columns, rows, step } = await getJson(
    fetchJson,
    folder + 'index.json',
    HottestDaySchema,
  );
  const read = readGrid(folder, columns, rows);
  const maps = await Promise.all(
    [1.5, 2, 4].map(async (level) => {
      const entry = levels.find((item) => item.level === level);
      const stem = 'txx-' + String(level);
      if (entry?.file !== stem + '.png' || entry.agreement !== stem + '-agreement.png')
        throw new Error('Missing hottest-day map or mask at ' + String(level) + '°C');
      const [pixels, mask] = await Promise.all([read(entry.file), read(entry.agreement)]);
      return { level, models: entry.models, pixels, mask };
    }),
  );
  return { maps, step, columns, rows };
}

/** These cells straddle their centres. At the dateline both ±180° use the first column. */
export function hottestCell(point: GeoPoint): { x: number; y: number; lat: number; lon: number } {
  const x = Math.floor((point.longitude + 180) / 2.5) % 144;
  const y = Math.min(71, Math.floor((90 - point.latitude) / 2.5));
  return { x, y, lat: 88.75 - y * 2.5, lon: -178.75 + x * 2.5 };
}

export function hottestDayAt(
  data: HottestDays,
  level: number,
  point: GeoPoint,
): { change: string; agreement: string } | null {
  const map = data.maps.find((item) => item.level === level);
  if (!map) return null;
  const { x, y } = hottestCell(point);
  const offset = 4 * (y * data.columns + x);
  const byte = valueAt(map.pixels, offset);
  if (byte === 0) return null;
  const strong = valueAt(map.mask, offset) === 255;
  return {
    change: formatWarming('temperature', (byte - 1) * data.step),
    agreement:
      String(map.models) + ' models · ' + (strong ? '≥80%' : '<80%') + ' agree on direction',
  };
}
