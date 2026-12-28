/**
 * The measured side of the globe over the years (#2181): Berkeley Earth's 5-year means against
 * 1850–1900, the map whose five years hold the year shown. A map holds for its years rather
 * than blending into the next, so what is drawn is always a mean that was worked out. Each is
 * fetched when its years are first reached, with the next one ahead of play. After the last
 * year measured, the latest stays until a projection takes its place.
 */

import {
  loadMeasuredWarming,
  type MeasuredWarming,
  type WarmingFrame,
} from '../../data/measuredWarming';
import type { LayerLoad } from '../../state/activeLayers';
import { loadOnce, reportAll, type LoadOnce } from '../../state/loadOnce';
import type { FeatureCore } from '../feature';
import { readGrid } from './warmingImages';

/** One 5-year mean, unpacked. */
export interface MeasuredMap {
  readonly from: number;
  readonly to: number;
  readonly columns: number;
  readonly rows: number;
  readonly low: number;
  readonly high: number;
  /** RGBA, north first: R the mean, G the baseline; alpha is 0 where records are too few. */
  readonly pixels: Uint8ClampedArray;
}

/** The nearest five-year map, favouring the earlier one where they overlap in 2020. */
export function periodFor(
  { frames, years }: Pick<MeasuredWarming, 'frames' | 'years'>,
  year: number,
): { frame: WarmingFrame; from: number; at: number } | null {
  let nearest = null;
  let distance = Infinity;
  for (const frame of frames) {
    const from = frame.year - years + 1;
    const at = Math.max(from, Math.min(year, frame.year));
    const gap = Math.abs(at - year);
    if (
      gap < distance ||
      (gap === distance && nearest !== null && frame.year < nearest.frame.year)
    ) {
      nearest = { frame, from, at };
      distance = gap;
    }
  }
  return nearest;
}

/** The map whose years hold `year`; past the last, the last. Null before the first begins. */
export function frameOf(
  data: Pick<MeasuredWarming, 'frames' | 'years'>,
  year: number,
): WarmingFrame | null {
  const nearest = periodFor(data, year);
  return nearest === null || year < nearest.from ? null : nearest.frame;
}

export interface MeasuredRecord {
  /** Read the index alone before offering a map. */
  readonly period: (year: number) => ReturnType<typeof periodFor> | 'failed';
  /** The map at `year`, fetched if need be; while it is on its way, the one shown before. */
  at(year: number): MeasuredMap | null;
  /** The map last shown, fetching nothing. */
  last(): MeasuredMap | null;
  /** How the load of the year last asked for stands. */
  load(): LayerLoad | null;
}

export function measuredRecord(
  context: Pick<FeatureCore, 'base' | 'fetchJson' | 'notify' | 'refresh'>,
): MeasuredRecord {
  const folder = `${context.base}data/warming/`;
  const index = loadOnce({
    fetch: () => loadMeasuredWarming(`${folder}index.json`, context.fetchJson),
    what: 'the measured warming',
    context,
    retryInNotice: true,
  });
  const maps = new Map<number, LoadOnce<MeasuredMap>>();
  let wanted: LoadOnce<MeasuredMap> | null = null;
  let shown: MeasuredMap | null = null;

  function mapOf(data: MeasuredWarming, frame: WarmingFrame): LoadOnce<MeasuredMap> {
    const known = maps.get(frame.year);
    if (known !== undefined) return known;
    const { columns, rows, coldest: low, warmest: high, years } = data;
    const [from, to] = [frame.year - years + 1, frame.year];
    const load = loadOnce<MeasuredMap>({
      fetch: async () => {
        const pixels = await readGrid(folder, columns, rows)(frame.file);
        return { from, to, columns, rows, low, high, pixels };
      },
      what: `the measured warming of ${String(from)}–${String(to)}`,
      context,
      retryInNotice: true,
    });
    maps.set(frame.year, load);
    return load;
  }

  return {
    period(year) {
      index.want();
      const data = index.value();
      if (index.status() === 'failed') return 'failed';
      return data === null ? null : periodFor(data, year);
    },
    at(year) {
      index.want();
      const data = index.value();
      const frame = data === null ? null : frameOf(data, year);
      if (data === null || frame === null) return null;
      wanted = mapOf(data, frame);
      wanted.want();
      const loaded = wanted.value();
      if (loaded !== null) {
        shown = loaded;
        const next = frameOf(data, frame.year + 1);
        if (next !== null) mapOf(data, next).want();
      }
      return shown;
    },
    last: () => shown,
    load: () => reportAll(true, wanted === null ? [index] : [index, wanted]),
  };
}
