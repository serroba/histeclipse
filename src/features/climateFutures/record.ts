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

/** The map whose years hold `year`; past the last, the last. Null before the first begins. */
export function frameOf(
  { frames, years }: Pick<MeasuredWarming, 'frames' | 'years'>,
  year: number,
): WarmingFrame | null {
  const ordered = [...frames].sort((a, b) => a.year - b.year);
  const first = ordered[0];
  if (first === undefined || year <= first.year - years) return null;
  return ordered.find((frame) => frame.year >= year) ?? ordered.at(-1) ?? null;
}

export interface MeasuredRecord {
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
